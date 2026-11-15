// Load environment variables from root .env file FIRST (before anything else)
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const logger = require('./config/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');
// Initialize Firebase Admin SDK on server start
require('./config/firebase-admin');

// ─── Initialize Express App ───────────────────────────────────────────────────
const app = express();
const server = http.createServer(app); // Wrap Express in HTTP server for Socket.IO

// ─── Middleware ───────────────────────────────────────────────────────────────

// Allow requests from React frontend (strictly verified dev/preview/test ports, and configured CLIENT_URL)
const localDevOrigins = [
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:8081',
  'http://127.0.0.1:8081',
];

const envOrigins = [
  process.env.CLIENT_URL,
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()) : []),
].filter(Boolean);

// In production, require explicitly configured origins and fail safely if missing
if (process.env.NODE_ENV === 'production' && envOrigins.length === 0) {
  throw new Error(
    '[FATAL CONFIG ERROR] Production environment requires CLIENT_URL or ALLOWED_ORIGINS to be configured. Refusing to start with open or missing CORS allowlist.'
  );
}

// In production, strictly restrict to configured origins; in development/testing, include verified local ports
const allowedOrigins = Array.from(
  new Set([
    ...envOrigins,
    ...(process.env.NODE_ENV === 'production' ? [] : localDevOrigins),
  ])
);

app.use(cors({
  origin: (origin, callback) => {
    // 1. Allow non-browser requests with no Origin header (curl, mobile native apps, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    // 2. Allow explicitly recognized frontend origins
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // 3. Reject unrecognized origins with HTTP 403 Forbidden
    const corsError = new Error(`CORS policy: Origin ${origin} is not allowed.`);
    corsError.status = 403;
    return callback(corsError);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
}));

// Parse incoming JSON request bodies (so we can read req.body)
app.use(express.json());

// Parse URL-encoded bodies (for form submissions)
app.use(express.urlencoded({ extended: true }));

// Security: Add standard HTTP security headers and Content Security Policy (Report-Only mode)
const isProd = process.env.NODE_ENV === 'production';
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  contentSecurityPolicy: {
    reportOnly: true,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "'unsafe-inline'",
        'https://maps.googleapis.com',
        'https://maps.gstatic.com',
        'https://www.google.com',
        'https://www.gstatic.com',
        'https://recaptcha.net',
      ],
      scriptSrcElem: [
        "'self'",
        "'unsafe-inline'",
        'https://maps.googleapis.com',
        'https://maps.gstatic.com',
        'https://www.google.com',
        'https://www.gstatic.com',
        'https://recaptcha.net',
      ],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      styleSrcElem: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      imgSrc: [
        "'self'",
        'data:',
        'blob:',
        'https://maps.googleapis.com',
        'https://maps.gstatic.com',
        'https://*.googleapis.com',
        'https://*.gstatic.com',
        'https://www.google.com',
        'https://www.gstatic.com',
        ...(isProd ? [] : [
          'http://localhost:5000',
          'http://127.0.0.1:5000',
          'http://localhost:5001',
          'http://127.0.0.1:5001',
          'http://localhost:8080',
          'http://127.0.0.1:8080',
          'http://localhost:8081',
          'http://127.0.0.1:8081',
        ]),
      ],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://fonts.googleapis.com'],
      connectSrc: [
        "'self'",
        'ws:',
        'wss:',
        'https://maps.googleapis.com',
        'https://identitytoolkit.googleapis.com',
        'https://securetoken.googleapis.com',
        'https://fcmregistrations.googleapis.com',
        'https://firebaseinstallations.googleapis.com',
        'https://nominatim.openstreetmap.org',
        'https://www.google.com',
        'https://www.gstatic.com',
        ...(isProd ? [] : [
          'http://localhost:5000',
          'http://127.0.0.1:5000',
          'http://localhost:5001',
          'http://127.0.0.1:5001',
          'ws://localhost:5000',
          'ws://127.0.0.1:5000',
          'ws://localhost:5001',
          'ws://127.0.0.1:5001',
        ]),
      ],
      frameSrc: [
        "'self'",
        'https://*.firebaseapp.com',
        'https://*.web.app',
        'https://www.google.com',
        'https://recaptcha.google.com',
        'https://recaptcha.net',
        'https://www.openstreetmap.org',
      ],
      workerSrc: ["'self'", 'blob:', 'https://www.gstatic.com'],
      mediaSrc: [
        "'self'",
        'blob:',
        'data:',
        ...(isProd ? [] : [
          'http://localhost:5000',
          'http://127.0.0.1:5000',
          'http://localhost:5001',
          'http://127.0.0.1:5001',
        ]),
      ],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"],
      upgradeInsecureRequests: isProd ? [] : null,
    },
  },
}));

// Feature-Policy / Permissions-Policy restriction
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self), payment=()');
  next();
});

// Secure local upload delivery (Day 52 Stage A: Zero-Trust Database Authorization)
const { secureUploadHandler } = require('./middleware/secureUploadMiddleware');
app.use('/uploads', secureUploadHandler);

// Logging: Log requests to terminal and stream structured HTTP logs into Winston
app.use(morgan('dev'));
app.use(morgan('combined', { stream: logger.stream }));

// ─── Socket.IO Setup (Day 30 & 31) ───────────────────────────────────────────
const { setupSocketHandlers } = require('./socket/socketHandlers');

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Mount authenticated real-time handlers, room access controls, and GPS streaming
setupSocketHandlers(io);

// Make io available globally in app and in routes via req.io and req.app.get('io')
app.set('io', io);
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ─── Routes ──────────────────────────────────────────────────────────────────

// Health check (Liveness) — verifies process responsiveness without requiring DB
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'RapidFix API is running',
    timestamp: new Date().toISOString(),
  });
});

// Readiness check — verifies database connectivity (Mongoose state 1 = connected)
app.get('/api/ready', (req, res) => {
  const isConnected = mongoose.connection && mongoose.connection.readyState === 1;
  if (isConnected) {
    return res.status(200).json({
      status: 'READY',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  }
  return res.status(503).json({
    status: 'NOT_READY',
    database: 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Favicon handler to avoid 404 noise in development logs
app.get('/favicon.ico', (req, res) => res.status(204).end());

// ── Auth Routes (Day 6) ──────────────────────────────────────────────────────
// All routes inside authRoutes.js are prefixed with /api/auth
// Example: router.post('/verify-otp') → becomes POST /api/auth/verify-otp
app.use('/api/auth', require('./routes/authRoutes'));

// ── Mechanic Routes (Day 7) ──────────────────────────────────────────────────
// All routes inside mechanicRoutes.js are prefixed with /api/mechanics
// Example: router.post('/register') → becomes POST /api/mechanics/register
app.use('/api/mechanics', require('./routes/mechanicRoutes'));

// ── Service Request Routes (Day 9) ───────────────────────────────────────────
// All routes inside requestRoutes.js are prefixed with /api/requests
// Example: router.post('/') → becomes POST /api/requests
app.use('/api/requests', require('./routes/requestRoutes'));

// ── Admin Routes (Day 11) ────────────────────────────────────────────────────
// All routes inside adminRoutes.js are prefixed with /api/admin
app.use('/api/admin', require('./routes/adminRoutes'));

// ── Emergency SOS Routes (Day 41) ────────────────────────────────────────────
// All routes inside emergencyRoutes.js are prefixed with /api/emergency
// Example: router.get('/contacts') → becomes GET /api/emergency/contacts
app.use('/api/emergency', require('./routes/emergencyRoutes'));

// ─── 404 & Error Handlers (must be last) ────────────────────────────────────
app.use(notFound);       // Catches any undefined route
app.use(errorHandler);   // Handles all errors passed via next(err)

// ─── Start Server ─────────────────────────────────────────────────────────────
const startServer = async () => {
  try {
    await connectDB();
    if (!mongoose.connection || mongoose.connection.readyState !== 1) {
      logger.error('Failed to start server: Database is not connected');
      process.exit(1);
      return;
    }
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      logger.info(`RapidFix server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);

      // Day 37: Initialize Concurrency Reconciliation Sweeper (Boot check + 60s background lease sweep)
      const { startReconciliationSweeper } = require('./services/reconciliationService');
      startReconciliationSweeper();
    });
  } catch (err) {
    logger.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

module.exports = { app, server, io, allowedOrigins, startServer };
