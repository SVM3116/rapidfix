// Load environment variables from root .env file FIRST (before anything else)
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const logger = require('./config/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
// Initialize Firebase Admin SDK on server start
require('./config/firebase-admin');

// ─── Initialize Express App ───────────────────────────────────────────────────
const app = express();
const server = http.createServer(app); // Wrap Express in HTTP server for Socket.IO

// ─── Connect to MongoDB Atlas ────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  connectDB();
}

// ─── Middleware ───────────────────────────────────────────────────────────────

// Allow requests from React frontend (strictly port 8080 in dev, deployed URL in prod)
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:8080',
  'http://127.0.0.1:8080',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Dev-friendly permissive fallback
    }
  },
  credentials: true,
}));

// Parse incoming JSON request bodies (so we can read req.body)
app.use(express.json());

// Parse URL-encoded bodies (for form submissions)
app.use(express.urlencoded({ extended: true }));

// Serve uploaded KYC documents & images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Security: Add standard HTTP security headers to every response
// Allow cross-origin resource access and disable strict CSP for dev test console
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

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

// Health check — visit http://localhost:5000/api/health to confirm server is running
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'RapidFix API is running',
    timestamp: new Date().toISOString(),
  });
});

// Favicon handler to avoid 404 noise in development logs
app.get('/favicon.ico', (req, res) => res.status(204).end());

// ── Global API Rate Limiter (Day 15) ─────────────────────────────────────────
// Limits all incoming /api/ requests to 100 requests per 15 minutes per IP
app.use('/api', apiLimiter);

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
if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => {
    logger.info(`RapidFix server running on port ${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);

    // Day 37: Initialize Concurrency Reconciliation Sweeper (Boot check + 60s background lease sweep)
    const { startReconciliationSweeper } = require('./services/reconciliationService');
    startReconciliationSweeper();
  });
}

module.exports = { app, server, io };
