/**
 * ============================================================================
 * FILE: server/tests/e2eTestServer.js
 * ============================================================================
 *
 * Dedicated End-to-End (E2E) Test Server Runner for RapidFix.
 * Boots the authentic Express application and Socket.IO server on test port 5001,
 * enforcing strict database isolation, host allowlisting, and run-scoped cleanup.
 * ============================================================================
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5001';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const fs = require('fs');
const http = require('http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ─────────────────────────────────────────────────────────────────────────────
// 1. MANDATORY DATABASE ISOLATION & HOST ALLOWLIST ENFORCEMENT
// ─────────────────────────────────────────────────────────────────────────────
const testMongoUri = process.env.TEST_MONGODB_URI;

if (!testMongoUri) {
  console.error('\n[FATAL E2E ERROR] TEST_MONGODB_URI is not set. Refusing to boot test server.');
  console.error('You must explicitly supply a dedicated local test database connection string.');
  console.error('Example: $env:TEST_MONGODB_URI="mongodb://127.0.0.1:27017/rapidfix_test_e2e"\n');
  process.exit(1);
}

// Parse URI to validate hostname and database name
let parsedUri;
try {
  // Convert mongodb protocol to parse via standard URL parser
  parsedUri = new URL(testMongoUri.replace(/^mongodb(\+srv)?:\/\//, 'http://'));
} catch (err) {
  console.error('\n[FATAL E2E ERROR] Malformed TEST_MONGODB_URI string:', err.message);
  process.exit(1);
}

const SAFE_HOSTS = ['127.0.0.1', 'localhost', '::1'];
const hostname = parsedUri.hostname;

if (!SAFE_HOSTS.includes(hostname)) {
  console.error(`\n[FATAL E2E SECURITY] Host '${hostname}' is NOT in safe local allowlist (${SAFE_HOSTS.join(', ')}).`);
  console.error('E2E automated testing refuses to connect to remote, cloud, or Atlas databases.\n');
  process.exit(1);
}

const dbNameInUri = parsedUri.pathname.replace(/^\//, '').split('?')[0];
const EXPECTED_TEST_DB = 'rapidfix_test_e2e';

if (dbNameInUri !== EXPECTED_TEST_DB) {
  console.error(`\n[FATAL E2E SECURITY] Database name is '${dbNameInUri}', expected strictly '${EXPECTED_TEST_DB}'.`);
  console.error('Refusing to run tests against development, production, or unapproved database names.\n');
  process.exit(1);
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ADMIN CREDENTIALS VALIDATION
// ─────────────────────────────────────────────────────────────────────────────
const adminEmail = process.env.TEST_ADMIN_EMAIL;
const adminPassword = process.env.TEST_ADMIN_PASSWORD;

if (!adminEmail || !adminPassword) {
  console.error('\n[FATAL E2E SETUP ERROR] TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD must be defined in your environment.');
  console.error('Example:');
  console.error('  $env:TEST_ADMIN_EMAIL="admin_e2e@rapidfix.test"');
  console.error('  $env:TEST_ADMIN_PASSWORD="YourSecureTestPassword@2026!"\n');
  process.exit(1);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. BOOT SERVER & SEED TEST ADMIN
// ─────────────────────────────────────────────────────────────────────────────
let createdAdminId = null;
let runningHttpServer = null;

async function startTestServer() {
  try {
    // Connect to isolated test database
    await mongoose.connect(testMongoUri);

    // Post-connection verification
    const activeDbName = mongoose.connection.name;
    const activeHost = mongoose.connection.host;

    if (activeDbName !== EXPECTED_TEST_DB) {
      console.error(`\n[FATAL POST-CONNECT GUARD] Connected to database '${activeDbName}', expected '${EXPECTED_TEST_DB}'. Aborting.`);
      process.exit(1);
    }

    if (!SAFE_HOSTS.includes(activeHost) && activeHost !== 'localhost' && activeHost !== '127.0.0.1') {
      console.error(`\n[FATAL POST-CONNECT GUARD] Active host '${activeHost}' violates allowlist. Aborting.`);
      process.exit(1);
    }

    console.log(`[E2E Test Server] Connected securely to mongodb://${activeHost}:${mongoose.connection.port}/${activeDbName}`);

    // Import User model
    const User = require('../models/User');

    // Conflict Guard: verify TEST_ADMIN_EMAIL does not already exist
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      console.error(`\n[FATAL CONFLICT GUARD] Test admin email '${adminEmail}' already exists in '${EXPECTED_TEST_DB}'.`);
      console.error('To prevent overwriting existing accounts or state corruption, provide a fresh email or clean the test DB.\n');
      process.exit(1);
    }

    // Safely seed fresh test admin
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const uniqueAdminPhone = `+9199${Math.floor(10000000 + Math.random() * 90000000)}`;

    const adminDoc = await User.create({
      name: 'E2E Test Administrator',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      phone: uniqueAdminPhone,
      isPhoneVerified: true,
    });
    createdAdminId = adminDoc._id;
    console.log(`[E2E Test Server] Seeded fresh test admin: ${adminEmail} (ID: ${createdAdminId})`);

    // Import real Express app and HTTP server factory
    const { server, app } = require('../server');

    // Add E2E Readiness Health endpoint
    app.get('/api/e2e/health', (req, res) => {
      res.json({
        status: 'OK',
        database: mongoose.connection.name,
        host: mongoose.connection.host,
        adminSeeded: Boolean(createdAdminId),
        port: 5001,
      });
    });

    // Start listening on dedicated test port 5001
    const PORT = 5001;
    runningHttpServer = server.listen(PORT, () => {
      console.log(`[E2E Test Server] Ready and listening at http://localhost:${PORT}`);
    });

  } catch (err) {
    console.error('[E2E Test Server] Initialization error:', err);
    process.exit(1);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. CLEAN TEARDOWN & KYC FILE CLEANUP HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const UPLOAD_ROOT = path.resolve(__dirname, '../uploads');

/**
 * Safely removes uploaded KYC files belonging strictly to a tracked mechanic.
 * Validates path strictly via path.relative to prevent traversal attacks.
 */
function cleanTrackedKycFiles(documents = [], trackedMechanicId) {
  if (!trackedMechanicId || !Array.isArray(documents)) return;

  documents.forEach((doc) => {
    if (!doc.fileUrl) return;
    const baseName = path.basename(doc.fileUrl);
    const resolvedPath = path.resolve(UPLOAD_ROOT, baseName);

    // 1. Path must be strictly inside UPLOAD_ROOT
    const rel = path.relative(UPLOAD_ROOT, resolvedPath);
    const isInsideUploads = !rel.startsWith('..') && !path.isAbsolute(rel);

    // 2. Filename must strictly contain the tracked mechanic's ID
    const matchesMechanic = baseName.includes(trackedMechanicId.toString());

    if (isInsideUploads && matchesMechanic && fs.existsSync(resolvedPath)) {
      try {
        if (fs.statSync(resolvedPath).isFile()) {
          fs.unlinkSync(resolvedPath);
          console.log(`[E2E Cleanup] Unlinked test KYC file: ${baseName}`);
        }
      } catch (e) {
        console.warn(`[E2E Cleanup] Warning: could not delete ${baseName}:`, e.message);
      }
    }
  });
}

// Graceful process shutdown
async function gracefulShutdown() {
  console.log('\n[E2E Test Server] Shutting down gracefully...');
  if (runningHttpServer) {
    runningHttpServer.close();
  }

  try {
    if (mongoose.connection && mongoose.connection.name === EXPECTED_TEST_DB) {
      if (createdAdminId) {
        const User = require('../models/User');
        await User.findByIdAndDelete(createdAdminId);
        console.log(`[E2E Test Server] Removed test admin account (${createdAdminId})`);
      }
      await mongoose.connection.close();
      console.log('[E2E Test Server] MongoDB test connection closed cleanly.');
    }
  } catch (err) {
    console.error('[E2E Test Server] Error during shutdown cleanup:', err.message);
  }

  process.exit(0);
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

// Start server
if (require.main === module) {
  startTestServer();
}

module.exports = {
  startTestServer,
  cleanTrackedKycFiles,
  gracefulShutdown,
};
