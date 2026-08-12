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

// ─── Initialize Express App ───────────────────────────────────────────────────
const app = express();
const server = http.createServer(app); // Wrap Express in HTTP server for Socket.IO

// ─── Connect to MongoDB Atlas ────────────────────────────────────────────────
connectDB();

// ─── Middleware ───────────────────────────────────────────────────────────────

// Allow requests from React frontend (port 5173 in dev, deployed URL in prod)
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

// Parse incoming JSON request bodies (so we can read req.body)
app.use(express.json());

// Parse URL-encoded bodies (for form submissions)
app.use(express.urlencoded({ extended: true }));

// Security: Add standard HTTP security headers to every response
app.use(helmet());

// Logging: Log every request to the terminal (method, path, status, time)
app.use(morgan('dev'));

// ─── Socket.IO Setup ─────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Make io available in routes via req.io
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

// TODO: Register route files here as we build them
// app.use('/api/auth', require('./routes/authRoutes'));
// app.use('/api/mechanics', require('./routes/mechanicRoutes'));
// app.use('/api/requests', require('./routes/requestRoutes'));
// app.use('/api/admin', require('./routes/adminRoutes'));

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`RapidFix server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
