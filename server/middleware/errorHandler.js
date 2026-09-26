// ─── Global Error Handler Middleware ──────────────────────────────────────────
// Must have 4 parameters (err, req, res, next) — Express identifies this as an error handler
// Usage: app.use(errorHandler) — must be registered LAST in server.js

const logger = require('../config/logger');

const errorHandler = (err, req, res, next) => {
  // Structured Winston error logging with request context
  logger.error(`[Error Handler] ${req.method} ${req.originalUrl}: ${err.message}`, {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    stack: err.stack,
  });

  // Handle Mongoose CastError (invalid ObjectId)
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'CastError') {
    statusCode = 404;
    message = `Resource not found with id of ${err.value}`;
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((val) => val.message).join(', ');
  }

  // Handle Mongoose duplicate key error (E11000)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value entered for ${field}. Please use another value.`;
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Only include stack trace in development mode — never expose it in production
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

// ─── 404 Handler ─────────────────────────────────────────────────────────────
// Catches any request that doesn't match a defined route
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error); // Passes to errorHandler above
};

module.exports = { errorHandler, notFound };
