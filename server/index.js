const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { initDatabase } = require('./db/migrations');
const { seed } = require('./db/seed');

const authRoutes = require('./routes/auth');
const dishesRoutes = require('./routes/dishes');
const bookingsRoutes = require('./routes/bookings');
const adminRoutes = require('./routes/admin');
const { handleSSEConnection } = require('./services/realtimeService');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Production HTTPS Redirection
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.headers['x-forwarded-proto'] && req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
    next();
  });
}

// 2. Strict Security Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  // Content-Security-Policy
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com; font-src 'self'; connect-src 'self'; frame-ancestors 'none';"
  );
  next();
});

// 3. Security & Parsing Middleware
app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, server-to-server)
    if (!origin) return callback(null, true);
    // in development, allow any localhost & local IP
    if (process.env.NODE_ENV !== 'production' || origin.includes('localhost') || origin.includes('127.0.0.1')) {
      return callback(null, true);
    }
    if (process.env.CLIENT_URL && origin === process.env.CLIENT_URL) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Payload size limit to prevent memory exhaustion DoS
app.use(express.json({ limit: '25kb' }));
app.use(express.urlencoded({ extended: true, limit: '25kb' }));

// 4. Global API Baseline Rate Limiter
const { rateLimiter } = require('./middleware/rateLimiter');
app.use('/api', rateLimiter({ windowMs: 60 * 1000, max: 120, message: 'Too many requests to restaurant API. Please slow down.' }));

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'test' && !req.originalUrl.startsWith('/api/events')) {
      console.log(`${req.method} ${req.originalUrl} [${res.statusCode}] - ${duration}ms`);
    }
  });
  next();
});

// Real-Time Server-Sent Events (SSE) Stream
app.get('/api/events', handleSSEConnection);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dishes', dishesRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/orders', bookingsRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Restaurant Menu & Booking API'
  });
});

// Network & QR System Host Info (for mobile QR code resolution)
app.get('/api/network-info', (req, res) => {
  const os = require('os');
  let detectedIp = 'localhost';
  const interfaces = os.networkInterfaces();
  for (const ifaceName of Object.keys(interfaces)) {
    for (const net of interfaces[ifaceName]) {
      if (net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254')) {
        detectedIp = net.address;
        break;
      }
    }
    if (detectedIp !== 'localhost') break;
  }

  const hostHeader = req.get('host') || `localhost:${PORT}`;
  const isLocalhost = hostHeader.includes('localhost') || hostHeader.includes('127.0.0.1');
  const protocol = req.protocol || 'http';
  const port = process.env.PORT || 5000;
  const mobileBaseUrl = isLocalhost ? `${protocol}://${detectedIp}:${port}` : `${protocol}://${hostHeader}`;

  res.json({
    success: true,
    localIp: detectedIp,
    port: Number(port),
    mobileBaseUrl,
    currentHost: `${protocol}://${hostHeader}`
  });
});

// Serve frontend build if it exists with optimized HTTP caching
const clientDistPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath, {
    maxAge: '1y',
    immutable: true,
    setHeaders: (res, filePath) => {
      // Never cache the index.html file so user releases apply immediately
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    }
  }));

  app.use((req, res, next) => {
    if (!req.path.startsWith('/api')) {
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    }
    next();
  });
}

// Global 404 handler for API routes
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: 'API endpoint not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error occurred'
  });
});

async function startServer() {
  try {
    console.log('Initializing database schema and initial data...');
    await initDatabase();
    await seed();

    app.listen(PORT, () => {
      console.log(`=================================================`);
      console.log(`🚀 Restaurant API Server running on port ${PORT}`);
      console.log(`   Customer API:  http://localhost:${PORT}/api/dishes`);
      console.log(`   Admin Login:   http://localhost:${PORT}/api/auth/login`);
      console.log(`   Admin Email:   ${process.env.ADMIN_EMAIL || 'admin@restaurant.com'}`);
      console.log(`=================================================`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
