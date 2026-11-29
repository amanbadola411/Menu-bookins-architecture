const jwt = require('jsonwebtoken');
const { db } = require('../config/database');

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL SECURITY ERROR: JWT_SECRET environment variable must be set in production!');
  }
  JWT_SECRET = 'bistro-bella-secret-admin-jwt-key-987456321';
  console.warn('⚠️ WARNING: Using fallback JWT_SECRET in development. Set JWT_SECRET in .env for production.');
}

// Middleware for Admin-only routes (Dish creation/deletion, audit logs)
async function verifyAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication token is missing or invalid'
      });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Token has expired or is invalid'
      });
    }

    if (!decoded || decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Admin access required'
      });
    }

    const user = await db('users').where({ id: decoded.id, role: 'admin' }).first();
    if (!user) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Admin account not found or role revoked'
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during authentication'
    });
  }
}

// Middleware for Staff (Kitchen staff OR Admin) for managing live orders
async function verifyStaff(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Staff credentials required'
      });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Token has expired or is invalid'
      });
    }

    if (!decoded || (decoded.role !== 'admin' && decoded.role !== 'kitchen')) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Staff access required'
      });
    }

    const user = await db('users').where({ id: decoded.id }).first();
    if (!user || (user.role !== 'admin' && user.role !== 'kitchen')) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Staff account not found or role revoked'
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    };

    next();
  } catch (error) {
    console.error('Staff auth error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during authentication'
    });
  }
}

// Middleware for Customer accounts
async function verifyCustomer(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Please sign in to your customer account'
      });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Session has expired. Please sign in again.'
      });
    }

    const user = await db('users').where({ id: decoded.id }).first();
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User account not found'
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      default_address: user.default_address
    };

    next();
  } catch (error) {
    console.error('Customer auth error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during authentication'
    });
  }
}

// Optional helper to check if a user is logged in (customer or staff or admin)
async function optionalUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      if (decoded && decoded.id) {
        const user = await db('users').where({ id: decoded.id }).first();
        if (user) {
          req.user = {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            phone: user.phone,
            default_address: user.default_address
          };
        }
      }
    }
  } catch {
    // Ignore invalid tokens for optional endpoints
  }
  next();
}

const optionalAdmin = optionalUser;

module.exports = {
  verifyAdmin,
  verifyStaff,
  verifyCustomer,
  optionalUser,
  optionalAdmin,
  JWT_SECRET
};
