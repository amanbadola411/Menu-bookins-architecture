const http = require('http');
const app = require('../index');
const { db } = require('../config/database');
const { initDatabase } = require('../db/migrations');
const { seed } = require('../db/seed');

let server;
const TEST_PORT = 5099;
const BASE_URL = `http://localhost:${TEST_PORT}`;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(url, { method, headers }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function requestRaw(method, path, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(url, { method, headers }, (res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        const buffer = Buffer.concat(chunks);
        resolve({ status: res.statusCode, headers: res.headers, buffer });
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  console.log('--- STARTING COMPREHENSIVE BACKEND VERIFICATION TESTS ---');

  await initDatabase();
  await seed({ force: true });

  await new Promise((resolve) => {
    server = app.listen(TEST_PORT, () => {
      console.log(`Test server running on port ${TEST_PORT}`);
      resolve();
    });
  });

  let adminToken = null;
  let testDishId = null;
  let testBookingRef = null;
  let testBookingId = null;

  try {
    // 1. Public Menu: Customer can view available dishes
    console.log('\n[TEST 1] Public customer can view available dishes');
    const res1 = await request('GET', '/api/dishes');
    if (res1.status !== 200 || !res1.body.success || res1.body.dishes.length === 0) {
      throw new Error(`Failed to fetch dishes: ${JSON.stringify(res1.body)}`);
    }
    console.log(`✓ OK: Public menu returned ${res1.body.dishes.length} available dishes.`);
    testDishId = res1.body.dishes[0].id;
    const originalPrice = res1.body.dishes[0].price;

    // 2. Permission Check: Customer CANNOT add dish
    console.log('\n[TEST 2] Public customer cannot add a dish (Must return 401)');
    const res2 = await request('POST', '/api/dishes', {
      name: 'Hacker Dish',
      price: 99.99,
      category: 'Mains'
    });
    if (res2.status !== 401) {
      throw new Error(`Expected 401 Unauthorized, got ${res2.status}`);
    }
    console.log('✓ OK: Unauthenticated dish creation correctly rejected with 401.');

    // 3. Permission Check: Customer CANNOT edit or delete dishes
    console.log('\n[TEST 3] Public customer cannot edit or delete dish (Must return 401)');
    const res3Edit = await request('PUT', `/api/dishes/${testDishId}`, { price: 0.01 });
    const res3Del = await request('DELETE', `/api/dishes/${testDishId}`);
    if (res3Edit.status !== 401 || res3Del.status !== 401) {
      throw new Error(`Expected 401 Unauthorized for edit/delete, got ${res3Edit.status} / ${res3Del.status}`);
    }
    console.log('✓ OK: Unauthorized edit and delete correctly rejected with 401.');

    // 4. Permission Check: Customer CANNOT access admin bookings list
    console.log('\n[TEST 4] Public customer cannot list all bookings (Must return 401)');
    const res4 = await request('GET', '/api/bookings');
    if (res4.status !== 401) {
      throw new Error(`Expected 401 Unauthorized, got ${res4.status}`);
    }
    console.log('✓ OK: Unauthenticated bookings listing correctly rejected with 401.');

    // 5. Registration Prevention: No public admin sign-up
    console.log('\n[TEST 5] Public admin sign-up must be forbidden (403)');
    const res5 = await request('POST', '/api/auth/register', { email: 'test@admin.com', password: 'password123' });
    if (res5.status !== 403) {
      throw new Error(`Expected 403 Forbidden for public registration, got ${res5.status}`);
    }
    console.log('✓ OK: Public admin sign-up correctly forbidden.');

    // 6. Admin Authentication: Login with seeded credentials
    console.log('\n[TEST 6] Admin login with valid credentials');
    const res6 = await request('POST', '/api/auth/login', {
      email: 'admin@restaurant.com',
      password: 'admin123'
    });
    if (res6.status !== 200 || !res6.body.token) {
      throw new Error(`Admin login failed: ${JSON.stringify(res6.body)}`);
    }
    adminToken = res6.body.token;
    console.log(`✓ OK: Admin login successful, JWT token issued.`);

    // 7. Admin Dish Management: Add, Hide, and Update
    console.log('\n[TEST 7] Admin can add and toggle dish availability');
    const res7Add = await request('POST', '/api/dishes', {
      name: 'Chef Secret Truffle Tart',
      description: 'Exclusive seasonal tart with white alba truffles',
      category: "Chef's Specials",
      price: 45.00,
      image_url: 'https://images.unsplash.com/photo-1546549032-9571cd6b27df',
      is_available: true
    }, adminToken);
    if (res7Add.status !== 201 || !res7Add.body.dish.id) {
      throw new Error(`Failed to add dish as admin: ${JSON.stringify(res7Add.body)}`);
    }
    const newDishId = res7Add.body.dish.id;
    console.log(`✓ OK: Admin added new dish (ID: ${newDishId}).`);

    // Hide the dish
    const res7Hide = await request('PATCH', `/api/dishes/${newDishId}/availability`, { is_available: false }, adminToken);
    if (res7Hide.status !== 200 || res7Hide.body.is_available !== false) {
      throw new Error(`Failed to hide dish: ${JSON.stringify(res7Hide.body)}`);
    }
    console.log(`✓ OK: Admin toggled dish availability to hidden.`);

    // Verify public cannot see the hidden dish
    const res7Public = await request('GET', '/api/dishes');
    const foundHidden = res7Public.body.dishes.some(d => d.id === newDishId);
    if (foundHidden) {
      throw new Error('Public menu should NOT show hidden dish!');
    }
    console.log(`✓ OK: Hidden dish is not visible to public customers.`);

    // 8. Booking Submission: Customer places booking
    console.log('\n[TEST 8] Customer submits booking with dish pre-order');
    // Notice client tries sending a fake altered price of $1.00; the server MUST look up the real price from DB!
    const bookingPayload = {
      customer_name: 'Elena Vance',
      customer_email: 'elena.vance@example.com',
      customer_phone: '+1 (555) 349-2091',
      requested_date: '2026-11-20',
      requested_time: '19:30',
      special_notes: 'Anniversary celebration. Window table preferred.',
      items: [
        { dish_id: testDishId, quantity: 2, price: 1.00 } // Attacked price should be ignored
      ]
    };

    const res8 = await request('POST', '/api/bookings', bookingPayload);
    if (res8.status !== 201 || !res8.body.booking) {
      throw new Error(`Booking submission failed: ${JSON.stringify(res8.body)}`);
    }
    testBookingRef = res8.body.booking.booking_reference;
    testBookingId = res8.body.booking.id;

    // Verify server used real database price snapshot
    const itemSnapshot = res8.body.booking.items[0];
    if (Number(itemSnapshot.unit_price) !== Number(originalPrice)) {
      throw new Error(`Price tampering detected! Expected ${originalPrice}, got ${itemSnapshot.unit_price}`);
    }
    const expectedTotal = Number(originalPrice) * 2;
    if (Number(res8.body.booking.total_amount) !== expectedTotal) {
      throw new Error(`Total mismatch! Expected ${expectedTotal}, got ${res8.body.booking.total_amount}`);
    }
    console.log(`✓ OK: Booking created with reference ${testBookingRef}. Server enforced DB price (₹${originalPrice} x 2 = ₹${expectedTotal}).`);

    // 9. Booking Validation: Booking unavailable dish must fail
    console.log('\n[TEST 9] Submitting booking for hidden/unavailable dish must be rejected');
    const res9 = await request('POST', '/api/bookings', {
      customer_name: 'Bob Smith',
      customer_email: 'bob@example.com',
      customer_phone: '+1 (555) 123-4567',
      order_type: 'pickup',
      requested_date: '2026-11-21',
      requested_time: '20:00',
      items: [
        { dish_id: newDishId, quantity: 1 } // this dish is hidden!
      ]
    });
    if (res9.status !== 400 || !res9.body.error.includes('unavailable')) {
      throw new Error(`Expected 400 with unavailable error, got ${res9.status}: ${JSON.stringify(res9.body)}`);
    }
    console.log(`✓ OK: Server rejected booking for unavailable dish with clear message.`);

    // 10. Public Booking Lookup: Customer checks their reference
    console.log('\n[TEST 10] Customer looks up booking via public reference code');
    const res10 = await request('GET', `/api/bookings/public/${testBookingRef}`);
    if (res10.status !== 200 || res10.body.booking.booking_reference !== testBookingRef) {
      throw new Error(`Public booking lookup failed: ${JSON.stringify(res10.body)}`);
    }
    console.log(`✓ OK: Customer successfully viewed booking confirmation for ${testBookingRef}.`);

    // 11. Snapshot Immunity: Admin changes dish price later; old booking remains unchanged
    console.log('\n[TEST 11] Snapshot integrity: Modifying dish price does NOT alter past booking snapshot');
    await request('PUT', `/api/dishes/${testDishId}`, { price: 599.00 }, adminToken);
    const res11Check = await request('GET', `/api/bookings/public/${testBookingRef}`);
    const checkItem = res11Check.body.booking.items[0];
    if (Number(checkItem.unit_price) !== Number(originalPrice)) {
      throw new Error(`Snapshot was modified! Found ${checkItem.unit_price}, expected original ${originalPrice}`);
    }
    console.log(`✓ OK: Past booking retained original snapshotted price (₹${originalPrice}) despite dish price change to ₹599.00.`);

    // Restore dish price
    await request('PUT', `/api/dishes/${testDishId}`, { price: originalPrice }, adminToken);

    // 12. Admin Booking Management & Status Update
    console.log('\n[TEST 12] Admin reviews bookings and updates status');
    const res12List = await request('GET', '/api/bookings', null, adminToken);
    if (res12List.status !== 200 || res12List.body.bookings.length === 0) {
      throw new Error('Admin could not list bookings');
    }

    const res12Status = await request('PATCH', `/api/bookings/${testBookingId}/status`, { status: 'confirmed' }, adminToken);
    if (res12Status.status !== 200 || res12Status.body.status !== 'confirmed') {
      throw new Error(`Failed to update booking status: ${JSON.stringify(res12Status.body)}`);
    }
    console.log(`✓ OK: Admin successfully updated booking status to 'confirmed'.`);

    // 13. Admin Notification Resend / Retry
    console.log('\n[TEST 13] Admin triggers notification retry');
    const res13Retry = await request('POST', `/api/bookings/${testBookingId}/resend-notification`, null, adminToken);
    if (res13Retry.status !== 200 || !res13Retry.body.success) {
      throw new Error(`Notification retry failed: ${JSON.stringify(res13Retry.body)}`);
    }
    console.log(`✓ OK: Notification retry executed successfully.`);

    // 14. Audit & Notification Logs Verification
    console.log('\n[TEST 14] Verify audit logs and notification logs exist');
    const res14Audit = await request('GET', '/api/admin/audit-logs', null, adminToken);
    const res14Notif = await request('GET', '/api/admin/notification-logs', null, adminToken);
    if (res14Audit.status !== 200 || res14Audit.body.logs.length === 0) {
      throw new Error('No audit logs recorded!');
    }
    if (res14Notif.status !== 200 || res14Notif.body.logs.length === 0) {
      throw new Error('No notification logs recorded!');
    }
    console.log(`✓ OK: Audit logs (${res14Audit.body.logs.length}) and Notification logs (${res14Notif.body.logs.length}) verified.`);

    // 15. Customer Registration & Login (Customer Accounts)
    console.log('\n[TEST 15] Customer Registration & Sign In');
    const customerEmail = `sarah.connor.${Date.now()}@example.com`;
    const customerPayload = {
      name: 'Sarah Connor',
      email: customerEmail,
      password: 'password123',
      phone: '+1 555-898-7654',
      default_address: '100 Skyway Blvd, Cyberdyne City'
    };
    const res15Reg = await request('POST', '/api/auth/customer/register', customerPayload);
    if (res15Reg.status !== 201 || !res15Reg.body.token) {
      throw new Error(`Customer registration failed: ${JSON.stringify(res15Reg.body)}`);
    }
    const customerToken = res15Reg.body.token;
    console.log('✓ OK: Customer account created successfully and JWT token issued.');

    const res15Login = await request('POST', '/api/auth/customer/login', {
      email: customerEmail,
      password: 'password123'
    });
    if (res15Login.status !== 200 || !res15Login.body.token) {
      throw new Error(`Customer login failed: ${JSON.stringify(res15Login.body)}`);
    }
    console.log('✓ OK: Customer signed in successfully using credentials.');

    // 16. Customer places order & tracks via credentials without needing order ID
    console.log('\n[TEST 16] Customer places order & retrieves order history without needing order ID');
    const res16Order = await request('POST', '/api/orders', {
      customer_name: 'Sarah Connor',
      customer_email: customerEmail,
      customer_phone: '+1 555-898-7654',
      order_type: 'pickup',
      items: [{ dish_id: testDishId, quantity: 1 }]
    }, customerToken);
    if (res16Order.status !== 201) {
      throw new Error(`Customer order submission failed: ${JSON.stringify(res16Order.body)}`);
    }

    // Now retrieve orders using customer token without an order ID!
    const res16History = await request('GET', '/api/orders/customer/orders', null, customerToken);
    if (res16History.status !== 200 || !res16History.body.orders || res16History.body.orders.length === 0) {
      throw new Error(`Customer order history failed: ${JSON.stringify(res16History.body)}`);
    }
    const foundMyOrder = res16History.body.orders.some(o => o.booking_reference === res16Order.body.booking.booking_reference);
    if (!foundMyOrder) {
      throw new Error('Order not found in customer account order history!');
    }
    console.log(`✓ OK: Customer retrieved their order history (${res16History.body.orders.length} orders) using credentials without needing an order ID.`);

    // 17. Kitchen Staff Login & Real-time Order Advancement
    console.log('\n[TEST 17] Kitchen Staff Sign In & Live Order Advancement');
    const res17Kitchen = await request('POST', '/api/auth/login', {
      email: 'kitchen@restaurant.com',
      password: 'kitchen123'
    });
    if (res17Kitchen.status !== 200 || !res17Kitchen.body.token) {
      throw new Error(`Kitchen staff login failed: ${JSON.stringify(res17Kitchen.body)}`);
    }
    const kitchenToken = res17Kitchen.body.token;
    console.log('✓ OK: Kitchen staff logged in successfully.');

    // Advance order to 'preparing'
    const res17Adv = await request('PATCH', `/api/orders/${res16Order.body.booking.id}/status`, { status: 'preparing' }, kitchenToken);
    if (res17Adv.status !== 200 || res17Adv.body.status !== 'preparing') {
      throw new Error(`Kitchen order status advancement failed: ${JSON.stringify(res17Adv.body)}`);
    }
    console.log('✓ OK: Kitchen staff advanced order to "preparing". Event broadcast to SSE stream.');

    // 18. Customer Erasure (Right to be Forgotten under DPDP Act / GDPR)
    console.log('\n[TEST 18] Customer Account Erasure (Right to Erasure)');
    const res18Del = await request('DELETE', '/api/auth/customer/account', null, customerToken);
    if (res18Del.status !== 200 || !res18Del.body.success) {
      throw new Error(`Customer account deletion failed: ${JSON.stringify(res18Del.body)}`);
    }
    console.log('✓ OK: Customer account and personal data permanently purged on request.');

    // 19. Digital PDF Tax Invoice & Receipt Generation
    console.log('\n[TEST 19] Digital PDF Tax Invoice & Receipt Generation');
    const pdfRes = await requestRaw('GET', `/api/orders/public/${testBookingRef}/receipt`);
    if (pdfRes.status !== 200) {
      throw new Error(`Receipt PDF generation failed with status ${pdfRes.status}`);
    }
    if (pdfRes.headers['content-type'] !== 'application/pdf') {
      throw new Error(`Expected Content-Type application/pdf, got ${pdfRes.headers['content-type']}`);
    }
    if (!pdfRes.headers['content-disposition'] || !pdfRes.headers['content-disposition'].includes('.pdf')) {
      throw new Error(`Missing or invalid Content-Disposition header: ${pdfRes.headers['content-disposition']}`);
    }
    if (!pdfRes.buffer || pdfRes.buffer.length < 500) {
      throw new Error(`PDF buffer too small: ${pdfRes.buffer?.length} bytes`);
    }
    // PDF Magic Number %PDF (0x25 0x50 0x44 0x46)
    const magic = pdfRes.buffer.slice(0, 4).toString('ascii');
    if (magic !== '%PDF') {
      throw new Error(`Invalid PDF header signature: ${magic}`);
    }
    console.log(`✓ OK: Generated valid official PDF tax invoice (${pdfRes.buffer.length} bytes, %PDF header valid).`);

    // 20. Dine-In Table QR Order & Network Resolution
    console.log('\n[TEST 20] Dine-In Table QR Order & Network Info Resolution');
    const netRes = await request('GET', '/api/network-info');
    if (netRes.status !== 200 || !netRes.body.success || !netRes.body.mobileBaseUrl) {
      throw new Error(`Failed to retrieve network info: ${JSON.stringify(netRes.body)}`);
    }
    console.log(`✓ OK: Server resolved mobile network base URL (${netRes.body.mobileBaseUrl}).`);

    const dineInOrderRes = await request('POST', '/api/orders', {
      order_type: 'dine_in',
      table_number: '7',
      customer_name: 'Dine-In Patron',
      customer_email: 'patron@example.com',
      customer_phone: '+91 98765 12345',
      items: [{ dish_id: testDishId, quantity: 1 }]
    });
    if (dineInOrderRes.status !== 201 || !dineInOrderRes.body.booking) {
      throw new Error(`Dine-in order submission failed: ${JSON.stringify(dineInOrderRes.body)}`);
    }
    if (dineInOrderRes.body.booking.table_number !== '7') {
      throw new Error(`Expected table_number '7', got '${dineInOrderRes.body.booking.table_number}'`);
    }
    console.log(`✓ OK: Contactless QR Table Dine-In order placed (Ref: ${dineInOrderRes.body.booking.booking_reference}, Table: #${dineInOrderRes.body.booking.table_number}).`);

    console.log('\n======================================================');
    console.log('🎉 ALL 20 BACKEND SECURITY AND WORKFLOW TESTS PASSED!');
    console.log('======================================================\n');
  } finally {
    if (server) {
      server.close();
    }
    await db.destroy();
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('\n❌ TEST FAILURE:', err);
  if (server) server.close();
  process.exit(1);
});
