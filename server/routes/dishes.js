const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { verifyAdmin, optionalAdmin } = require('../middleware/auth');
const { logAudit } = require('../services/auditService');

// GET /api/dishes
// Public customers get ONLY available dishes.
// Authenticated admin gets ALL dishes (including unavailable) with status.
router.get('/', optionalAdmin, async (req, res) => {
  try {
    const isAdmin = Boolean(req.user && req.user.role === 'admin');

    let query = db('dishes');
    if (!isAdmin) {
      // Strictly enforce visibility: customers cannot see hidden dishes
      query = query.where({ is_available: true });
    }

    const category = req.query.category;
    if (category && category !== 'All') {
      query = query.where({ category });
    }

    const dishes = await query.orderBy('created_at', 'desc');

    return res.json({
      success: true,
      count: dishes.length,
      dishes: dishes.map(d => ({
        ...d,
        price: Number(d.price),
        is_available: Boolean(d.is_available)
      }))
    });
  } catch (error) {
    console.error('Error fetching dishes:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve menu dishes'
    });
  }
});

// GET /api/dishes/:id
router.get('/:id', optionalAdmin, async (req, res) => {
  try {
    const dish = await db('dishes').where({ id: req.params.id }).first();
    if (!dish) {
      return res.status(404).json({ success: false, error: 'Dish not found' });
    }

    const isAdmin = Boolean(req.user && req.user.role === 'admin');
    if (!dish.is_available && !isAdmin) {
      return res.status(404).json({ success: false, error: 'Dish is currently not available' });
    }

    return res.json({
      success: true,
      dish: {
        ...dish,
        price: Number(dish.price),
        is_available: Boolean(dish.is_available)
      }
    });
  } catch (error) {
    console.error('Error fetching dish:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve dish' });
  }
});

// POST /api/dishes - ADMIN ONLY
router.post('/', verifyAdmin, async (req, res) => {
  try {
    const { name, description, category, price, image_url, is_available } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ success: false, error: 'Dish name must be at least 2 characters' });
    }

    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({ success: false, error: 'Price must be a valid positive number' });
    }

    const [dishId] = await db('dishes').insert({
      name: name.trim(),
      description: description ? description.trim() : '',
      category: category ? category.trim() : 'Mains',
      price: parsedPrice,
      image_url: image_url ? image_url.trim() : '',
      is_available: is_available !== undefined ? Boolean(is_available) : true,
      created_at: new Date(),
      updated_at: new Date()
    }).returning('id');

    const createdId = typeof dishId === 'object' ? dishId.id : dishId;
    const newDish = await db('dishes').where({ id: createdId }).first();

    await logAudit({
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'DISH_CREATED',
      targetType: 'dish',
      targetId: createdId,
      details: { name: newDish.name, price: newDish.price, category: newDish.category }
    });

    return res.status(201).json({
      success: true,
      message: 'Dish created successfully',
      dish: {
        ...newDish,
        price: Number(newDish.price),
        is_available: Boolean(newDish.is_available)
      }
    });
  } catch (error) {
    console.error('Error creating dish:', error);
    return res.status(500).json({ success: false, error: 'Failed to create dish' });
  }
});

// PUT /api/dishes/:id - ADMIN ONLY
router.put('/:id', verifyAdmin, async (req, res) => {
  try {
    const dishId = req.params.id;
    const existing = await db('dishes').where({ id: dishId }).first();
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Dish not found' });
    }

    const { name, description, category, price, image_url, is_available } = req.body;

    const updates = {
      updated_at: new Date()
    };

    if (name !== undefined) {
      if (name.trim().length < 2) {
        return res.status(400).json({ success: false, error: 'Dish name must be at least 2 characters' });
      }
      updates.name = name.trim();
    }

    if (description !== undefined) updates.description = description.trim();
    if (category !== undefined) updates.category = category.trim();

    if (price !== undefined) {
      const parsedPrice = parseFloat(price);
      if (isNaN(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({ success: false, error: 'Price must be a valid positive number' });
      }
      updates.price = parsedPrice;
    }

    if (image_url !== undefined) updates.image_url = image_url.trim();
    if (is_available !== undefined) updates.is_available = Boolean(is_available);

    await db('dishes').where({ id: dishId }).update(updates);

    const updatedDish = await db('dishes').where({ id: dishId }).first();

    await logAudit({
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'DISH_UPDATED',
      targetType: 'dish',
      targetId: dishId,
      details: { previous: existing, updated: updates }
    });

    return res.json({
      success: true,
      message: 'Dish updated successfully',
      dish: {
        ...updatedDish,
        price: Number(updatedDish.price),
        is_available: Boolean(updatedDish.is_available)
      }
    });
  } catch (error) {
    console.error('Error updating dish:', error);
    return res.status(500).json({ success: false, error: 'Failed to update dish' });
  }
});

// PATCH /api/dishes/:id/availability - ADMIN ONLY (Quick toggle / hide dish)
router.patch('/:id/availability', verifyAdmin, async (req, res) => {
  try {
    const dishId = req.params.id;
    const existing = await db('dishes').where({ id: dishId }).first();
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Dish not found' });
    }

    const newStatus = req.body.is_available !== undefined
      ? Boolean(req.body.is_available)
      : !existing.is_available;

    await db('dishes').where({ id: dishId }).update({
      is_available: newStatus,
      updated_at: new Date()
    });

    await logAudit({
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'DISH_AVAILABILITY_TOGGLED',
      targetType: 'dish',
      targetId: dishId,
      details: { previous: existing.is_available, current: newStatus }
    });

    return res.json({
      success: true,
      message: `Dish availability changed to ${newStatus ? 'available' : 'hidden'}`,
      is_available: newStatus
    });
  } catch (error) {
    console.error('Error toggling dish availability:', error);
    return res.status(500).json({ success: false, error: 'Failed to toggle availability' });
  }
});

// DELETE /api/dishes/:id - ADMIN ONLY
router.delete('/:id', verifyAdmin, async (req, res) => {
  try {
    const dishId = req.params.id;
    const existing = await db('dishes').where({ id: dishId }).first();
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Dish not found' });
    }

    // Delete dish. Existing booking_items have on delete SET NULL and retain the dish_name_at_booking and unit_price_at_booking snapshots!
    await db('dishes').where({ id: dishId }).del();

    await logAudit({
      userId: req.user.id,
      userEmail: req.user.email,
      action: 'DISH_DELETED',
      targetType: 'dish',
      targetId: dishId,
      details: { name: existing.name }
    });

    return res.json({
      success: true,
      message: 'Dish removed from menu'
    });
  } catch (error) {
    console.error('Error deleting dish:', error);
    return res.status(500).json({ success: false, error: 'Failed to delete dish' });
  }
});

module.exports = router;
