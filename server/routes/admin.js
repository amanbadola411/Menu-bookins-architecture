const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { verifyAdmin } = require('../middleware/auth');

// All routes here require admin privileges
router.use(verifyAdmin);

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const totalBookings = await db('bookings').count('id as count').first();
    const newBookings = await db('bookings').where({ status: 'new' }).count('id as count').first();
    const confirmedBookings = await db('bookings').where({ status: 'confirmed' }).count('id as count').first();
    const completedBookings = await db('bookings').where({ status: 'completed' }).count('id as count').first();
    const cancelledBookings = await db('bookings').where({ status: 'cancelled' }).count('id as count').first();

    const totalDishes = await db('dishes').count('id as count').first();
    const availableDishes = await db('dishes').where({ is_available: true }).count('id as count').first();
    const hiddenDishes = await db('dishes').where({ is_available: false }).count('id as count').first();

    const revenueResult = await db('bookings')
      .whereIn('status', ['new', 'confirmed', 'completed'])
      .sum('total_amount as total')
      .first();

    const notificationSent = await db('bookings').where({ notification_status: 'sent' }).count('id as count').first();
    const notificationFailed = await db('bookings').where({ notification_status: 'failed' }).count('id as count').first();
    const notificationPending = await db('bookings').where({ notification_status: 'pending' }).count('id as count').first();

    const getCount = (row) => Number((row && (row.count || row['count'])) || 0);

    return res.json({
      success: true,
      stats: {
        bookings: {
          total: getCount(totalBookings),
          new: getCount(newBookings),
          confirmed: getCount(confirmedBookings),
          completed: getCount(completedBookings),
          cancelled: getCount(cancelledBookings),
          estimatedRevenue: Number(revenueResult?.total || 0)
        },
        menu: {
          total: getCount(totalDishes),
          available: getCount(availableDishes),
          hidden: getCount(hiddenDishes)
        },
        notifications: {
          sent: getCount(notificationSent),
          failed: getCount(notificationFailed),
          pending: getCount(notificationPending)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve stats' });
  }
});

// GET /api/admin/audit-logs
router.get('/audit-logs', async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const logs = await db('audit_logs')
      .orderBy('created_at', 'desc')
      .limit(parseInt(limit, 10));

    return res.json({
      success: true,
      logs: logs.map(l => ({
        ...l,
        details: (() => {
          try {
            return JSON.parse(l.details);
          } catch {
            return l.details;
          }
        })()
      }))
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve audit logs' });
  }
});

// GET /api/admin/notification-logs
router.get('/notification-logs', async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const logs = await db('notification_logs')
      .leftJoin('bookings', 'notification_logs.booking_id', 'bookings.id')
      .select(
        'notification_logs.*',
        'bookings.booking_reference',
        'bookings.customer_name'
      )
      .orderBy('notification_logs.created_at', 'desc')
      .limit(parseInt(limit, 10));

    return res.json({
      success: true,
      logs
    });
  } catch (error) {
    console.error('Error fetching notification logs:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve notification logs' });
  }
});

module.exports = router;
