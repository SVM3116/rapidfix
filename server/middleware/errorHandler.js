// ─── Global Error Handler Middleware ──────────────────────────────────────────
// Must have 4 parameters (err, req, res, next) — Express identifies this as an error handler
// Usage: app.use(errorHandler) — must be registered LAST in server.js

const errorHandler = (err, req, res, next) => {
  // Log the full error stack in development for debugging
  if (process.env.NODE_ENV === 'development') {
    console.error('ERROR:', err.stack);
  } else {
    console.error('ERROR:', err.message);
  }

  // Use the error's status code if set, otherwise default to 500 (Internal Server Error)
  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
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
