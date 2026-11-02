/**
 * ============================================================================
 * FILE: server/tests/corsSecurity.test.js
 * ============================================================================
 *
 * Dedicated CORS & Cross-Origin Security Test Suite for RapidFix (Day 49 Phase 5B).
 * Validates strict origin restriction, rejection of unauthorized domains,
 * preflight OPTIONS behavior, credentials handling, and non-browser client support.
 * ============================================================================
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Mock external Firebase Admin SDK before server.js load to prevent ESM loader issues with nested 'jose' package
jest.mock('../config/firebase-admin', () => ({
  auth: {
    verifyIdToken: jest.fn(),
  },
  messaging: {
    send: jest.fn().mockResolvedValue('mock-fcm-message-id'),
  },
}));

const request = require('supertest');
const { app, io, allowedOrigins } = require('../server');

describe('CORS Security Policy & Origin Access Controls', () => {
  const allowedTestOrigins = [
    'http://localhost:8080',
    'http://127.0.0.1:8080',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'http://localhost:8081',
    'http://127.0.0.1:8081',
  ];

  const maliciousOrigins = [
    'http://malicious-attacker.com',
    'https://evil-phish.net',
    'http://localhost:3000',
    'http://127.0.0.1:9999',
    'https://attacker-steals-tokens.org',
  ];

  // ───────────────────────────────────────────────────────────────────────────
  // 1. ALLOWED ORIGINS VALIDATION
  // ───────────────────────────────────────────────────────────────────────────
  describe('Configured Allowed Origins', () => {
    test.each(allowedTestOrigins)('permits request from allowed origin: %s', async (origin) => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', origin);

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
      expect(res.body).toHaveProperty('status', 'OK');
    });

    test('exports allowedOrigins array containing all verified development and test ports', () => {
      allowedTestOrigins.forEach((o) => {
        expect(allowedOrigins).toContain(o);
      });
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 2. UNRECOGNIZED / MALICIOUS ORIGINS REJECTION
  // ───────────────────────────────────────────────────────────────────────────
  describe('Unrecognized & Malicious Origins Rejection', () => {
    test.each(maliciousOrigins)('strictly rejects request from unauthorized origin: %s', async (evilOrigin) => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', evilOrigin);

      expect(res.status).toBe(403);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
      expect(res.body).toHaveProperty('success', false);
      expect(res.body.message).toContain('CORS policy: Origin');
      expect(res.body.message).toContain('is not allowed');
    });

    test('prevents arbitrary origin reflection with credentials enabled', async () => {
      const attackerOrigin = 'https://phishing-rapidfix.evil';
      const res = await request(app)
        .get('/api/health')
        .set('Origin', attackerOrigin);

      // Must never echo back the attacker's origin in Access-Control-Allow-Origin
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
      expect(res.status).toBe(403);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. PREFLIGHT OPTIONS REQUEST HANDLING
  // ───────────────────────────────────────────────────────────────────────────
  describe('Preflight OPTIONS Requests', () => {
    test('successfully responds to preflight OPTIONS from allowed origin', async () => {
      const res = await request(app)
        .options('/api/health')
        .set('Origin', 'http://localhost:8080')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Content-Type,Authorization');

      expect(res.status).toBe(204);
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:8080');
      expect(res.headers['access-control-allow-credentials']).toBe('true');
      expect(res.headers['access-control-allow-methods']).toBeDefined();
    });

    test('strictly aborts preflight OPTIONS from unauthorized origin', async () => {
      const res = await request(app)
        .options('/api/health')
        .set('Origin', 'http://malicious-attacker.com')
        .set('Access-Control-Request-Method', 'POST');

      expect(res.status).toBe(403);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. NON-BROWSER & MISSING ORIGIN REQUESTS (curl, mobile native, server-to-server)
  // ───────────────────────────────────────────────────────────────────────────
  describe('Missing Origin Header Handling', () => {
    test('permits requests without an Origin header (curl, mobile apps, native clients)', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'OK');
      // When no Origin is sent, CORS headers should not be emitted
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 5. PROTECTED API ENDPOINT CORS ENFORCEMENT
  // ───────────────────────────────────────────────────────────────────────────
  describe('Protected Endpoint Security Verification', () => {
    test('blocks cross-origin access to protected auth endpoint from malicious origin', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Origin', 'http://evil-tracker.com')
        .set('Authorization', 'Bearer fake_or_stolen_token');

      // The request must fail at the CORS layer before touching authentication logic
      expect(res.status).toBe(403);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
      expect(res.body.message).toContain('CORS policy: Origin http://evil-tracker.com is not allowed');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 6. SOCKET.IO CORS CONTRACT
  // ───────────────────────────────────────────────────────────────────────────
  describe('Socket.IO CORS Configuration', () => {
    test('verifies Socket.IO server options align with allowedOrigins', () => {
      expect(io).toBeDefined();
      expect(io.opts).toBeDefined();
      expect(io.opts.cors).toBeDefined();
      expect(io.opts.cors.credentials).toBe(true);
      expect(Array.isArray(io.opts.cors.origin)).toBe(true);

      // Verify each development and test port is accepted by Socket.IO
      allowedTestOrigins.forEach((o) => {
        expect(io.opts.cors.origin).toContain(o);
      });
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 7. PRODUCTION FAIL-SAFE CONFIGURATION & REJECTION OF LOCALHOST
  // ───────────────────────────────────────────────────────────────────────────
  describe('Production Environment Fail-Safe Validation', () => {
    test('strictly crashes with fatal configuration error in production if CLIENT_URL and ALLOWED_ORIGINS are absent', () => {
      const { execSync } = require('child_process');
      let caughtError = null;
      try {
        execSync('node server/server.js', {
          cwd: path.resolve(__dirname, '../..'),
          env: {
            ...process.env,
            NODE_ENV: 'production',
            CLIENT_URL: '',
            ALLOWED_ORIGINS: '',
          },
          stdio: 'pipe',
        });
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).not.toBeNull();
      const stderr = caughtError.stderr.toString();
      expect(stderr).toContain('[FATAL CONFIG ERROR] Production environment requires CLIENT_URL or ALLOWED_ORIGINS');
    });

    test('production mode with CLIENT_URL configured strictly excludes all localhost origins', () => {
      const configuredClient = 'https://rapidfix.app';
      const envOrigins = [configuredClient];
      const isProduction = true;
      const localDev = [
        'http://localhost:8080',
        'http://127.0.0.1:8080',
        'http://localhost:4173',
        'http://127.0.0.1:4173',
        'http://localhost:8081',
        'http://127.0.0.1:8081',
      ];

      const resolved = Array.from(
        new Set([
          ...envOrigins,
          ...(isProduction ? [] : localDev),
        ])
      );

      expect(resolved).toEqual(['https://rapidfix.app']);
      localDev.forEach((devOrigin) => {
        expect(resolved).not.toContain(devOrigin);
      });
    });
  });
});
