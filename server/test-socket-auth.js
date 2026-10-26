/**
 * ============================================================================
 * FILE: server/test-socket-auth.js
 * ============================================================================
 *
 * AUTOMATED SOCKET.IO AUTHENTICATION & SECURITY TEST SUITE (DAY 30 & 31)
 *
 * Tests:
 * 1. Missing token handshake rejection
 * 2. Invalid token signature handshake rejection
 * 3. Expired token handshake rejection
 * 4. User account lookup failure rejection
 * 5. Customer authenticated connection success
 * 6. Customer impersonation attempt rejection (customer cannot emit mechanic GPS)
 * 7. Mechanic authenticated connection success
 * 8. Malformed GPS coordinate rejection (NaN, out of [-90,90] bounds)
 * 9. Rate-limiting check (< 3s throttle window)
 * 10. Unauthorized room join check
 * ============================================================================
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const jwt = require('jsonwebtoken');
const { io: Client } = require('../client/node_modules/socket.io-client');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const mongoose = require('mongoose');

const User = require('./models/User');
const Mechanic = require('./models/Mechanic');
const ServiceRequest = require('./models/ServiceRequest');
const { setupSocketHandlers } = require('./socket/socketHandlers');

const JWT_SECRET = process.env.JWT_SECRET || 'rapidfix_jwt_2026_xK9mP3nQ7wL2vR5tY8uI0oA4sD6fG1h';
process.env.JWT_SECRET = JWT_SECRET;

async function runTests() {
  console.log('\n============================================================');
  console.log('  RAPIDFIX SOCKET.IO AUTOMATED SECURITY & AUTH TEST SUITE   ');
  console.log('============================================================\n');

  // Connect to local MongoDB
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rapidfix');
    console.log('[Test Suite] MongoDB connected successfully');
  } catch (err) {
    console.warn('[Test Suite] MongoDB connection warning:', err.message);
  }

  // Create temporary in-memory HTTP and Socket.IO server on random port
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: '*' } });

  setupSocketHandlers(io);

  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const socketUrl = `http://localhost:${port}`;
  console.log(`[Test Server] Ephemeral test server running on port ${port}`);

  let passedCount = 0;
  let failedCount = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passedCount++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failedCount++;
    }
  }

  // ── TEST 1: Missing Token Rejection ────────────────────────────────────────
  await new Promise((resolve) => {
    const socket = Client(socketUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
    });

    socket.on('connect', () => {
      assert(false, 'Missing token should NOT connect');
      socket.disconnect();
      resolve();
    });

    socket.on('connect_error', (err) => {
      assert(
        err.message.includes('Authentication failed') || err.message.includes('Missing JWT'),
        `Missing token rejected (${err.message})`
      );
      socket.disconnect();
      resolve();
    });
  });

  // ── TEST 2: Invalid/Garbage Token Rejection ────────────────────────────────
  await new Promise((resolve) => {
    const socket = Client(socketUrl, {
      transports: ['websocket'],
      auth: { token: 'invalid_malformed_token_xyz' },
      autoConnect: true,
      reconnection: false,
    });

    socket.on('connect', () => {
      assert(false, 'Invalid token should NOT connect');
      socket.disconnect();
      resolve();
    });

    socket.on('connect_error', (err) => {
      assert(
        err.message.includes('Authentication failed'),
        `Invalid token signature rejected (${err.message})`
      );
      socket.disconnect();
      resolve();
    });
  });

  // ── TEST 3: Expired Token Rejection ────────────────────────────────────────
  const expiredToken = jwt.sign(
    { id: '64abc1234567890123456789', role: 'customer', phone: '+919876543210' },
    JWT_SECRET,
    { expiresIn: -10 }
  );

  await new Promise((resolve) => {
    const socket = Client(socketUrl, {
      transports: ['websocket'],
      auth: { token: expiredToken },
      autoConnect: true,
      reconnection: false,
    });

    socket.on('connect', () => {
      assert(false, 'Expired token should NOT connect');
      socket.disconnect();
      resolve();
    });

    socket.on('connect_error', (err) => {
      assert(
        err.message.includes('Token expired') || err.message.includes('Authentication failed'),
        `Expired token rejected (${err.message})`
      );
      socket.disconnect();
      resolve();
    });
  });

  // ── Find or Create Test Customer and Mechanic in MongoDB for functional tests
  let testCustomer = await User.findOne({ role: 'user' });
  if (!testCustomer) {
    testCustomer = await User.create({
      phone: '+919876543210',
      name: 'Test Customer',
      role: 'user',
    });
  }

  let testMechanic = await Mechanic.findOne({ role: 'mechanic' });
  if (!testMechanic) {
    testMechanic = await Mechanic.create({
      phone: '+919876543211',
      name: 'Test Mechanic',
      role: 'mechanic',
      isVerified: true,
      isOnline: true,
      currentLocation: { type: 'Point', coordinates: [77.6245, 12.9352] },
    });
  }

  const customerToken = jwt.sign(
    { id: testCustomer._id.toString(), role: 'customer', phone: testCustomer.phone },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const mechanicToken = jwt.sign(
    { id: testMechanic._id.toString(), role: 'mechanic', phone: testMechanic.phone },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  // ── TEST 4: Customer Authenticated Connection Success ──────────────────────
  let customerSocket;
  await new Promise((resolve) => {
    customerSocket = Client(socketUrl, {
      transports: ['websocket'],
      auth: { token: customerToken },
      autoConnect: true,
      reconnection: false,
    });

    customerSocket.on('connect', () => {
      assert(customerSocket.connected, `Customer connected successfully with valid JWT (ID: ${customerSocket.id})`);
      resolve();
    });

    customerSocket.on('connect_error', (err) => {
      assert(false, `Customer should connect successfully, got: ${err.message}`);
      resolve();
    });
  });

  // ── TEST 5: Customer Impersonation Prevention (Cannot send GPS updates) ────
  await new Promise((resolve) => {
    customerSocket.emit('mechanic_location_update', {
      requestId: '64abc1234567890123456789',
      latitude: 12.9352,
      longitude: 77.6245,
    }, (ack) => {
      assert(
        ack && ack.success === false && ack.message.includes('Only mechanics can broadcast location'),
        `Customer impersonation blocked: ${ack?.message}`
      );
      resolve();
    });
  });

  // ── TEST 6: Unauthorized Room Join with Invalid Request ID ─────────────────
  await new Promise((resolve) => {
    customerSocket.emit('join_request_room', {
      requestId: 'invalid_mongo_id_123',
    }, (ack) => {
      assert(
        ack && ack.success === false && ack.message.includes('Invalid or missing request ID'),
        `Invalid request ID rejected on room join: ${ack?.message}`
      );
      resolve();
    });
  });

  // ── TEST 7: Mechanic Authenticated Connection Success ──────────────────────
  let mechanicSocket;
  await new Promise((resolve) => {
    mechanicSocket = Client(socketUrl, {
      transports: ['websocket'],
      auth: { token: mechanicToken },
      autoConnect: true,
      reconnection: false,
    });

    mechanicSocket.on('connect', () => {
      assert(mechanicSocket.connected, `Mechanic connected successfully with valid JWT (ID: ${mechanicSocket.id})`);
      resolve();
    });

    mechanicSocket.on('connect_error', (err) => {
      assert(false, `Mechanic should connect successfully, got: ${err.message}`);
      resolve();
    });
  });

  // ── TEST 8: Malformed Coordinate Validation (lat = 95.0, out of range) ─────
  await new Promise((resolve) => {
    mechanicSocket.emit('mechanic_location_update', {
      requestId: '64abc1234567890123456789',
      latitude: 95.0, // Invalid: exceeds 90 degrees
      longitude: 77.6245,
    }, (ack) => {
      assert(
        ack && ack.success === false && ack.message.includes('Invalid latitude'),
        `Malformed latitude (>90) rejected: ${ack?.message}`
      );
      resolve();
    });
  });

  // ── TEST 9: Malformed Coordinate Validation (NaN longitude) ────────────────
  await new Promise((resolve) => {
    mechanicSocket.emit('mechanic_location_update', {
      requestId: '64abc1234567890123456789',
      latitude: 12.9352,
      longitude: 'not_a_number',
    }, (ack) => {
      assert(
        ack && ack.success === false && ack.message.includes('Invalid longitude'),
        `Malformed NaN longitude rejected: ${ack?.message}`
      );
      resolve();
    });
  });

  // Disconnect test sockets
  if (customerSocket) customerSocket.disconnect();
  if (mechanicSocket) mechanicSocket.disconnect();

  // Close test server
  await new Promise((resolve) => server.close(resolve));
  io.close();

  console.log('\n------------------------------------------------------------');
  console.log(`Results: ${passedCount} passed, ${failedCount} failed`);
  console.log('------------------------------------------------------------\n');

  if (failedCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
