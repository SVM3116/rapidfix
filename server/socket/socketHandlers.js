/**
 * ============================================================================
 * FILE: server/socket/socketHandlers.js
 * ============================================================================
 *
 * RAPIDFIX REAL-TIME SOCKET.IO BACKEND SYSTEM (DAY 31)
 *
 * Architectural Responsibilities:
 * 1. Socket.IO Handshake Authentication Middleware:
 *    - Validates JWT from `socket.handshake.auth.token` or Authorization header.
 *    - Verifies token signature with process.env.JWT_SECRET.
 *    - Looks up authenticated user/mechanic identity in MongoDB.
 *    - Derives immutable identity (id, role, phone) on `socket.user`.
 * 2. Request Room Access Control (`join_request_room` / `leave_request_room`):
 *    - Strictly checks that the caller is the assigned customer, assigned mechanic,
 *      or system administrator for the specified request.
 *    - Rejects unauthorized join attempts and non-active jobs.
 * 3. High-Frequency Mechanic Location Stream (`mechanic_location_update`):
 *    - Treats incoming GPS telemetry as untrusted input.
 *    - Validates coordinate bounds: latitude [-90, 90], longitude [-180, 180].
 *    - Enforces rate limiting (~3-5s per socket) to optimize network bandwidth.
 *    - Validates that the active job is assigned to this specific mechanic.
 *    - Persists latest GeoJSON coordinates to `Mechanic` model.
 *    - Securely broadcasts `customer_location_stream` only to the authorized
 *      `request_${requestId}` room.
 * ============================================================================
 */

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Mechanic = require('../models/Mechanic');
const ServiceRequest = require('../models/ServiceRequest');
const logger = require('../config/logger');

// Minimum interval (milliseconds) between mechanic GPS updates per socket to prevent spamming
const MIN_LOCATION_UPDATE_INTERVAL_MS = 3000;

/**
 * Socket.IO Authentication Middleware
 * Validates JWT during the handshake phase before any connection is accepted.
 */
const socketAuthMiddleware = async (socket, next) => {
  try {
    // Extract token from auth payload or fallback to authorization header
    let token = socket.handshake.auth?.token;

    if (!token && socket.handshake.headers?.authorization) {
      const parts = socket.handshake.headers.authorization.split(' ');
      if (parts.length === 2 && /^Bearer$/i.test(parts[0])) {
        token = parts[1];
      }
    }

    if (!token) {
      return next(new Error('Authentication failed: Missing JWT token in handshake'));
    }

    // Verify token with backend secret
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || !decoded.id) {
      return next(new Error('Authentication failed: Invalid token payload'));
    }

    // Look up account in MongoDB to ensure account exists and is active
    let account = null;
    if (decoded.role === 'mechanic') {
      account = await Mechanic.findById(decoded.id).select('_id name phone role isVerified isOnline isOnDuty');
    } else {
      account = await User.findById(decoded.id).select('_id name phone role');
    }

    if (!account) {
      return next(new Error('Authentication failed: User account not found'));
    }

    // Bind trusted identity to socket instance
    const derivedRole = decoded.role === 'mechanic' ? 'mechanic' : (account.role || 'customer');
    socket.user = {
      id: String(account._id),
      _id: String(account._id),
      role: derivedRole,
      phone: account.phone,
      name: account.name || 'User',
    };

    // Initialize rate-limit tracker on socket
    socket.lastLocationTimestamp = 0;

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new Error('Authentication failed: Token expired'));
    }
    return next(new Error('Authentication failed: Invalid signature'));
  }
};

/**
 * Attaches real-time event handlers to the Socket.IO server.
 *
 * @param {import('socket.io').Server} io - Socket.IO server instance
 */
const setupSocketHandlers = (io) => {
  // Mount JWT authentication middleware
  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    logger.info(`[Socket.IO] Authenticated socket connected: ${socket.id} (User: ${socket.user.id}, Role: ${socket.user.role})`);

    // Join personal room for targeted dispatches (e.g., mechanic_64abc123)
    if (socket.user.role === 'mechanic') {
      socket.join(`mechanic_${socket.user.id}`);
    } else {
      socket.join(`user_${socket.user.id}`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // EVENT 1: join_request_room
    // ─────────────────────────────────────────────────────────────────────────
    socket.on('join_request_room', async (payload, callback) => {
      const ack = typeof callback === 'function' ? callback : () => {};

      try {
        const requestId = payload?.requestId || payload?.roomId?.replace(/^request_/, '');

        if (!requestId || !mongoose.Types.ObjectId.isValid(requestId)) {
          return ack({ success: false, message: 'Invalid or missing request ID' });
        }

        const request = await ServiceRequest.findById(requestId).select('userId mechanicId status socketRoomId');
        if (!request) {
          return ack({ success: false, message: 'Service request not found' });
        }

        // Strict authorization: Only assigned customer, assigned mechanic, or admin can join
        const isCustomer = String(request.userId) === socket.user.id;
        const isMechanic = request.mechanicId && String(request.mechanicId) === socket.user.id;
        const isAdmin = socket.user.role === 'admin';

        if (!isCustomer && !isMechanic && !isAdmin) {
          logger.warn(`[Socket.IO] Unauthorized room join attempt by user ${socket.user.id} on request ${requestId}`);
          return ack({ success: false, message: 'Unauthorized: You are not assigned to this service request' });
        }

        // Validate active tracking and settlement status
        const trackableStatuses = ['pending', 'accepted', 'en_route', 'arrived', 'in_progress', 'payment_pending', 'completed'];
        if (!trackableStatuses.includes(request.status)) {
          return ack({
            success: false,
            message: `Cannot track request in '${request.status}' status`,
            currentStatus: request.status,
          });
        }

        const roomName = request.socketRoomId || `request_${requestId}`;
        socket.join(roomName);

        logger.info(`[Socket.IO] Socket ${socket.id} (Role: ${socket.user.role}) joined room: ${roomName}`);
        return ack({
          success: true,
          message: `Successfully joined ${roomName}`,
          room: roomName,
          status: request.status,
        });
      } catch (err) {
        logger.error(`[Socket.IO] Error joining request room: ${err.message}`);
        return ack({ success: false, message: 'Server error while joining request room' });
      }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // EVENT 2: leave_request_room
    // ─────────────────────────────────────────────────────────────────────────
    socket.on('leave_request_room', (payload, callback) => {
      const ack = typeof callback === 'function' ? callback : () => {};
      try {
        const requestId = payload?.requestId || payload?.roomId?.replace(/^request_/, '');
        if (requestId) {
          const roomName = `request_${requestId}`;
          socket.leave(roomName);
          logger.info(`[Socket.IO] Socket ${socket.id} left room: ${roomName}`);
        }
        return ack({ success: true });
      } catch {
        return ack({ success: false });
      }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // EVENT 3: mechanic_location_update
    // ─────────────────────────────────────────────────────────────────────────
    socket.on('mechanic_location_update', async (payload, callback) => {
      const ack = typeof callback === 'function' ? callback : () => {};

      try {
        // 1. Role verification: Only mechanics can emit location updates
        if (socket.user.role !== 'mechanic') {
          return ack({ success: false, message: 'Access denied: Only mechanics can broadcast location' });
        }

        const { requestId, latitude, longitude, heading, speed, accuracy } = payload || {};

        // 2. Coordinate validation
        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);

        if (isNaN(lat) || !isFinite(lat) || lat < -90 || lat > 90) {
          return ack({ success: false, message: 'Invalid latitude coordinate' });
        }

        if (isNaN(lng) || !isFinite(lng) || lng < -180 || lng > 180) {
          return ack({ success: false, message: 'Invalid longitude coordinate' });
        }

        // 3. Request validation
        if (!requestId || !mongoose.Types.ObjectId.isValid(requestId)) {
          return ack({ success: false, message: 'Invalid or missing request ID' });
        }

        // 4. Rate-limiting check (~3 seconds throttle window)
        const now = Date.now();
        if (now - socket.lastLocationTimestamp < MIN_LOCATION_UPDATE_INTERVAL_MS) {
          return ack({ success: false, message: 'Update rate limit exceeded. Please wait 3 seconds.' });
        }
        socket.lastLocationTimestamp = now;

        // 5. Verify the service request and mechanic assignment in MongoDB
        const request = await ServiceRequest.findById(requestId).select('mechanicId status socketRoomId');
        if (!request) {
          return ack({ success: false, message: 'Service request not found' });
        }

        if (!request.mechanicId || String(request.mechanicId) !== socket.user.id) {
          logger.warn(`[Socket.IO] Impersonation attempt: Mechanic ${socket.user.id} tried to update request ${requestId} assigned to ${request.mechanicId}`);
          return ack({ success: false, message: 'Unauthorized: You are not the assigned mechanic for this job' });
        }

        const eligibleStatuses = ['accepted', 'en_route', 'arrived', 'in_progress'];
        if (!eligibleStatuses.includes(request.status)) {
          return ack({ success: false, message: `Cannot update location: Request is '${request.status}'` });
        }

        // 6. Update mechanic's latest GPS position in MongoDB
        await Mechanic.findByIdAndUpdate(socket.user.id, {
          currentLocation: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          lastLocationAt: new Date(now),
        });

        // 7. Broadcast secure payload to the authorized request room
        const roomName = request.socketRoomId || `request_${requestId}`;
        const locationPayload = {
          requestId: String(requestId),
          mechanicId: socket.user.id,
          latitude: lat,
          longitude: lng,
          heading: typeof heading === 'number' ? heading : 0,
          speed: typeof speed === 'number' ? speed : 0,
          accuracy: typeof accuracy === 'number' ? accuracy : null,
          timestamp: now,
        };

        // Broadcast to room participants (customer tracking screen)
        io.to(roomName).emit('customer_location_stream', locationPayload);
        // Also emit alias for direct compatibility
        io.to(roomName).emit('mechanic_location_update', locationPayload);

        return ack({
          success: true,
          message: 'Location broadcasted successfully',
          timestamp: now,
        });
      } catch (err) {
        logger.error(`[Socket.IO] Error processing mechanic location update: ${err.message}`);
        return ack({ success: false, message: 'Server error processing location update' });
      }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // EVENT 3b: customer_select_payment_mode (Option B Handshake)
    // ─────────────────────────────────────────────────────────────────────────
    socket.on('customer_select_payment_mode', async (data) => {
      try {
        const { requestId, paymentMethod } = data || {};
        if (!requestId || !paymentMethod) return;

        const request = await ServiceRequest.findById(requestId);
        if (!request) return;

        if (request.fare) {
          request.fare.paymentMethod = paymentMethod;
          await request.save();
        }

        const roomName = request.socketRoomId || `request_${requestId}`;
        io.to(roomName).emit('payment_mode_selected', {
          requestId: String(requestId),
          paymentMethod,
          finalFare: request.fare?.finalFare || 0,
        });
      } catch (err) {
        logger.error(`[Socket.IO] Error processing customer_select_payment_mode: ${err.message}`);
      }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // EVENT 4: disconnect
    // ─────────────────────────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      logger.info(`[Socket.IO] Socket disconnected: ${socket.id} (User: ${socket.user.id}, Reason: ${reason})`);
    });
  });
};

module.exports = {
  setupSocketHandlers,
  socketAuthMiddleware,
};
