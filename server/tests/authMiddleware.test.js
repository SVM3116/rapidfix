/**
 * Unit Test Suite: Authentication & Authorization Middleware
 * Focus: JWT verification, token expiration, tampering rejection, role-based access control (RBAC),
 * persona resolution (customer vs mechanic), and 7-day refresh token grace window.
 * Architecture Note: Uses isolated mocks for User and Mechanic models to test middleware logic
 * without any database connection.
 */

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'rapidfix_test_jwt_secret_key_2026';

const { protect, authorize, protectRefresh } = require('../middleware/authMiddleware');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');

jest.mock('../models/User');
jest.mock('../models/Mechanic');

describe('AuthMiddleware - Security & Authorization Guards', () => {
  const JWT_SECRET = process.env.JWT_SECRET;
  const validUserId = new mongoose.Types.ObjectId().toString();

  let req;
  let res;
  let next;

  beforeEach(() => {
    jest.clearAllMocks();

    req = {
      headers: {},
      body: {},
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    next = jest.fn();
  });

  describe('protect middleware', () => {
    describe('Case 1: Valid JWT Token', () => {
      test('successfully verifies valid customer token and attaches req.user', async () => {
        const token = jwt.sign({ id: validUserId, role: 'customer', phone: '+919876543210' }, JWT_SECRET, { expiresIn: '1h' });
        req.headers.authorization = `Bearer ${token}`;

        const mockUser = {
          _id: validUserId,
          name: 'Jane Doe',
          role: 'customer',
          phone: '+919876543210',
        };
        User.findById.mockReturnValue({
          select: jest.fn().mockResolvedValue(mockUser),
        });

        await protect(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(req.user).toEqual({
          id: validUserId,
          _id: validUserId,
          role: 'customer',
          phone: '+919876543210',
        });
        expect(res.status).not.toHaveBeenCalled();
      });

      test('successfully discriminates mechanic role and queries Mechanic collection without fcmToken', async () => {
        const token = jwt.sign({ id: validUserId, role: 'mechanic', phone: '+919876543211' }, JWT_SECRET, { expiresIn: '1h' });
        req.headers.authorization = `Bearer ${token}`;

        const mockMechanic = {
          _id: validUserId,
          name: 'Bob Mechanic',
          role: 'mechanic',
          isApproved: true,
        };
        Mechanic.findById.mockReturnValue({
          select: jest.fn().mockResolvedValue(mockMechanic),
        });

        await protect(req, res, next);

        expect(Mechanic.findById).toHaveBeenCalledWith(validUserId);
        expect(User.findById).not.toHaveBeenCalled();
        expect(req.user).toEqual({
          id: validUserId,
          _id: validUserId,
          role: 'mechanic',
          phone: '+919876543211',
        });
        expect(next).toHaveBeenCalledTimes(1);
      });
    });

    describe('Case 2: Missing Token', () => {
      test('rejects request when Authorization header is completely absent', async () => {
        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
          message: 'Not authorized — no token provided',
        });
        expect(next).not.toHaveBeenCalled();
      });

      test('rejects request when Authorization header does not start with Bearer', async () => {
        req.headers.authorization = 'Basic dXNlcm5hbWU6cGFzc3dvcmQ=';

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
          message: 'Not authorized — no token provided',
        });
        expect(next).not.toHaveBeenCalled();
      });

      test('rejects request when Bearer token is empty or whitespace only', async () => {
        req.headers.authorization = 'Bearer   ';

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
          message: 'Not authorized — no token provided',
        });
        expect(next).not.toHaveBeenCalled();
      });
    });

    describe('Case 3: Expired Token', () => {
      test('strictly rejects expired JWT token with standard expiration message', async () => {
        const expiredToken = jwt.sign(
          { id: validUserId, role: 'customer' },
          JWT_SECRET,
          { expiresIn: '-10s' } // Expired 10 seconds ago
        );
        req.headers.authorization = `Bearer ${expiredToken}`;

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
          message: 'Not authorized — token expired',
        });
        expect(next).not.toHaveBeenCalled();
      });
    });

    describe('Case 4: Malformed or Invalid Token', () => {
      test('rejects token signed with an invalid or different secret key', async () => {
        const tamperedToken = jwt.sign(
          { id: validUserId, role: 'customer' },
          'wrong_secret_key_999',
          { expiresIn: '1h' }
        );
        req.headers.authorization = `Bearer ${tamperedToken}`;

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
          message: 'Not authorized — invalid token',
        });
        expect(next).not.toHaveBeenCalled();
      });

      test('rejects arbitrary malformed string as token', async () => {
        req.headers.authorization = 'Bearer malformed.invalid.token.structure';

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
          message: 'Not authorized — invalid token',
        });
        expect(next).not.toHaveBeenCalled();
      });
    });

    describe('Case 5: User Deleted or Not Found', () => {
      test('rejects valid token if user record is no longer found in database', async () => {
        const token = jwt.sign({ id: validUserId, role: 'customer' }, JWT_SECRET, { expiresIn: '1h' });
        req.headers.authorization = `Bearer ${token}`;

        User.findById.mockReturnValue({
          select: jest.fn().mockResolvedValue(null),
        });

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
          message: 'Not authorized — user not found',
        });
        expect(next).not.toHaveBeenCalled();
      });
    });
  });

  describe('authorize middleware', () => {
    test('allows access when user role exactly matches the single permitted role', () => {
      req.user = { role: 'admin' };
      const middleware = authorize('admin');

      middleware(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.status).not.toHaveBeenCalled();
    });

    test('allows access when user role matches one of multiple permitted roles', () => {
      req.user = { role: 'mechanic' };
      const middleware = authorize('admin', 'mechanic');

      middleware(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.status).not.toHaveBeenCalled();
    });

    test('strictly denies access when user role is not permitted (HTTP 403 Forbidden)', () => {
      req.user = { role: 'customer' };
      const middleware = authorize('admin');

      middleware(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        message: "Access denied — role 'customer' is not allowed to access this route",
      });
      expect(next).not.toHaveBeenCalled();
    });

    test('blocks regular mechanic from accessing administrative routes', () => {
      req.user = { role: 'mechanic' };
      const middleware = authorize('admin');

      middleware(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('protectRefresh middleware', () => {
    test('rejects when no token is provided for refresh', async () => {
      await protectRefresh(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Not authorized — no token provided',
      });
      expect(next).not.toHaveBeenCalled();
    });

    test('allows refreshing a token that expired recently within the 7-day grace period', async () => {
      // Token expired 2 days ago (well within 7-day grace period)
      const twoDaysAgoSeconds = Math.floor(Date.now() / 1000) - 2 * 24 * 60 * 60;
      const expiredWithinGraceToken = jwt.sign(
        { id: validUserId, role: 'customer', phone: '+919876543210', iat: twoDaysAgoSeconds - 3600, exp: twoDaysAgoSeconds },
        JWT_SECRET
      );

      req.headers.authorization = `Bearer ${expiredWithinGraceToken}`;

      const mockUser = {
        _id: validUserId,
        role: 'customer',
      };
      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      await protectRefresh(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.user).toEqual({
        id: validUserId,
        _id: validUserId,
        role: 'customer',
        phone: '+919876543210',
      });
    });

    test('allows refreshing a mechanic token and queries Mechanic model without fcmToken', async () => {
      const oneDayAgoSeconds = Math.floor(Date.now() / 1000) - 1 * 24 * 60 * 60;
      const mechanicToken = jwt.sign(
        { id: validUserId, role: 'mechanic', phone: '+919876543211', iat: oneDayAgoSeconds - 3600, exp: oneDayAgoSeconds },
        JWT_SECRET
      );
      req.headers.authorization = `Bearer ${mechanicToken}`;

      const mockMechanic = {
        _id: validUserId,
        role: 'mechanic',
      };
      Mechanic.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockMechanic),
      });

      await protectRefresh(req, res, next);

      expect(Mechanic.findById).toHaveBeenCalledWith(validUserId);
      expect(req.user).toEqual({
        id: validUserId,
        _id: validUserId,
        role: 'mechanic',
        phone: '+919876543211',
      });
      expect(next).toHaveBeenCalledTimes(1);
    });

    test('rejects refresh request when user is no longer in database', async () => {
      const validToken = jwt.sign({ id: validUserId, role: 'customer' }, JWT_SECRET, { expiresIn: '1h' });
      req.headers.authorization = `Bearer ${validToken}`;

      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });

      await protectRefresh(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Not authorized — user not found',
      });
      expect(next).not.toHaveBeenCalled();
    });

    test('rejects refresh request when token signature is invalid', async () => {
      const invalidToken = jwt.sign({ id: validUserId, role: 'customer' }, 'wrong_secret', { expiresIn: '1h' });
      req.headers.authorization = `Bearer ${invalidToken}`;

      await protectRefresh(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Not authorized — invalid token',
      });
      expect(next).not.toHaveBeenCalled();
    });

    test('rejects a token that expired beyond the 7-day grace window', async () => {
      // Expired 10 days ago (outside 7-day grace window)
      const tenDaysAgoSeconds = Math.floor(Date.now() / 1000) - 10 * 24 * 60 * 60;
      const expiredTooLongToken = jwt.sign(
        { id: validUserId, role: 'customer', iat: tenDaysAgoSeconds - 3600, exp: tenDaysAgoSeconds },
        JWT_SECRET
      );

      req.headers.authorization = `Bearer ${expiredTooLongToken}`;

      await protectRefresh(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Session expired beyond refresh window — please log in again',
      });
      expect(next).not.toHaveBeenCalled();
    });
  });
});
