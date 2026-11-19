/**
 * ============================================================================
 * FILE: server/tests/phoneAuthSecurity.test.js
 * ============================================================================
 *
 * Dedicated Test Suite: Phone Authentication Security & Bypass Elimination
 *
 * Verifies:
 * 1. Production strictly rejects all simulated token prefixes with HTTP 403.
 * 2. Simulated tokens are forbidden from producing production user or mechanic sessions.
 * 3. Valid Firebase ID tokens proceed through normal cryptographic verification.
 * 4. Invalid or expired real Firebase tokens are rejected with HTTP 401.
 * 5. Simulation is permitted only when NODE_ENV !== 'production' (development/test).
 * 6. Customer and mechanic personas enforce identical cryptographic authentication.
 * ============================================================================
 */

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'rapidfix_test_jwt_secret_key_2026';

jest.mock('../config/firebase-admin', () => ({
  auth: {
    verifyIdToken: jest.fn(),
  },
}));

jest.mock('../models/User');
jest.mock('../models/Mechanic');

const { auth } = require('../config/firebase-admin');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');
const { verifyOtp } = require('../controllers/authController');

describe('Phone Authentication Security & Bypass Verification', () => {
  let req;
  let res;
  let originalEnv;

  beforeEach(() => {
    jest.clearAllMocks();
    originalEnv = process.env.NODE_ENV;

    req = {
      body: {},
      headers: {},
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  describe('Group 1: Production Strict Rejection of Simulated Tokens (HTTP 403)', () => {
    const simulatedTokens = [
      'demo-firebase-token-simulated',
      'demo-test-token-12345',
      'mock-firebase-token-bypass',
      'rf_demo_token_unauthorized',
    ];

    simulatedTokens.forEach((tokenValue) => {
      test(`Strictly rejects token prefix "${tokenValue}" in production with HTTP 403`, async () => {
        process.env.NODE_ENV = 'production';

        req.body = {
          firebaseToken: tokenValue,
          role: 'customer',
          phone: '+919876543210',
        };

        await verifyOtp(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(res.json).toHaveBeenCalledWith(
          expect.objectContaining({
            success: false,
            message: expect.stringMatching(/strictly disabled in production/i),
          })
        );
        // Verify no DB queries or creations occurred
        expect(User.findOne).not.toHaveBeenCalled();
        expect(User.create).not.toHaveBeenCalled();
        expect(Mechanic.findOne).not.toHaveBeenCalled();
        expect(Mechanic.create).not.toHaveBeenCalled();
        expect(auth.verifyIdToken).not.toHaveBeenCalled();
      });
    });

    test('Mechanic persona with simulated token is also strictly rejected in production with HTTP 403', async () => {
      process.env.NODE_ENV = 'production';

      req.body = {
        firebaseToken: 'demo-firebase-token-simulated',
        role: 'mechanic',
        phone: '+919876543210',
      };

      await verifyOtp(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringMatching(/strictly disabled in production/i),
        })
      );
      expect(Mechanic.findOne).not.toHaveBeenCalled();
      expect(Mechanic.create).not.toHaveBeenCalled();
    });

    test('ENABLE_DEV_TOKEN=true cannot override production rejection of simulated tokens', async () => {
      process.env.NODE_ENV = 'production';
      process.env.ENABLE_DEV_TOKEN = 'true';

      req.body = {
        firebaseToken: 'demo-firebase-token-simulated',
        role: 'customer',
        phone: '+919876543210',
      };

      await verifyOtp(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringMatching(/strictly disabled in production/i),
        })
      );
      delete process.env.ENABLE_DEV_TOKEN;
    });

    test('Uppercase / tampered simulated token falls through to Firebase Admin SDK and is rejected with 401', async () => {
      process.env.NODE_ENV = 'production';
      auth.verifyIdToken.mockRejectedValueOnce(new Error('Decoding Firebase ID token failed.'));

      req.body = {
        firebaseToken: 'DEMO-UPPERCASE-SIMULATED-TOKEN',
        role: 'customer',
        phone: '+919876543210',
      };

      await verifyOtp(req, res);

      expect(auth.verifyIdToken).toHaveBeenCalledWith('DEMO-UPPERCASE-SIMULATED-TOKEN');
      expect(res.status).toHaveBeenCalledWith(401);
      expect(User.findOne).not.toHaveBeenCalled();
    });
  });

  describe('Group 2: Valid Firebase ID Token Verification via Firebase Admin SDK', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'production';
    });

    test('Valid Firebase ID token successfully resolves customer and issues 30-day JWT', async () => {
      const mockUid = 'firebase_uid_customer_9876';
      const mockPhone = '+919876543210';
      const mockUserId = new mongoose.Types.ObjectId().toString();

      auth.verifyIdToken.mockResolvedValueOnce({
        uid: mockUid,
        phone_number: mockPhone,
      });

      const mockExistingUser = {
        _id: mockUserId,
        phone: mockPhone,
        role: 'user',
        name: 'Verified Customer',
        save: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValueOnce(mockExistingUser);

      req.body = {
        firebaseToken: 'real_google_signed_firebase_jwt_token',
        role: 'customer',
      };

      await verifyOtp(req, res);

      expect(auth.verifyIdToken).toHaveBeenCalledWith('real_google_signed_firebase_jwt_token');
      expect(res.status).not.toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          token: expect.any(String),
          user: expect.objectContaining({
            _id: mockUserId,
            phone: mockPhone,
          }),
        })
      );

      // Verify token signature and claims
      const issuedJwt = res.json.mock.calls[0][0].token;
      const decodedJwt = jwt.verify(issuedJwt, process.env.JWT_SECRET);
      expect(decodedJwt.id).toBe(mockUserId);
      expect(decodedJwt.phone).toBe(mockPhone);
      expect(decodedJwt.role).toBe('user');
    });

    test('Account lookup strictly uses verified phone from token, ignoring spoofed phone in request body', async () => {
      const genuinePhone = '+919876543210';
      const spoofedBodyPhone = '+919999999999';
      const genuineUid = 'firebase_uid_genuine_user';
      const mockUserId = new mongoose.Types.ObjectId().toString();

      auth.verifyIdToken.mockResolvedValueOnce({
        uid: genuineUid,
        phone_number: genuinePhone,
      });

      const mockExistingUser = {
        _id: mockUserId,
        phone: genuinePhone,
        role: 'user',
        name: 'Genuine Account Owner',
        save: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValueOnce(mockExistingUser);

      req.body = {
        firebaseToken: 'real_google_signed_firebase_jwt_token',
        role: 'customer',
        phone: spoofedBodyPhone, // Attacker attempts to spoof victim's phone number in body
      };

      await verifyOtp(req, res);

      // Verify User.findOne was called with the genuine phone from the verified token, NOT the body phone
      expect(User.findOne).toHaveBeenCalledWith({ phone: genuinePhone });
      expect(User.findOne).not.toHaveBeenCalledWith({ phone: spoofedBodyPhone });
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          user: expect.objectContaining({
            phone: genuinePhone,
          }),
        })
      );
    });

    test('Valid Firebase ID token for Mechanic initializes account with isOnline=false', async () => {
      const mockUid = 'firebase_uid_mechanic_5555';
      const mockPhone = '+919876543211';
      const mockMechId = new mongoose.Types.ObjectId().toString();

      auth.verifyIdToken.mockResolvedValueOnce({
        uid: mockUid,
        phone_number: mockPhone,
      });

      const mockNewMechanic = {
        _id: mockMechId,
        phone: mockPhone,
        role: 'mechanic',
        isOnline: false,
        isOnDuty: false,
        verificationStatus: 'pending',
        isVerified: false,
      };

      Mechanic.findOne.mockResolvedValueOnce(null);
      Mechanic.create.mockResolvedValueOnce(mockNewMechanic);

      req.body = {
        firebaseToken: 'real_google_signed_firebase_jwt_token_mechanic',
        role: 'mechanic',
      };

      await verifyOtp(req, res);

      expect(Mechanic.create).toHaveBeenCalledWith(
        expect.objectContaining({
          phone: mockPhone,
          firebaseUID: mockUid,
          isOnline: false,
          isOnDuty: false,
          verificationStatus: 'pending',
          isVerified: false,
        })
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          token: expect.any(String),
        })
      );
    });

    test('Invalid or expired Firebase ID token returns HTTP 401', async () => {
      auth.verifyIdToken.mockRejectedValueOnce(new Error('Firebase ID token has expired.'));

      req.body = {
        firebaseToken: 'expired_or_tampered_firebase_token',
        role: 'customer',
      };

      await verifyOtp(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: expect.stringMatching(/invalid or expired firebase token/i),
        })
      );
    });
  });

  describe('Group 3: Development/Test Environment Simulation Isolation', () => {
    test('Simulated token is permitted in test environment (NODE_ENV=test) for automated suites', async () => {
      process.env.NODE_ENV = 'test';

      const mockUserId = new mongoose.Types.ObjectId().toString();
      const mockPhone = '+919999999999';

      const mockUser = {
        _id: mockUserId,
        phone: mockPhone,
        role: 'customer',
        name: 'Test Dev User',
        save: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValueOnce(mockUser);

      req.body = {
        firebaseToken: 'demo-firebase-token-simulated',
        role: 'customer',
        phone: mockPhone,
      };

      await verifyOtp(req, res);

      expect(res.status).not.toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          token: expect.any(String),
        })
      );
      // Firebase Admin SDK should not be called in dev simulation
      expect(auth.verifyIdToken).not.toHaveBeenCalled();
    });
  });
});
