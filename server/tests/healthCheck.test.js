/**
 * ============================================================================
 * FILE: server/tests/healthCheck.test.js
 * ============================================================================
 *
 * Dedicated Health & Readiness Probe Test Suite for RapidFix.
 * Tests:
 * 1. Process Liveness Check (GET /api/health)
 *    - Always returns HTTP 200 OK regardless of database state
 *    - Process responsiveness verification
 *    - Zero credential / URI exposure
 * 2. Database-Aware Readiness Check (GET /api/ready)
 *    - HTTP 200 OK when mongoose.connection.readyState === 1 (connected)
 *    - HTTP 503 Service Unavailable when readyState === 0 (disconnected)
 *    - HTTP 503 Service Unavailable when readyState === 2 (connecting)
 *    - HTTP 503 Service Unavailable when readyState === 3 (disconnecting)
 *    - Safe fallback if connection object is undefined/null
 *    - Strict payload schema and zero metadata leakage
 * 3. Startup Sequencing (startServer)
 *    - Awaits connectDB() before invoking server.listen()
 *    - Prevents server.listen() if database connection fails
 * ============================================================================
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const request = require('supertest');
const mongoose = require('mongoose');

// Mock external Firebase Admin SDK before loading server.js
jest.mock('../config/firebase-admin', () => ({
  auth: {
    verifyIdToken: jest.fn(),
  },
  messaging: {
    send: jest.fn().mockResolvedValue('mock-fcm-message-id'),
  },
}));

// Mock reconciliation service sweeper to prevent background loops during tests
jest.mock('../services/reconciliationService', () => ({
  startReconciliationSweeper: jest.fn(),
}));

const { app, server, startServer } = require('../server');

describe('RapidFix Day 53 Stage C1.2: Health & Readiness Probes Test Suite', () => {
  const originalReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');

  // Helper to set mongoose.connection.readyState safely
  const mockReadyState = (stateValue) => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: stateValue,
      configurable: true,
      writable: true,
    });
  };

  // Helper to restore readyState
  const restoreReadyState = () => {
    if (originalReadyStateDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDesc);
    } else {
      delete mongoose.connection.readyState;
    }
  };

  afterEach(() => {
    restoreReadyState();
    jest.clearAllMocks();
  });

  // ==========================================================================
  // 1. LIVENESS CHECK (GET /api/health)
  // ==========================================================================
  describe('Group 1: Process Liveness Check (GET /api/health)', () => {
    test('1.1: Returns HTTP 200 OK with correct payload format when DB is connected', async () => {
      mockReadyState(1);

      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'OK');
      expect(res.body).toHaveProperty('message', 'RapidFix API is running');
      expect(res.body).toHaveProperty('timestamp');
      expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
    });

    test('1.2: Returns HTTP 200 OK even when database is completely disconnected (readyState = 0)', async () => {
      mockReadyState(0); // disconnected

      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'OK');
      expect(res.body).toHaveProperty('message', 'RapidFix API is running');
      expect(res.body).toHaveProperty('timestamp');
    });

    test('1.3: Returns HTTP 200 OK when database is in connecting state (readyState = 2)', async () => {
      mockReadyState(2); // connecting

      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'OK');
      expect(res.body).toHaveProperty('message', 'RapidFix API is running');
    });

    test('1.4: Returns HTTP 200 OK when database is in disconnecting state (readyState = 3)', async () => {
      mockReadyState(3); // disconnecting

      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'OK');
    });

    test('1.5: Zero credential, URI, or host leakage in liveness response', async () => {
      const res = await request(app).get('/api/health');

      const bodyStr = JSON.stringify(res.body);
      expect(bodyStr).not.toMatch(/mongodb/i);
      expect(bodyStr).not.toMatch(/srv/i);
      expect(bodyStr).not.toMatch(/password/i);
      expect(bodyStr).not.toMatch(/rapidfix-efafd/i);
      expect(Object.keys(res.body).sort()).toEqual(['message', 'status', 'timestamp'].sort());
    });
  });

  // ==========================================================================
  // 2. READINESS CHECK (GET /api/ready)
  // ==========================================================================
  describe('Group 2: Database-Aware Readiness Check (GET /api/ready)', () => {
    test('2.1: State 1 (Connected) -> Returns HTTP 200 OK with READY status', async () => {
      mockReadyState(1); // connected

      const res = await request(app).get('/api/ready');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: 'READY',
        database: 'connected',
        timestamp: expect.any(String),
      });
      expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
    });

    test('2.2: State 0 (Disconnected) -> Returns HTTP 503 Service Unavailable with NOT_READY status', async () => {
      mockReadyState(0); // disconnected

      const res = await request(app).get('/api/ready');

      expect(res.status).toBe(503);
      expect(res.body).toEqual({
        status: 'NOT_READY',
        database: 'disconnected',
        timestamp: expect.any(String),
      });
      expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
    });

    test('2.3: State 2 (Connecting) -> Returns HTTP 503 Service Unavailable during in-flight connection', async () => {
      mockReadyState(2); // connecting

      const res = await request(app).get('/api/ready');

      expect(res.status).toBe(503);
      expect(res.body).toEqual({
        status: 'NOT_READY',
        database: 'disconnected',
        timestamp: expect.any(String),
      });
    });

    test('2.4: State 3 (Disconnecting) -> Returns HTTP 503 Service Unavailable during disconnection', async () => {
      mockReadyState(3); // disconnecting

      const res = await request(app).get('/api/ready');

      expect(res.status).toBe(503);
      expect(res.body).toEqual({
        status: 'NOT_READY',
        database: 'disconnected',
        timestamp: expect.any(String),
      });
    });

    test('2.5: Responds safely with HTTP 503 if readyState is an arbitrary unmapped value', async () => {
      mockReadyState(99); // unexpected value

      const res = await request(app).get('/api/ready');

      expect(res.status).toBe(503);
      expect(res.body).toHaveProperty('status', 'NOT_READY');
      expect(res.body).toHaveProperty('database', 'disconnected');
    });

    test('2.6: Zero credential, URI, cluster, or error details leakage in readiness response (200 & 503)', async () => {
      // Test 200 state
      mockReadyState(1);
      const res200 = await request(app).get('/api/ready');
      const str200 = JSON.stringify(res200.body);
      expect(str200).not.toMatch(/mongodb/i);
      expect(str200).not.toMatch(/atlas/i);
      expect(str200).not.toMatch(/password/i);
      expect(Object.keys(res200.body).sort()).toEqual(['database', 'status', 'timestamp'].sort());

      // Test 503 state
      mockReadyState(0);
      const res503 = await request(app).get('/api/ready');
      const str503 = JSON.stringify(res503.body);
      expect(str503).not.toMatch(/mongodb/i);
      expect(str503).not.toMatch(/atlas/i);
      expect(str503).not.toMatch(/password/i);
      expect(str503).not.toMatch(/connection refused/i);
      expect(Object.keys(res503.body).sort()).toEqual(['database', 'status', 'timestamp'].sort());
    });
  });

  // ==========================================================================
  // 3. STARTUP SEQUENCING (startServer)
  // ==========================================================================
  describe('Group 3: Startup Sequencing Verification (startServer)', () => {
    let listenSpy;
    let exitSpy;

    beforeEach(() => {
      listenSpy = jest.spyOn(server, 'listen').mockImplementation((port, cb) => {
        if (typeof cb === 'function') cb();
        return server;
      });
      exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {});
    });

    afterEach(() => {
      listenSpy.mockRestore();
      exitSpy.mockRestore();
    });

    test('3.1: startServer is exported as a function', () => {
      expect(typeof startServer).toBe('function');
    });

    test('3.2: Successful DB connection allows server.listen to be called with PORT', async () => {
      mockReadyState(1);
      const connectDBSpy = jest.spyOn(mongoose, 'connect').mockResolvedValue({
        connection: { host: 'mock-atlas-host' },
      });

      await startServer();

      expect(connectDBSpy).toHaveBeenCalled();
      expect(listenSpy).toHaveBeenCalled();
      const listenedPort = listenSpy.mock.calls[0][0];
      expect(Number(listenedPort)).toBe(Number(process.env.PORT || 5000));
      expect(exitSpy).not.toHaveBeenCalled();

      connectDBSpy.mockRestore();
    });

    test('3.3: Failed DB connection terminates process and does NOT call server.listen', async () => {
      mockReadyState(0);
      const connectDBSpy = jest.spyOn(mongoose, 'connect').mockRejectedValue(
        new Error('Mock Atlas connection timeout')
      );

      await startServer();

      expect(connectDBSpy).toHaveBeenCalled();
      expect(listenSpy).not.toHaveBeenCalled();
      expect(exitSpy).toHaveBeenCalledWith(1);

      connectDBSpy.mockRestore();
    });
  });
});
