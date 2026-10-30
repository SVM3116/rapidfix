/**
 * ============================================================================
 * FILE: client/src/services/socket.js
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the SINGLETON SOCKET.IO CLIENT SERVICE for RapidFix (Day 30).
 * It manages the real-time bidirectional WebSocket connection between the React
 * client (Customer or Mechanic Partner) and the Express / Node.js backend.
 *
 * ARCHITECTURAL DESIGN:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Singleton Lifecycle     → One shared socket connection per session  │
 * │ 2. Dynamic JWT Handshake   → Injects rapidfix_token into auth payload  │
 * │ 3. Connection Resilience   → Auto-reconnection with exponential backoff│
 * │ 4. Active Room Recovery    → Automatically re-joins active job room on │
 * │                              reconnection after highway signal drops   │
 * │ 5. Clean Event Contracts   → joinRequestRoom, leaveRequestRoom,         │
 * │                              emitMechanicLocation, subscribeToUpdates  │
 * └────────────────────────────────────────────────────────────────────────┘
 * ============================================================================
 */

import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socketInstance = null;
const activeRooms = new Set();
let currentToken = null;
const connectionStatusListeners = new Set();

const notifyConnectionStatus = (status, payload = {}) => {
  connectionStatusListeners.forEach((listener) => {
    try {
      listener(status, payload);
    } catch (err) {
      console.warn('[Socket.IO Client] Status listener error:', err);
    }
  });
};

/**
 * Checks whether the shared Socket.IO instance is currently connected.
 */
export const isSocketConnected = () => {
  return Boolean(socketInstance && socketInstance.connected);
};

/**
 * Subscribes a callback to Socket.IO connection status transitions:
 * 'connected' | 'reconnecting' | 'disconnected' | 'error'
 *
 * @param {Function} callback - (status: string, details: Object) => void
 * @returns {Function} Unsubscribe cleanup function
 */
export const subscribeToConnectionStatus = (callback) => {
  if (typeof callback !== 'function') return () => {};
  connectionStatusListeners.add(callback);

  // Immediately notify caller with initial status
  if (socketInstance && socketInstance.connected) {
    callback('connected', { id: socketInstance.id });
  } else {
    callback('disconnected', { reason: 'initial' });
  }

  return () => {
    connectionStatusListeners.delete(callback);
  };
};

/**
 * Retrieves the current authentication token from browser storage.
 */
const getStoredToken = () => {
  return localStorage.getItem('rapidfix_token') || null;
};

/**
 * Initializes or returns the shared Socket.IO client instance.
 *
 * @param {string} [tokenOverride] - Optional token override (e.g. immediately after login)
 * @returns {import('socket.io-client').Socket | null}
 */
export const getSocket = (tokenOverride = null) => {
  const token = tokenOverride || getStoredToken();

  // If already connected with the same token, return existing socket
  if (socketInstance && currentToken === token && socketInstance.connected) {
    return socketInstance;
  }

  // If token has changed or socket doesn't exist, (re)connect
  if (!socketInstance || currentToken !== token) {
    return connectSocket(token);
  }

  return socketInstance;
};

/**
 * Explicitly connects the shared socket using the provided or stored token.
 *
 * @param {string} [tokenOverride] - Optional JWT token
 * @returns {import('socket.io-client').Socket | null}
 */
export const connectSocket = (tokenOverride = null) => {
  const token = tokenOverride || getStoredToken();

  if (!token) {
    // Cannot authenticate socket without a valid JWT session
    if (socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
      currentToken = null;
      activeRooms.clear();
    }
    return null;
  }

  // If already connected with identical token, reuse
  if (socketInstance && currentToken === token && socketInstance.connected) {
    return socketInstance;
  }

  // Clean up previous instance if token changed
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }

  currentToken = token;

  // Initialize Socket.IO client connection
  socketInstance = io(SOCKET_URL, {
    auth: {
      token,
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 15,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
    autoConnect: typeof navigator === 'undefined' ? true : navigator.onLine,
  });

  // ── Connection Lifecycle Listeners ─────────────────────────────────────────

  socketInstance.on('connect', () => {
    if (import.meta.env.DEV) {
      console.log(`[Socket.IO Client] Connected successfully (ID: ${socketInstance.id})`);
    }
    notifyConnectionStatus('connected', { id: socketInstance.id });

    // Automatically recover active request rooms on network reconnect
    if (activeRooms.size > 0) {
      activeRooms.forEach((requestId) => {
        socketInstance.emit('join_request_room', { requestId }, (res) => {
          if (import.meta.env.DEV && res?.success) {
            console.log(`[Socket.IO Client] Recovered room subscription: request_${requestId}`);
          }
        });
      });
    }
  });

  socketInstance.on('disconnect', (reason) => {
    if (import.meta.env.DEV) {
      console.warn(`[Socket.IO Client] Disconnected: ${reason}`);
    }
    notifyConnectionStatus('disconnected', { reason });

    if (reason === 'io server disconnect') {
      // Server rejected connection (e.g., token expired/invalid); try to reconnect if token updated
      socketInstance.connect();
    }
  });

  socketInstance.on('connect_error', (error) => {
    if (import.meta.env.DEV) {
      console.warn(`[Socket.IO Client] Connection error: ${error.message}`);
    }
    notifyConnectionStatus('reconnecting', { error: error.message });
  });

  socketInstance.on('reconnect', (attemptNumber) => {
    if (import.meta.env.DEV) {
      console.log(`[Socket.IO Client] Reconnected on attempt ${attemptNumber}`);
    }
    notifyConnectionStatus('connected', { attemptNumber });
  });

  socketInstance.io.on('reconnect_attempt', (attempt) => {
    notifyConnectionStatus('reconnecting', { attempt });
  });

  return socketInstance;
};

/**
 * Disconnects the socket and clears all subscription state on logout.
 */
export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
  currentToken = null;
  activeRooms.clear();
};

/**
 * Joins the authorized service-request room to receive real-time location and status updates.
 *
 * @param {string} requestId - MongoDB ObjectId of the service request
 * @returns {Promise<{success: boolean, message?: string, room?: string}>}
 */
export const joinRequestRoom = (requestId) => {
  return new Promise((resolve) => {
    if (!requestId) {
      return resolve({ success: false, message: 'Missing requestId' });
    }

    const socket = getSocket();
    if (!socket) {
      return resolve({ success: false, message: 'Socket is not authenticated or connected' });
    }

    activeRooms.add(String(requestId));

    if (socket.connected) {
      socket.emit('join_request_room', { requestId }, (response) => {
        resolve(response || { success: true });
      });
    } else {
      // If socket is still connecting, room will be joined in 'connect' listener
      socket.once('connect', () => {
        socket.emit('join_request_room', { requestId }, (response) => {
          resolve(response || { success: true });
        });
      });
    }
  });
};

/**
 * Leaves a service-request room and cancels subscription tracking.
 *
 * @param {string} requestId - MongoDB ObjectId of the service request
 */
export const leaveRequestRoom = (requestId) => {
  if (!requestId) return;

  activeRooms.delete(String(requestId));

  if (socketInstance && socketInstance.connected) {
    socketInstance.emit('leave_request_room', { requestId });
  }
};

/**
 * Emits the mechanic's genuine GPS coordinates to the server.
 *
 * @param {Object} data
 * @param {string} data.requestId - Target service request ID
 * @param {number} data.latitude - Float latitude (-90 to 90)
 * @param {number} data.longitude - Float longitude (-180 to 180)
 * @param {number} [data.heading] - Heading degrees
 * @param {number} [data.speed] - Speed m/s
 * @param {number} [data.accuracy] - GPS accuracy in meters
 * @returns {Promise<{success: boolean, message?: string, timestamp?: number}>}
 */
export const emitMechanicLocation = (data) => {
  return new Promise((resolve) => {
    const socket = getSocket();
    if (!socket || !socket.connected) {
      return resolve({ success: false, message: 'Socket connection unavailable' });
    }

    socket.emit('mechanic_location_update', data, (response) => {
      resolve(response || { success: true });
    });
  });
};

/**
 * Subscribes to live mechanic location updates for a service request.
 *
 * @param {Function} callback - Handler receiving location payload: { requestId, mechanicId, latitude, longitude, heading, speed, timestamp }
 * @returns {Function} Unsubscribe cleanup function
 */
export const subscribeToLocationUpdates = (callback) => {
  const socket = getSocket();
  if (!socket) return () => {};

  socket.on('customer_location_stream', callback);
  socket.on('mechanic_location_update', callback);

  return () => {
    if (socketInstance) {
      socketInstance.off('customer_location_stream', callback);
      socketInstance.off('mechanic_location_update', callback);
    }
  };
};

/**
 * Unsubscribes a specific listener from location updates.
 *
 * @param {Function} callback
 */
export const unsubscribeFromLocationUpdates = (callback) => {
  if (socketInstance) {
    socketInstance.off('customer_location_stream', callback);
    socketInstance.off('mechanic_location_update', callback);
  }
};

/**
 * Subscribes to service request status transitions.
 *
 * @param {Function} callback - Handler receiving status payload: { requestId, newStatus, updatedAt }
 * @returns {Function} Unsubscribe cleanup function
 */
export const subscribeToStatusUpdates = (callback) => {
  const socket = getSocket();
  if (!socket) return () => {};

  socket.on('request_status_updated', callback);

  return () => {
    if (socketInstance) {
      socketInstance.off('request_status_updated', callback);
    }
  };
};

/**
 * Unsubscribes a specific listener from status updates.
 *
 * @param {Function} callback
 */
export const unsubscribeFromStatusUpdates = (callback) => {
  if (socketInstance) {
    socketInstance.off('request_status_updated', callback);
  }
};

/**
 * Subscribes to real-time incoming breakdown dispatch alerts.
 * Listens for both 'new_service_request' (producer contract) and 'job_assigned' (task-sheet contract).
 *
 * @param {Function} callback - Handler receiving dispatch payload: { requestId, issueType, address, landmark, estimatedFare, minimumPayout, vehicleSnapshot, ... }
 * @returns {Function} Unsubscribe cleanup function
 */
export const subscribeToIncomingDispatches = (callback) => {
  const socket = getSocket();
  if (!socket) return () => {};

  socket.on('new_service_request', callback);
  socket.on('job_assigned', callback);

  return () => {
    if (socketInstance) {
      socketInstance.off('new_service_request', callback);
      socketInstance.off('job_assigned', callback);
    }
  };
};

/**
 * Unsubscribes a specific listener from incoming dispatch alerts.
 *
 * @param {Function} callback
 */
export const unsubscribeFromIncomingDispatches = (callback) => {
  if (socketInstance) {
    socketInstance.off('new_service_request', callback);
    socketInstance.off('job_assigned', callback);
  }
};

/**
 * Subscribes to dispatch claimed notifications (when another competing partner wins the job).
 *
 * @param {Function} callback - Handler receiving claimed payload: { requestId, claimedBy, reason }
 * @returns {Function} Unsubscribe cleanup function
 */
export const subscribeToDispatchClaimed = (callback) => {
  const socket = getSocket();
  if (!socket) return () => {};

  socket.on('dispatch_claimed', callback);

  return () => {
    if (socketInstance) {
      socketInstance.off('dispatch_claimed', callback);
    }
  };
};

/**
 * Unsubscribes a specific listener from dispatch claimed events.
 *
 * @param {Function} callback
 */
export const unsubscribeFromDispatchClaimed = (callback) => {
  if (socketInstance) {
    socketInstance.off('dispatch_claimed', callback);
  }
};

/**
 * Subscribes to real-time consumable part approval events:
 * - 'part_approval_requested' (received by customer)
 * - 'part_approval_resolved' (received by both customer and mechanic)
 *
 * @param {Object} handlers
 * @param {Function} [handlers.onRequested]
 * @param {Function} [handlers.onResolved]
 * @returns {Function} Unsubscribe cleanup function
 */
export const subscribeToPartApproval = ({ onRequested, onResolved }) => {
  const socket = getSocket();
  if (!socket) return () => {};

  if (onRequested) socket.on('part_approval_requested', onRequested);
  if (onResolved) socket.on('part_approval_resolved', onResolved);

  return () => {
    if (socketInstance) {
      if (onRequested) socketInstance.off('part_approval_requested', onRequested);
      if (onResolved) socketInstance.off('part_approval_resolved', onResolved);
    }
  };
};

export const unsubscribeFromPartApproval = ({ onRequested, onResolved }) => {
  if (socketInstance) {
    if (onRequested) socketInstance.off('part_approval_requested', onRequested);
    if (onResolved) socketInstance.off('part_approval_resolved', onResolved);
  }
};

/**
 * Emits the customer's selected payment mode ('upi' | 'cash') to the request room.
 */
export const emitPaymentMode = (requestId, paymentMethod) => {
  const socket = getSocket();
  if (socket) {
    socket.emit('customer_select_payment_mode', { requestId, paymentMethod });
  }
};

/**
 * Subscribes to real-time payment mode updates in the request room.
 */
export const subscribeToPaymentMode = (callback) => {
  const socket = getSocket();
  if (!socket) return () => {};
  socket.on('payment_mode_selected', callback);
  return () => {
    if (socketInstance) {
      socketInstance.off('payment_mode_selected', callback);
    }
  };
};

/**
 * Subscribes to real-time payment confirmation events.
 */
export const subscribeToPaymentConfirmed = (callback) => {
  const socket = getSocket();
  if (!socket) return () => {};
  socket.on('payment_confirmed', callback);
  return () => {
    if (socketInstance) {
      socketInstance.off('payment_confirmed', callback);
    }
  };
};

export default {
  getSocket,
  connectSocket,
  disconnectSocket,
  joinRequestRoom,
  leaveRequestRoom,
  emitMechanicLocation,
  subscribeToLocationUpdates,
  unsubscribeFromLocationUpdates,
  subscribeToStatusUpdates,
  unsubscribeFromStatusUpdates,
  subscribeToIncomingDispatches,
  unsubscribeFromIncomingDispatches,
  subscribeToDispatchClaimed,
  unsubscribeFromDispatchClaimed,
  subscribeToPartApproval,
  unsubscribeFromPartApproval,
  subscribeToPaymentMode,
  subscribeToPaymentConfirmed,
  subscribeToConnectionStatus,
  isSocketConnected,
};

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => {
    if (socketInstance) {
      try {
        socketInstance.disconnect();
      } catch {}
    }
    notifyConnectionStatus('disconnected', { reason: 'network_offline' });
  });

  window.addEventListener('online', () => {
    if (socketInstance && currentToken) {
      try {
        socketInstance.connect();
      } catch {}
    }
  });
}
