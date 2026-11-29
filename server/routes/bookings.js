const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { db } = require('../config/database');
const { verifyAdmin, verifyStaff, verifyCustomer, optionalUser } = require('../middleware/auth');
const { rateLimiter } = require('../middleware/rateLimiter');
const { sendBookingNotification, retryBookingNotification } = require('../services/emailService');
const { logAudit } = require('../services/auditService');
const { broadcastOrderEvent } = require('../services/realtimeService');
const { generateOrderInvoice } = require('../services/invoiceService');

function generateOrderReference(orderType) {
  const prefix = orderType === 'dine_in' ? 'DIN' : 'PCK';
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${dateStr}-${randomPart}`;
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function maskEmail(email) {
  if (!email || typeof email !== 'string') return '';
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const name = parts[0];
  const domain = parts[1];
  if (name.length <= 2) {
    return `${name[0] || '*'}***@${domain}`;
  }
  return `${name.slice(0, 2)}***@${domain}`;
}

function maskPhone(phone) {
  if (!phone || typeof phone !== 'string') return '';
  const clean = phone.trim();
  if (clean.length <= 4) return '****';
  const last4 = clean.slice(-4);
  const prefix = clean.startsWith('+') ? clean.slice(0, 3) + ' ' : '';
  return `${prefix}******${last4}`;
}

// Helper to format a booking with items
function formatBookingWithItems(booking, items) {
  return {
    id: booking.id,
    booking_reference: booking.booking_reference,
    order_type: booking.order_type || 'pickup',
    table_number: booking.table_number || null,
    customer_name: booking.customer_name,
    customer_email: booking.customer_email,
    customer_phone: booking.customer_phone,
    delivery_address: null,
    payment_method: booking.payment_method,
    requested_date: booking.requested_date,
    requested_time: booking.requested_time,
    special_notes: booking.special_notes,
    status: booking.status,
    total_amount: Number(booking.total_amount),
    notification_status: booking.notification_status,
    created_at: booking.created_at,
    updated_at: booking.updated_at,
    items: (items || []).map(item => ({
      dish_id: item.dish_id,
      dish_name: item.dish_name_at_booking,
      unit_price: Number(item.unit_price_at_booking),
      quantity: item.quantity,
      subtotal: Number(item.subtotal)
    }))
  };
}

// POST /api/orders (or /api/bookings)
// Public order placement (with optional logged-in customer account link)
router.post('/', rateLimiter({ windowMs: 60 * 1000, max: 20 }), optionalUser, async (req, res) => {
  try {
    const {
      order_type = 'pickup', // pickup, dine_in
      table_number,
      customer_name,
      customer_email,
      customer_phone,
      payment_method = 'cash_at_counter',
      requested_date,
      requested_time,
      special_notes,
      items
    } = req.body;

    const resolvedOrderType = order_type === 'dine_in' ? 'dine_in' : 'pickup';
    const resolvedTableNumber = resolvedOrderType === 'dine_in' && table_number ? String(table_number).trim().slice(0, 50) : null;

    // 1. Customer Details Validation
    if (!customer_name || customer_name.trim().length < 2) {
      return res.status(400).json({ success: false, error: 'Please provide your full name (at least 2 characters).' });
    }

    if (!customer_email || !isValidEmail(customer_email)) {
      return res.status(400).json({ success: false, error: 'Please provide a valid email address for your order confirmation.' });
    }

    if (customer_phone && customer_phone.trim().length < 5) {
      return res.status(400).json({ success: false, error: 'Please provide a valid phone number.' });
    }

    const scheduledDate = requested_date || 'Today';
    const scheduledTime = requested_time || 'ASAP';

    // 2. Items Validation
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Your order must contain at least one delicious dish from the menu.' });
    }

    // Clean and validate items structure
    const requestedDishMap = new Map();
    for (const item of items) {
      const dishId = parseInt(item.dish_id, 10);
      const quantity = parseInt(item.quantity, 10);

      if (isNaN(dishId) || dishId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid dish ID provided.' });
      }

      if (isNaN(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({ success: false, error: 'Item quantities must be positive integers between 1 and 50.' });
      }

      requestedDishMap.set(dishId, (requestedDishMap.get(dishId) || 0) + quantity);
    }

    const dishIds = Array.from(requestedDishMap.keys());

    // 3. Backend Verification from Database:
    // Lookup current dish names and prices securely from the database.
    // NEVER TRUST client-sent dish names or prices!
    const dishesInDb = await db('dishes').whereIn('id', dishIds);

    if (dishesInDb.length !== dishIds.length) {
      return res.status(400).json({ success: false, error: 'One or more selected dishes could not be found.' });
    }

    // Verify all dishes are currently available
    const dbDishMap = new Map();
    for (const dish of dishesInDb) {
      if (!dish.is_available) {
        return res.status(400).json({
          success: false,
          error: `The dish "${dish.name}" is currently sold out / unavailable. Please adjust your order.`
        });
      }
      dbDishMap.set(dish.id, dish);
    }

    // Prepare snapshotted items and compute total amount
    let totalAmount = 0;
    const preparedItems = [];

    for (const [dishId, quantity] of requestedDishMap.entries()) {
      const dbDish = dbDishMap.get(dishId);
      const unitPrice = Number(dbDish.price);
      const subtotal = Math.round(unitPrice * quantity * 100) / 100;
      totalAmount += subtotal;

      preparedItems.push({
        dish_id: dbDish.id,
        dish_name_at_booking: dbDish.name, // snapshot
        unit_price_at_booking: unitPrice,  // snapshot
        quantity,
        subtotal
      });
    }

    totalAmount = Math.round(totalAmount * 100) / 100;
    const bookingReference = generateOrderReference(resolvedOrderType);
    const userId = req.user ? req.user.id : null;

    // 4. Atomic Database Transaction:
    let createdBooking;
    let createdItems;

    await db.transaction(async (trx) => {
      const [bookingIdResult] = await trx('bookings').insert({
        user_id: userId,
        booking_reference: bookingReference,
        order_type: resolvedOrderType,
        table_number: resolvedTableNumber,
        customer_name: customer_name.trim(),
        customer_email: customer_email.trim().toLowerCase(),
        customer_phone: customer_phone ? customer_phone.trim() : null,
        delivery_address: null,
        payment_method,
        requested_date: scheduledDate,
        requested_time: scheduledTime,
        special_notes: special_notes ? special_notes.trim() : null,
        status: 'new',
        total_amount: totalAmount,
        notification_status: 'pending',
        notification_retries: 0,
        created_at: new Date(),
        updated_at: new Date()
      }).returning('id');

      const bookingId = typeof bookingIdResult === 'object' ? bookingIdResult.id : bookingIdResult;

      const itemsToInsert = preparedItems.map(item => ({
        booking_id: bookingId,
        dish_id: item.dish_id,
        dish_name_at_booking: item.dish_name_at_booking,
        unit_price_at_booking: item.unit_price_at_booking,
        quantity: item.quantity,
        subtotal: item.subtotal
      }));

      await trx('booking_items').insert(itemsToInsert);

      createdBooking = await trx('bookings').where({ id: bookingId }).first();
      createdItems = await trx('booking_items').where({ booking_id: bookingId });
    });

    const formattedOrder = formatBookingWithItems(createdBooking, createdItems);

    // 5. Broadcast real-time SSE event to all connected Kitchen/Admin/Customer screens!
    try {
      broadcastOrderEvent('NEW_ORDER', formattedOrder);
    } catch (sseErr) {
      console.warn('Real-time broadcast warning:', sseErr.message);
    }

    // 6. Post-Commit Notification Service:
    sendBookingNotification(createdBooking, createdItems)
      .then(result => {
        if (!result.success) {
          console.warn(`Order notification deferred/failed for ${bookingReference}:`, result.error);
        }
      })
      .catch(err => {
        console.error(`Unexpected notification error for ${bookingReference}:`, err);
      });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      booking: formattedOrder
    });

  } catch (error) {
    console.error('Order submission error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process your order. Please try again or contact the restaurant.'
    });
  }
});

// GET /api/customer/orders (or /api/orders/my-orders)
// Authenticated customer endpoint: returns all orders for the signed-in customer
router.get('/customer/orders', verifyCustomer, async (req, res) => {
  try {
    const userOrders = await db('bookings')
      .where('user_id', req.user.id)
      .orWhere('customer_email', req.user.email.toLowerCase())
      .orderBy('created_at', 'desc');

    const bookingIds = userOrders.map(b => b.id);
    const items = bookingIds.length > 0
      ? await db('booking_items').whereIn('booking_id', bookingIds)
      : [];

    const itemsByBooking = {};
    for (const item of items) {
      if (!itemsByBooking[item.booking_id]) itemsByBooking[item.booking_id] = [];
      itemsByBooking[item.booking_id].push(item);
    }

    const populated = userOrders.map(b => formatBookingWithItems(b, itemsByBooking[b.id] || []));

    return res.json({
      success: true,
      count: populated.length,
      orders: populated
    });
  } catch (error) {
    console.error('Customer orders error:', error);
    return res.status(500).json({ success: false, error: 'Failed to load customer orders' });
  }
});

// GET /api/orders/public/:reference
// Public endpoint for customer to track single placed order by reference (Strictly rate-limited & masked for privacy)
router.get('/public/:reference', rateLimiter({ windowMs: 60 * 1000, max: 20 }), async (req, res) => {
  try {
    const rawRef = req.params.reference || '';
    const reference = rawRef.trim().toUpperCase();

    // Validate format (Prefix-YYYYMMDD-HEX)
    if (!reference || reference.length < 8 || reference.length > 32) {
      return res.status(400).json({ success: false, error: 'Invalid order reference format.' });
    }

    const booking = await db('bookings').where({ booking_reference: reference }).first();

    if (!booking) {
      return res.status(404).json({ success: false, error: 'No order found with reference: ' + reference });
    }

    const items = await db('booking_items').where({ booking_id: booking.id });
    const formatted = formatBookingWithItems(booking, items);

    // Mask sensitive contact details for public unauthorized queries
    const maskedOrder = {
      ...formatted,
      customer_email: maskEmail(formatted.customer_email),
      customer_phone: maskPhone(formatted.customer_phone)
    };

    return res.json({
      success: true,
      booking: maskedOrder,
      order: maskedOrder
    });
  } catch (error) {
    console.error('Error fetching public order:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve order details' });
  }
});

// GET /api/orders/public/:reference/receipt (or /api/bookings/public/:reference/receipt)
// Public download / preview of official order PDF receipt
router.get('/public/:reference/receipt', rateLimiter({ windowMs: 60 * 1000, max: 20 }), async (req, res) => {
  try {
    const rawRef = req.params.reference || '';
    const reference = rawRef.trim().toUpperCase();

    if (!reference || reference.length < 8 || reference.length > 32) {
      return res.status(400).json({ success: false, error: 'Invalid order reference.' });
    }

    const booking = await db('bookings').where({ booking_reference: reference }).first();
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }

    const items = await db('booking_items').where({ booking_id: booking.id });
    const orderData = formatBookingWithItems(booking, items);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="BistroBella_Receipt_${reference}.pdf"`);

    generateOrderInvoice(orderData, res);
  } catch (error) {
    console.error('Invoice generation error:', error);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, error: 'Failed to generate receipt PDF' });
    }
  }
});

// GET /api/orders/:id/receipt
// Authenticated invoice download by order ID (Customer or Staff)
router.get('/:id/receipt', optionalUser, async (req, res) => {
  try {
    const booking = await db('bookings').where({ id: req.params.id }).first();
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }

    const isOwner = req.user && (req.user.id === booking.user_id || req.user.email === booking.customer_email);
    const isStaff = req.user && (req.user.role === 'admin' || req.user.role === 'kitchen');

    if (!isOwner && !isStaff) {
      return res.status(403).json({ success: false, error: 'Unauthorized to access this receipt.' });
    }

    const items = await db('booking_items').where({ booking_id: booking.id });
    const orderData = formatBookingWithItems(booking, items);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="BistroBella_Receipt_${booking.booking_reference}.pdf"`);

    generateOrderInvoice(orderData, res);
  } catch (error) {
    console.error('Invoice generation error:', error);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, error: 'Failed to generate receipt PDF' });
    }
  }
});

// GET /api/orders - STAFF ONLY (Kitchen or Admin)
// List all orders with filters, search, and pagination
router.get('/', verifyStaff, async (req, res) => {
  try {
    const { status, order_type, search, page = 1, limit = 50 } = req.query;

    let query = db('bookings');

    if (status && status !== 'all') {
      query = query.where({ status });
    }

    if (order_type && order_type !== 'all') {
      const normalizedType = (order_type === 'takeaway' || order_type === 'pickup') ? 'pickup' : order_type;
      query = query.where({ order_type: normalizedType });
    }

    if (search) {
      const term = `%${search.trim()}%`;
      query = query.where((builder) => {
        builder.where('customer_name', 'like', term)
          .orWhere('customer_email', 'like', term)
          .orWhere('customer_phone', 'like', term)
          .orWhere('delivery_address', 'like', term)
          .orWhere('booking_reference', 'like', term);
      });
    }

    const offset = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const bookings = await query
      .orderBy('created_at', 'desc')
      .limit(parseInt(limit, 10))
      .offset(offset);

    const bookingIds = bookings.map(b => b.id);
    const items = bookingIds.length > 0
      ? await db('booking_items').whereIn('booking_id', bookingIds)
      : [];

    const itemsByBooking = {};
    for (const item of items) {
      if (!itemsByBooking[item.booking_id]) itemsByBooking[item.booking_id] = [];
      itemsByBooking[item.booking_id].push(item);
    }

    const populated = bookings.map(b => formatBookingWithItems(b, itemsByBooking[b.id] || []));

    return res.json({
      success: true,
      count: populated.length,
      bookings: populated
    });
  } catch (error) {
    console.error('Error fetching staff orders:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve orders' });
  }
});

// GET /api/orders/:id - STAFF ONLY
router.get('/:id', verifyStaff, async (req, res) => {
  try {
    const booking = await db('bookings').where({ id: req.params.id }).first();
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    const items = await db('booking_items').where({ booking_id: booking.id });
    return res.json({
      success: true,
      booking: formatBookingWithItems(booking, items)
    });
  } catch (error) {
    console.error('Error fetching order details:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve order' });
  }
});

// PATCH /api/orders/:id/status - STAFF ONLY (Kitchen or Admin)
// Updates preparation & order status and broadcasts in real-time
router.patch('/:id/status', verifyStaff, async (req, res) => {
  try {
    const bookingId = req.params.id;
    const { status } = req.body;

    const allowedStatuses = ['new', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Allowed values: ${allowedStatuses.join(', ')}`
      });
    }

    const booking = await db('bookings').where({ id: bookingId }).first();
    if (!booking) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    const previousStatus = booking.status;
    await db('bookings').where({ id: bookingId }).update({
      status,
      updated_at: new Date()
    });

    const updatedBooking = await db('bookings').where({ id: bookingId }).first();
    const items = await db('booking_items').where({ booking_id: bookingId });
    const formattedUpdated = formatBookingWithItems(updatedBooking, items);

    // Broadcast real-time SSE event to all connected clients!
    try {
      broadcastOrderEvent('ORDER_UPDATED', formattedUpdated);
    } catch (sseErr) {
      console.warn('Real-time broadcast warning:', sseErr.message);
    }

    await logAudit({
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'UPDATE_ORDER_STATUS',
      targetType: 'order',
      targetId: bookingId,
      details: { reference: booking.booking_reference, from: previousStatus, to: status, staffRole: req.user.role }
    });

    return res.json({
      success: true,
      message: `Order status updated to ${status}`,
      status,
      order: formattedUpdated,
      booking: formattedUpdated
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    return res.status(500).json({ success: false, error: 'Failed to update order status' });
  }
});

// POST /api/orders/:id/resend-notification - ADMIN ONLY
router.post('/:id/resend-notification', verifyAdmin, async (req, res) => {
  try {
    const bookingId = req.params.id;
    const result = await retryBookingNotification(bookingId);

    await logAudit({
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'RETRY_ORDER_NOTIFICATION',
      targetType: 'order',
      targetId: bookingId,
      details: { outcome: result }
    });

    return res.json({
      success: true,
      message: result.success ? 'Order notification dispatched successfully' : 'Notification attempt failed',
      notification: result
    });
  } catch (error) {
    console.error('Error resending order notification:', error);
    return res.status(500).json({ success: false, error: error.message || 'Failed to retry notification' });
  }
});

module.exports = router;
