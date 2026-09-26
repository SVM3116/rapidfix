/**
 * ============================================================
 * FILE: server/config/logger.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * Centralized, production-grade Winston logging service for RapidFix.
 *
 * WHY WINSTON OVER CONSOLE.LOG?
 * 1. Structured Logging: Outputs ISO timestamps, log severity levels, and
 *    contextual metadata (e.g. requestId, userId) in clean JSON format.
 * 2. Multi-Transport Routing:
 *    - Console: Colorized, human-readable output in terminal during development.
 *    - error.log: Persistent log of severity level 'error' only (audit trail).
 *    - combined.log: Complete trace of all application events ('info', 'http', etc.).
 * 3. Morgan Stream Integration: Captures Express HTTP request logs directly
 *    into the Winston HTTP log stream for unified monitoring.
 * ============================================================
 */

const path = require('path');
const fs = require('fs');
const winston = require('winston');

// Ensure server/logs directory exists
const logsDir = path.resolve(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom log format for file logging (JSON with timestamp & stack trace)
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Custom format for terminal output (colorized, concise)
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ level, message, timestamp, stack }) => {
    if (stack) {
      return `[${timestamp}] ${level}: ${message}\n${stack}`;
    }
    return `[${timestamp}] ${level}: ${message}`;
  })
);

// Create Winston logger instance
const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: fileFormat,
  defaultMeta: { service: 'rapidfix-api' },
  transports: [
    // Output colorized logs to console
    new winston.transports.Console({
      format: consoleFormat,
    }),
    // Error file transport: only error level
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 10 * 1024 * 1024, // 10MB per file
      maxFiles: 5,
    }),
    // Combined file transport: all logs
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 10 * 1024 * 1024, // 10MB per file
      maxFiles: 5,
    }),
  ],
  exitOnError: false,
});

// Stream object for Morgan integration: pipe HTTP request logs into logger.http
logger.stream = {
  write: (message) => {
    logger.http(message.trim());
  },
};

module.exports = logger;
