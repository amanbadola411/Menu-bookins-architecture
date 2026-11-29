const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/database');
const { verifyAdmin, verifyCustomer, JWT_SECRET } = require('../middleware/auth');
const { rateLimiter, checkAccountLockout, recordFailedLogin, resetFailedLogin } = require('../middleware/rateLimiter');
const { logAudit } = require('../services/auditService');

// ==========================================
// 1. CUSTOMER AUTHENTICATION
// ==========================================

// Customer Registration
router.post('/customer/register', rateLimiter({ windowMs: 15 * 60 * 1000, max: 60 }), async (req, res) => {
  try {
    const { name, email, password, phone, default_address } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ success: false, error: 'Please enter your full name (at least 2 characters).' });
    }

    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db('users').where({ email: normalizedEmail }).first();
    if (existing) {
      return res.status(400).json({ success: false, error: 'An account with this email address already exists. Please sign in instead.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [userIdResult] = await db('users').insert({
      email: normalizedEmail,
      password_hash,
      role: 'customer',
      name: name.trim(),
      phone: phone ? phone.trim() : null,
      default_address: default_address ? default_address.trim() : null,
      created_at: new Date()
    }).returning('id');

    const userId = typeof userIdResult === 'object' ? userIdResult.id : userIdResult;

    const token = jwt.sign(
      { id: userId, email: normalizedEmail, role: 'customer', name: name.trim() },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    await logAudit({
      userId,
      userEmail: normalizedEmail,
      action: 'CUSTOMER_REGISTERED',
      targetType: 'user',
      targetId: userId,
      details: { ip: req.ip, name: name.trim() }
    });

    return res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      token,
      user: {
        id: userId,
        email: normalizedEmail,
        name: name.trim(),
        role: 'customer',
        phone: phone || null,
        default_address: default_address || null
      }
    });
  } catch (error) {
    console.error('Customer registration error:', error);
    return res.status(500).json({ success: false, error: 'Failed to create customer account' });
  }
});

// Customer Login
router.post('/customer/login', rateLimiter({ windowMs: 15 * 60 * 1000, max: 60 }), async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check account lockout cooldown
    const lockout = checkAccountLockout(normalizedEmail);
    if (lockout.isLocked) {
      res.setHeader('Retry-After', String(lockout.remainingSeconds));
      return res.status(429).json({
        success: false,
        error: lockout.message,
        retryAfterSeconds: lockout.remainingSeconds,
        locked: true
      });
    }

    const user = await db('users').where({ email: normalizedEmail }).first();

    if (!user) {
      const failStatus = recordFailedLogin(normalizedEmail);
      await logAudit({
        userEmail: normalizedEmail,
        action: 'CUSTOMER_LOGIN_FAILED',
        details: { reason: 'User not found', ip: req.ip, attempts: failStatus?.count }
      });

      if (failStatus?.isLocked) {
        res.setHeader('Retry-After', '900');
        return res.status(429).json({
          success: false,
          error: 'Account temporarily locked due to 5 consecutive failed login attempts. Please try again in 15 minutes.',
          retryAfterSeconds: 900,
          locked: true
        });
      }

      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      const failStatus = recordFailedLogin(normalizedEmail);
      await logAudit({
        userId: user.id,
        userEmail: normalizedEmail,
        action: 'CUSTOMER_LOGIN_FAILED',
        details: { reason: 'Incorrect password', ip: req.ip, attempts: failStatus?.count }
      });

      if (failStatus?.isLocked) {
        res.setHeader('Retry-After', '900');
        return res.status(429).json({
          success: false,
          error: 'Account temporarily locked due to 5 consecutive failed login attempts. Please try again in 15 minutes.',
          retryAfterSeconds: 900,
          locked: true
        });
      }

      const attemptsLeft = Math.max(0, 5 - failStatus.count);
      return res.status(401).json({
        success: false,
        error: `Invalid email or password. ${attemptsLeft > 0 ? `${attemptsLeft} attempt${attemptsLeft > 1 ? 's' : ''} remaining before a 15-minute lockout.` : ''}`
      });
    }

    // Reset failed login counter on success
    resetFailedLogin(normalizedEmail);

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'CUSTOMER_LOGIN_SUCCESS',
      targetType: 'user',
      targetId: user.id,
      details: { ip: req.ip }
    });

    return res.json({
      success: true,
      message: 'Welcome back!',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone || null,
        default_address: user.default_address || null
      }
    });
  } catch (error) {
    console.error('Customer login error:', error);
    return res.status(500).json({ success: false, error: 'Failed to sign in' });
  }
});

// Customer Current User Profile
router.get('/customer/me', verifyCustomer, async (req, res) => {
  return res.json({
    success: true,
    user: req.user
  });
});

// ==========================================
// 2. STAFF / ADMIN / KITCHEN AUTHENTICATION
// ==========================================

// Staff Login (Admin or Kitchen)
router.post('/login', rateLimiter({ windowMs: 15 * 60 * 1000, max: 60 }), async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check account lockout
    const lockout = checkAccountLockout(normalizedEmail);
    if (lockout.isLocked) {
      res.setHeader('Retry-After', String(lockout.remainingSeconds));
      return res.status(429).json({
        success: false,
        error: lockout.message,
        retryAfterSeconds: lockout.remainingSeconds,
        locked: true
      });
    }

    const user = await db('users').where({ email: normalizedEmail }).first();
    if (!user) {
      const failStatus = recordFailedLogin(normalizedEmail);
      await logAudit({
        userEmail: normalizedEmail,
        action: 'STAFF_LOGIN_FAILED',
        details: { reason: 'Staff email not found', ip: req.ip, attempts: failStatus?.count }
      });

      if (failStatus?.isLocked) {
        res.setHeader('Retry-After', '900');
        return res.status(429).json({
          success: false,
          error: 'Staff account temporarily locked due to 5 consecutive failed login attempts. Please try again in 15 minutes.',
          retryAfterSeconds: 900,
          locked: true
        });
      }

      return res.status(401).json({
        success: false,
        error: 'Invalid staff credentials'
      });
    }

    // Must be admin or kitchen
    if (user.role !== 'admin' && user.role !== 'kitchen') {
      const failStatus = recordFailedLogin(normalizedEmail);
      await logAudit({
        userId: user.id,
        userEmail: normalizedEmail,
        action: 'STAFF_LOGIN_FORBIDDEN',
        details: { reason: 'Unauthorized role', role: user.role, ip: req.ip, attempts: failStatus?.count }
      });

      if (failStatus?.isLocked) {
        res.setHeader('Retry-After', '900');
        return res.status(429).json({
          success: false,
          error: 'Staff account temporarily locked due to 5 consecutive failed login attempts. Please try again in 15 minutes.',
          retryAfterSeconds: 900,
          locked: true
        });
      }

      return res.status(403).json({
        success: false,
        error: 'Access denied: Staff privileges required'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      const failStatus = recordFailedLogin(normalizedEmail);
      await logAudit({
        userId: user.id,
        userEmail: normalizedEmail,
        action: 'STAFF_LOGIN_FAILED',
        details: { reason: 'Incorrect staff password', ip: req.ip, attempts: failStatus?.count }
      });

      if (failStatus?.isLocked) {
        res.setHeader('Retry-After', '900');
        return res.status(429).json({
          success: false,
          error: 'Staff account temporarily locked due to 5 consecutive failed login attempts. Please try again in 15 minutes.',
          retryAfterSeconds: 900,
          locked: true
        });
      }

      const attemptsLeft = Math.max(0, 5 - failStatus.count);
      return res.status(401).json({
        success: false,
        error: `Invalid staff credentials. ${attemptsLeft > 0 ? `${attemptsLeft} attempt${attemptsLeft > 1 ? 's' : ''} remaining before a 15-minute lockout.` : ''}`
      });
    }

    // Reset failed counter
    resetFailedLogin(normalizedEmail);

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'STAFF_LOGIN_SUCCESS',
      targetType: 'user',
      targetId: user.id,
      details: { role: user.role, ip: req.ip }
    });

    return res.json({
      success: true,
      message: 'Staff login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Staff login error:', error);
    return res.status(500).json({
      success: false,
      error: 'An internal server error occurred during login'
    });
  }
});

// Alias for staff login
router.post('/staff/login', (req, res) => {
  return router.handle(req, res);
});

// Reject public admin registration (Admin accounts are created via CLI or internal seed)
router.post('/register', (req, res) => {
  return res.status(403).json({
    success: false,
    error: 'Public administrator sign-up is disabled. Staff accounts are provisioned internally.'
  });
});

// Get Current Authenticated Staff
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await db('users').where({ id: decoded.id }).first();

    if (!user || (user.role !== 'admin' && user.role !== 'kitchen')) {
      return res.status(403).json({ success: false, error: 'Staff access required' });
    }

    return res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
});

// DELETE /api/auth/customer/account
// Allows authenticated customer to exercise Right to Erasure (DPDP Act / GDPR)
router.delete('/customer/account', verifyCustomer, async (req, res) => {
  try {
    const customerId = req.user.id;
    const customerEmail = req.user.email;

    // Disassociate/anonymize user ID from bookings so financial records remain compliant while removing personal profile
    await db('bookings').where({ user_id: customerId }).update({ user_id: null });

    // Delete user profile
    await db('users').where({ id: customerId }).del();

    await logAudit({
      userId: customerId,
      userEmail: customerEmail,
      action: 'CUSTOMER_ACCOUNT_DELETED',
      targetType: 'user',
      targetId: customerId,
      details: { reason: 'User requested account erasure', ip: req.ip }
    });

    return res.json({
      success: true,
      message: 'Your account and personal profile data have been permanently removed.'
    });
  } catch (err) {
    console.error('Account erasure error:', err);
    return res.status(500).json({ success: false, error: 'Failed to process account deletion' });
  }
});

module.exports = router;
