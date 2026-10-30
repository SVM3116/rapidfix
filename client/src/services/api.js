/**
 * ============================================================================
 * FILE: client/src/services/api.js
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the CENTRALIZED AXIOS HTTP SERVICE LAYER for the RapidFix frontend.
 * Every single network request sent to the Express backend (/api/*) flows
 * through this module.
 *
 * ARCHITECTURAL RESPONSIBILITY:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Base URL Management     → Points to http://localhost:5000/api       │
 * │ 2. Request Interceptor     → Automatically injects JWT Bearer Token    │
 * │ 3. Response Interceptor    → Catches 401 Unauthorized / expired token  │
 * │ 4. Domain-Specific Methods → authAPI, requestAPI, mechanicAPI, adminAPI│
 * └────────────────────────────────────────────────────────────────────────┘
 *
 * WHY USE A CENTRALIZED AXIOS INSTANCE INSTEAD OF RAW FETCH()?
 * 1. Automatic JWT Injection: Without this interceptor, every single component
 *    in React would need to manually read `localStorage.getItem('rapidfix_token')`
 *    and format `headers: { 'Authorization': 'Bearer ' + token }`. A single
 *    forgotten header causes a 401 error. The request interceptor automates this 100%.
 * 2. Graceful Session Expiration: If a mechanic is on shift and their JWT
 *    expires after 7 days, the response interceptor catches the 401 HTTP status,
 *    purges stale tokens from localStorage, and triggers a clean redirect to login.
 * 3. Type-Safe Parameter Serialization: Handles query strings, JSON payloads,
 *    and timeout boundaries (15 seconds) so a dead connection doesn't hang the UI.
 *
 * BACKEND ROUTE CORRESPONDENCE:
 * ┌───────────────────────────┬────────────────────────────────────────────┐
 * │ Frontend Method           │ Backend Route (Express Controller)         │
 * ├───────────────────────────┼────────────────────────────────────────────┤
 * │ authAPI.verifyToken()     │ POST  /api/auth/verify-token               │
 * │ authAPI.getMe()           │ GET   /api/auth/me                         │
 * │ requestAPI.createRequest()│ POST  /api/requests                        │
 * │ requestAPI.getRequestById │ GET   /api/requests/:id                    │
 * │ requestAPI.getActiveRequest│ GET   /api/requests/active                │
 * │ requestAPI.updateStatus() │ PATCH /api/requests/:id/status (with PIN)  │
 * │ mechanicAPI.updateLocation│ PATCH /api/mechanics/location (GeoJSON)    │
 * │ mechanicAPI.toggleStatus()│ PATCH /api/mechanics/status (online/offline│
 * │ adminAPI.getAnalytics()   │ GET   /api/admin/analytics                 │
 * │ adminAPI.verifyMechanic() │ PATCH /api/admin/mechanics/:id/verify      │
 * └───────────────────────────┴────────────────────────────────────────────┘
 * ============================================================================
 */

import axios from 'axios';
import {
  saveNearbyMechanicsCache,
  getNearbyMechanicsCache,
  saveEmergencyContactsCache,
  getEmergencyContactsCache,
} from './offline';

// ─────────────────────────────────────────────────────────────────────────────
// 1. BASE AXIOS INSTANCE CONFIGURATION
// ─────────────────────────────────────────────────────────────────────────────
/**
 * In development, points to the local Express server on port 5000.
 * In production deployment, points to the environment-configured API gateway URL.
 */
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  // 15-second timeout boundary prevents mobile UI from hanging indefinitely on dead highway cell towers
  timeout: 15000
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. REQUEST INTERCEPTOR (AUTOMATIC JWT INJECTION)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Executes BEFORE every HTTP request leaves the browser.
 * Reads the RapidFix JWT session token from localStorage (if present)
 * and attaches it as an HTTP Authorization Bearer token.
 */
api.interceptors.request.use(
  (config) => {
    // Retrieve active JWT from browser local storage
    const token = localStorage.getItem('rapidfix_token');

    if (token) {
      // Standard RFC 6750 Bearer Token authorization header
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    // Handle request packaging errors before dispatch
    console.error('API Request Interceptor Error:', error);
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// 3. RESPONSE INTERCEPTOR (GLOBAL ERROR & TOKEN EXPIRATION HANDLING)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Executes AFTER an HTTP response is received from the Express backend.
 * Checks for HTTP 401 Unauthorized errors (stale token, revoked mechanic, invalid signature).
 */
api.interceptors.response.use(
  (response) => {
    // Status 2xx: return response payload directly
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      /**
       * Token is invalid or expired:
       * Purge stale session data so subsequent calls do not reuse bad credentials.
       */
      localStorage.removeItem('rapidfix_token');
      localStorage.removeItem('rapidfix_user');
      localStorage.removeItem('rapidfix_active_booking');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
      }
      console.warn('RapidFix session expired (HTTP 401). Stored credentials cleared.');
    } else if (error.response && error.response.status === 404) {
      // If a request was deleted in database, purge stale active booking from localStorage
      const url = error.config?.url || '';
      if (url.includes('/requests/')) {
        const cached = localStorage.getItem('rapidfix_active_booking');
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            const cachedId = String(parsed._id || parsed.id || parsed.requestId || '');
            if (!cachedId || url.includes(cachedId) || url.includes('/active')) {
              localStorage.removeItem('rapidfix_active_booking');
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
              }
            }
          } catch {
            localStorage.removeItem('rapidfix_active_booking');
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
            }
          }
        }
      }
    }

    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// 4. AUTHENTICATION API NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────
export const authAPI = {
  /**
   * Exchanges a Google-signed Firebase ID Token for a RapidFix JWT session token.
   *
   * FLOW:
   * 1. User enters OTP → Firebase Client produces `firebaseToken`.
   * 2. This method sends `firebaseToken` + desired `role` ('customer' | 'mechanic') to backend.
   * 3. Backend verifies token with Firebase Admin SDK, loads/creates User in MongoDB,
   *    and returns our custom RapidFix JWT containing { userId, role, phone }.
   *
   * @param {string} firebaseToken - Cryptographic token from Firebase Phone Auth
   * @param {string} [role='customer'] - Desired role: 'customer' | 'mechanic' | 'admin'
   * @param {string|null} [fcmToken=null] - Device token for push notifications
   * @param {string|null} [phone=null] - Phone number for demo/simulated bypass
   * @returns {Promise<{success: boolean, token: string, user: Object}>}
   */
  verifyToken: async (firebaseToken, role = 'customer', fcmToken = null, phone = null) => {
    const payload = {
      firebaseToken,
      role: role === 'customer' ? 'user' : role,
    };
    if (fcmToken) payload.fcmToken = fcmToken;
    if (phone) payload.phone = phone;

    const res = await api.post('/auth/verify-token', payload);
    return res.data;
  },

  /**
   * Retrieves the current authenticated user's profile and permissions.
   * Used on app startup to validate cached session data against MongoDB.
   *
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },

  /**
   * Enterprise Administrator Login with Email and Password.
   *
   * @param {string} email - Admin email (e.g. admin@rapidfix.in)
   * @param {string} password - Master admin password
   * @returns {Promise<{success: boolean, token: string, user: Object}>}
   */
  adminLogin: async (email, password) => {
    const res = await api.post('/auth/admin-login', { email, password });
    return res.data;
  },

  /**
   * Updates customer or mechanic profile (name, email, profilePhoto).
   * Used by Customer Profile Gate modal and Account settings.
   *
   * @param {Object} data - { name, email, profilePhoto }
   * @returns {Promise<{success: boolean, message: string, user: Object}>}
   */
  updateProfile: async (data) => {
    const res = await api.patch('/auth/profile', data);
    return res.data;
  },

  /**
   * Retrieves user's saved addresses (Home, Office, Frequent spots).
   *
   * @returns {Promise<{success: boolean, addresses: Array}>}
   */
  getSavedAddresses: async () => {
    const res = await api.get('/auth/addresses');
    return res.data;
  },

  /**
   * Adds a new saved address.
   *
   * @param {Object} data - { label, address, landmark, coordinates: [lng, lat] | { lat, lng } }
   * @returns {Promise<{success: boolean, message: string, addresses: Array}>}
   */
  addSavedAddress: async (data) => {
    const res = await api.post('/auth/addresses', data);
    return res.data;
  },

  /**
   * Deletes a saved address by ID.
   *
   * @param {string} addressId
   * @returns {Promise<{success: boolean, message: string, addresses: Array}>}
   */
  deleteSavedAddress: async (addressId) => {
    const res = await api.delete(`/auth/addresses/${addressId}`);
    return res.data;
  },

  /**
   * Retrieves user's saved vehicles garage (Day 26 - Stitch Screen 7).
   *
   * @returns {Promise<{success: boolean, vehicles: Array}>}
   */
  getSavedVehicles: async () => {
    const res = await api.get('/auth/vehicles');
    return res.data;
  },

  /**
   * Adds a new vehicle to customer garage.
   *
   * @param {Object} data - { make, model, year, color, registrationNo, fuelType, isDefault }
   * @returns {Promise<{success: boolean, message: string, vehicles: Array, vehicle: Object}>}
   */
  addSavedVehicle: async (data) => {
    const res = await api.post('/auth/vehicles', data);
    return res.data;
  },

  /**
   * Designates a vehicle as the primary default in the garage.
   *
   * @param {string} vehicleId
   * @returns {Promise<{success: boolean, message: string, vehicles: Array}>}
   */
  setDefaultVehicle: async (vehicleId) => {
    const res = await api.patch(`/auth/vehicles/${vehicleId}/default`);
    return res.data;
  },

  /**
   * Removes a vehicle from the customer garage.
   *
   * @param {string} vehicleId
   * @returns {Promise<{success: boolean, message: string, vehicles: Array}>}
   */
  deleteSavedVehicle: async (vehicleId) => {
    const res = await api.delete(`/auth/vehicles/${vehicleId}`);
    return res.data;
  },

  /**
   * Personal Emergency Contacts (Sprint 5 — Day 41+)
   * Maximum 2 contacts per customer, authenticated and user-scoped.
   */
  getPersonalEmergencyContacts: async () => {
    const res = await api.get('/auth/emergency-contacts');
    return res.data;
  },

  addPersonalEmergencyContact: async (contactData) => {
    const res = await api.post('/auth/emergency-contacts', contactData);
    return res.data;
  },

  updatePersonalEmergencyContact: async (contactId, contactData) => {
    const res = await api.put(`/auth/emergency-contacts/${contactId}`, contactData);
    return res.data;
  },

  setPrimaryPersonalEmergencyContact: async (contactId) => {
    const res = await api.patch(`/auth/emergency-contacts/${contactId}/primary`);
    return res.data;
  },

  deletePersonalEmergencyContact: async (contactId) => {
    const res = await api.delete(`/auth/emergency-contacts/${contactId}`);
    return res.data;
  },

  skipEmergencyOnboarding: async () => {
    const res = await api.patch('/auth/emergency-contacts/skip-onboarding');
    return res.data;
  },
};

/**
 * Dedicated USER API NAMESPACE for Customer Assets & Garage Operations
 */
export const userAPI = {
  getVehicles: authAPI.getSavedVehicles,
  addVehicle: authAPI.addSavedVehicle,
  setDefaultVehicle: authAPI.setDefaultVehicle,
  deleteVehicle: authAPI.deleteSavedVehicle,
  getAddresses: authAPI.getSavedAddresses,
  addAddress: authAPI.addSavedAddress,
  deleteAddress: authAPI.deleteSavedAddress,
  getEmergencyContacts: authAPI.getPersonalEmergencyContacts,
  addEmergencyContact: authAPI.addPersonalEmergencyContact,
  updateEmergencyContact: authAPI.updatePersonalEmergencyContact,
  setPrimaryEmergencyContact: authAPI.setPrimaryPersonalEmergencyContact,
  deleteEmergencyContact: authAPI.deletePersonalEmergencyContact,
  skipEmergencyOnboarding: authAPI.skipEmergencyOnboarding,
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. SERVICE REQUESTS API NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────
export const requestAPI = {
  /**
   * Uploads breakdown evidence (photo, video, or voice recording) to server/uploads/
   *
   * @param {FormData} formData - FormData containing 'file'
   * @returns {Promise<{success: boolean, data: { fileUrl: string, mediaType: string, fileName: string, fileSize: number }}>}
   */
  uploadMedia: async (formData) => {
    const res = await api.post('/requests/upload-media', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  /**
   * Dispatches a new roadside breakdown service request.
   * Triggers the 5km geospatial mechanic search on backend.
   *
   * @param {Object} data - Breakdown details { issue, vehicleType, coordinates, address, estimatedFare }
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  createRequest: async (data) => {
    const res = await api.post('/requests', data);
    return res.data;
  },

  /**
   * Retrieves full details for a specific service request by ID.
   * Note: On-screen arrival PIN is filtered out by backend if caller is mechanic!
   *
   * @param {string} id - MongoDB Request _id or Reference ID
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  getRequestById: async (id) => {
    const res = await api.get(`/requests/${id}`);
    return res.data;
  },

  /**
   * Checks for any active, ongoing breakdown request for the logged-in customer/mechanic.
   * Used to restore live tracking or active repair view if page is refreshed.
   *
   * @returns {Promise<{success: boolean, data: Object|null}>}
   */
  getActiveRequest: async () => {
    const res = await api.get('/requests/active');
    return res.data;
  },

  /**
   * Transitions request lifecycle state (e.g. accepted → arrived → in_progress → completed).
   *
   * ZERO-TRUST PIN HANDSHAKE:
   * To transition status from 'arrived' to 'in_progress', the mechanic must submit
   * the 4-digit `arrivalOtp` physically given to them by the customer.
   *
   * @param {string} id - Request ID
   * @param {string} status - New lifecycle status
   * @param {string|null} [arrivalOtp=null] - 4-digit PIN required for 'in_progress'
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  updateStatus: async (id, status, arrivalOtp = null, additionalData = {}) => {
    const payload = { status, ...additionalData };
    if (arrivalOtp) {
      payload.otp = arrivalOtp;
      payload.arrivalOtp = arrivalOtp;
    }
    const res = await api.patch(`/requests/${id}/status`, payload);
    return res.data;
  },

  /**
   * Customer confirms simulated payment method (Cash or UPI) for a payment_pending request.
   *
   * @param {string} id - Request ID
   * @param {'cash' | 'upi'} paymentMethod - Chosen payment method
   * @returns {Promise<{success: boolean, message: string, request: Object}>}
   */
  confirmPayment: async (id, paymentMethod) => {
    const res = await api.patch(`/requests/${id}/confirm-payment`, { paymentMethod });
    return res.data;
  },

  /**
   * Atomically accepts a pending breakdown request for the mechanic partner (Day 33).
   *
   * @param {string} id - Request ID
   * @returns {Promise<{success: boolean, message: string, request: Object}>}
   */
  acceptRequest: async (id) => {
    const res = await api.patch(`/requests/${id}/accept`);
    return res.data;
  },

  /**
   * Declines an incoming breakdown dispatch and triggers reassignment (Day 33).
   *
   * @param {string} id - Request ID
   * @param {string} [reason='Declined by partner'] - Rejection reason
   * @returns {Promise<{success: boolean, message: string, reassigned: boolean}>}
   */
  declineRequest: async (id, reason = 'Declined by partner') => {
    const res = await api.post(`/requests/${id}/decline`, { reason });
    return res.data;
  },

  /**
   * Retrieves paginated breakdown history for the vehicle owner.
   *
   * @param {number} [page=1]
   * @param {number} [limit=10]
   * @returns {Promise<{success: boolean, data: Array, pagination: Object}>}
   */
  getUserHistory: async (page = 1, limit = 10) => {
    const res = await api.get(`/requests/user/history?page=${page}&limit=${limit}`);
    return res.data;
  },

  /**
   * Retrieves completed job history and aggregated payouts for the mechanic partner.
   *
   * @param {number} [page=1]
   * @param {number} [limit=10]
   * @returns {Promise<{success: boolean, data: Array, earnings: Object}>}
   */
  getMechanicHistory: async (page = 1, limit = 10) => {
    const res = await api.get(`/requests/mechanic/history?page=${page}&limit=${limit}`);
    return res.data;
  },

  /**
   * Adds an extra consumable part/material to the service request.
   * Requires customer approval before it affects the final bill.
   */
  addConsumablePart: async (id, { name, price }) => {
    const res = await api.post(`/requests/${id}/parts`, { name, price });
    return res.data;
  },

  /**
   * Customer approves or declines a proposed consumable part.
   */
  respondToPartApproval: async (id, partId, approved) => {
    const res = await api.patch(`/requests/${id}/parts/${partId}/approval`, { approved });
    return res.data;
  },

  /**
   * Submits multi-dimensional customer rating, review, and optional tip for a completed job (Day 35).
   * Automatically updates the mechanic's lifetime trust score and badge tier.
   *
   * @param {string} id - Request ID
   * @param {Object} ratingData - { overallRating, punctuality, workQuality, professionalism, fairPricing, comment, tip }
   * @returns {Promise<{success: boolean, message: string, rating: Object, mechanicTrustSummary: Object}>}
   */
  rateRequest: async (id, ratingData) => {
    const res = await api.post(`/requests/${id}/rate`, ratingData);
    return res.data;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. MECHANIC PARTNER API NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────
export const mechanicAPI = {
  /**
   * Updates the mechanic partner's live GPS coordinates in MongoDB.
   * Seamlessly supports (longitude, latitude), ({ lat, lng }), or ({ coordinates: [lng, lat] }).
   *
   * @param {number|Object} longitude - GPS Longitude (e.g. 77.5946) or coords object
   * @param {number} [latitude] - GPS Latitude (e.g. 12.9716)
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  updateLocation: async (longitude, latitude) => {
    let lat, lng;
    if (typeof longitude === 'object' && longitude !== null) {
      lat = longitude.lat ?? longitude.latitude ?? (Array.isArray(longitude.coordinates) ? longitude.coordinates[1] : undefined);
      lng = longitude.lng ?? longitude.longitude ?? (Array.isArray(longitude.coordinates) ? longitude.coordinates[0] : undefined);
    } else {
      lng = longitude;
      lat = latitude;
    }
    const res = await api.patch('/mechanics/location', {
      lat,
      lng,
      coordinates: [lng, lat]
    });
    return res.data;
  },

  /**
   * Toggles the mechanic partner's shift duty status between 'online' and 'offline'.
   * Backend enforces admin KYC approval before allowing 'online' status.
   *
   * @param {boolean|'online'|'offline'|Object} statusOrOnline
   * @returns {Promise<{success: boolean, isOnline: boolean, message: string}>}
   */
  toggleStatus: async (statusOrOnline) => {
    let isOnline;
    if (typeof statusOrOnline === 'boolean') {
      isOnline = statusOrOnline;
    } else if (typeof statusOrOnline === 'string') {
      isOnline = statusOrOnline.toLowerCase() === 'online';
    } else if (typeof statusOrOnline === 'object' && statusOrOnline !== null) {
      isOnline = statusOrOnline.isOnline !== undefined
        ? Boolean(statusOrOnline.isOnline)
        : (statusOrOnline.status ? statusOrOnline.status.toLowerCase() === 'online' : undefined);
    }
    const res = await api.patch('/mechanics/status', {
      isOnline,
      status: isOnline ? 'online' : 'offline',
    });
    return res.data;
  },

  /**
   * Retrieves the authenticated mechanic partner's live dashboard data, shift stats, and recent jobs.
   *
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  getDashboard: async () => {
    const res = await api.get('/mechanics/dashboard');
    return res.data;
  },

  /**
   * Retrieves a sanitized public profile for a mechanic (trust score, rating, completed jobs).
   *
   * @param {string} id - Mechanic ID
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  getProfile: async (id) => {
    const res = await api.get(`/mechanics/${id}`);
    return res.data;
  },

  /**
   * Calculates genuine road-route driving ETA and distance between mechanic coordinates
   * and customer breakdown coordinates via backend Google Directions API.
   *
   * @param {Object} params - { originLat, originLng, destLat, destLng }
   * @returns {Promise<{success: boolean, data: { durationMinutes: number, durationText: string, distanceKm: number, distanceText: string, routeSummary: string, provider: string }}>}
   */
  getRouteEta: async ({ originLat, originLng, destLat, destLng }) => {
    const res = await api.get('/mechanics/route-eta', {
      params: { originLat, originLng, destLat, destLng },
    });
    return res.data;
  },

  /**
   * Submits mechanic onboarding profile and multipart KYC documents.
   *
   * @param {FormData} formData - Multipart form data
   * @returns {Promise<{success: boolean, message: string, mechanic: Object}>}
   */
  register: async (formData) => {
    const res = await api.post('/mechanics/register', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  /**
   * Retrieves the authenticated mechanic's own profile and KYC verification status.
   *
   * @returns {Promise<{success: boolean, user: Object}>}
   */
  getKYCStatus: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },

  /**
   * Retrieves the authenticated mechanic's 7-day daily earnings bar chart,
   * performance breakdown, and weekly settlements (Day 26 - Stitch Screen 13).
   *
   * @returns {Promise<{success: boolean, data: { chart7Days: Array, performance: Object, weeklySettlements: Array }}>}
   */
  getEarningsLedger: async () => {
    const res = await api.get('/mechanics/earnings');
    return res.data;
  },

  /**
   * Retrieves certified nearby mechanics within radial distance (e.g. 5 km).
   * Calls GET /api/mechanics/nearby?lat=...&lng=...&radius=...
   * Caches results into IndexedDB and falls back to IndexedDB when offline.
   *
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @param {number} [radius=5] - Search radius in km (default 5km)
   * @param {string|null} [skill=null] - Optional skill filter
   * @returns {Promise<{success: boolean, count: number, searchRadius: number, mechanics: Array, fromCache?: boolean, cachedAt?: number, proximityKm?: number}>}
   */
  getNearbyMechanics: async (lat, lng, radius = 5, skill = null) => {
    try {
      let url = `/mechanics/nearby?lat=${lat}&lng=${lng}&radius=${radius}`;
      if (skill) url += `&skill=${encodeURIComponent(skill)}`;
      const res = await api.get(url);
      if (res.data && res.data.success && Array.isArray(res.data.mechanics)) {
        saveNearbyMechanicsCache(lat, lng, radius, res.data.mechanics, skill).catch((err) => {
          console.warn('[mechanicAPI] Background IndexedDB cache write failed:', err);
        });
      }
      return { ...res.data, fromCache: false };
    } catch (err) {
      // Only fall back to IndexedDB for genuine network/connectivity failures.
      // NEVER mask HTTP responses (401 Unauthorized, 403 Forbidden, 400 Bad Request, 404, 429, 500).
      const hasHttpResponse = Boolean(err.response);
      const isNetworkFailure = !hasHttpResponse && (
        (typeof navigator !== 'undefined' && !navigator.onLine) ||
        err.code === 'ERR_NETWORK' ||
        err.code === 'ECONNABORTED' ||
        err.message === 'Network Error' ||
        (err.request && !err.response)
      );

      if (isNetworkFailure) {
        try {
          const cached = await getNearbyMechanicsCache(lat, lng, radius, skill);
          if (cached && Array.isArray(cached.mechanics) && cached.mechanics.length > 0) {
            return {
              success: true,
              mechanics: cached.mechanics,
              count: cached.mechanics.length,
              searchRadius: radius,
              unit: 'km',
              fromCache: true,
              cachedAt: cached.cachedAt,
              proximityKm: cached.proximityKm || 0,
            };
          }
        } catch (cacheErr) {
          console.warn('[mechanicAPI] IndexedDB read fallback failed:', cacheErr);
        }
      }
      throw err;
    }
  },

  /**
   * Registers or updates the mechanic's Firebase Cloud Messaging push token in MongoDB.
   * Required for Day 42 & Day 43 push notifications.
   *
   * @param {string} fcmToken - Device registration token from Firebase Web SDK
   * @returns {Promise<{success: boolean, message: string, data?: Object}>}
   */
  updateFCMToken: async (fcmToken) => {
    const res = await api.patch('/mechanics/fcm-token', { fcmToken });
    return res.data;
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. ADMIN GOVERNANCE API NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────
export const adminAPI = {
  /**
   * Fetches high-level platform KPIs: total active dispatches, response times, revenue.
   *
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  getAnalytics: async () => {
    const res = await api.get('/admin/analytics');
    return res.data;
  },

  /**
   * Fetches pending mechanic partner onboarding applications awaiting document verification.
   *
   * @param {number} [page=1]
   * @param {number} [limit=10]
   * @returns {Promise<{success: boolean, data: Array}>}
   */
  getPendingMechanics: async (page = 1, limit = 10) => {
    const res = await api.get(`/admin/mechanics/pending?page=${page}&limit=${limit}`);
    return res.data;
  },

  /**
   * Approves or rejects a mechanic's KYC registration.
   * Supports 'approved'|'rejected'|'suspended' string, boolean isApproved, or object payload.
   *
   * @param {string} id - Mechanic document ID
   * @param {string|boolean|Object} statusOrIsApproved - Status string or boolean
   * @param {string|null} [noteOrReason=null] - Reason or administrative note
   * @returns {Promise<{success: boolean, data: Object}>}
   */
  verifyMechanic: async (id, statusOrIsApproved, noteOrReason = null) => {
    let status;
    let note = noteOrReason;

    if (typeof statusOrIsApproved === 'boolean') {
      status = statusOrIsApproved ? 'approved' : 'rejected';
    } else if (typeof statusOrIsApproved === 'object' && statusOrIsApproved !== null) {
      status = statusOrIsApproved.status || (statusOrIsApproved.isApproved ? 'approved' : 'rejected');
      note = note || statusOrIsApproved.note || statusOrIsApproved.rejectionReason;
    } else {
      status = statusOrIsApproved;
    }

    const res = await api.patch(`/admin/mechanics/${id}/verify`, {
      status,
      note,
      isApproved: status === 'approved',
      rejectionReason: note
    });
    return res.data;
  },

  /**
   * Fetches real-time roadside dispatches with filters (status, issueType, search, pagination).
   *
   * @param {Object} [params={}] - { status, issueType, search, page, limit }
   * @returns {Promise<{success: boolean, dispatches: Array, total: number, totalPages: number}>}
   */
  getDispatches: async (params = {}) => {
    const res = await api.get('/admin/dispatches', { params });
    return res.data;
  },

  /**
   * Fetches mechanics fleet roster with filters (status, duty, vehicle, skill, search, pagination).
   *
   * @param {Object} [params={}] - { status, duty, vehicle, skill, search, page, limit }
   * @returns {Promise<{success: boolean, mechanics: Array, total: number, totalPages: number}>}
   */
  getAllMechanics: async (params = {}) => {
    const res = await api.get('/admin/mechanics', { params });
    return res.data;
  },

  /**
   * Suspends or reactivates a partner account.
   *
   * @param {string} id - Mechanic document ID
   * @param {'suspend'|'reactivate'} action
   * @param {string} [reason='']
   * @returns {Promise<{success: boolean, message: string, mechanic: Object}>}
   */
  suspendMechanic: async (id, action, reason = '') => {
    const res = await api.patch(`/admin/mechanics/${id}/suspend`, { action, reason });
    return res.data;
  },

  /**
   * Fetches the platform financial ledger: GMV, platform fees, GST breakdown, and transaction log.
   *
   * @returns {Promise<{success: boolean, ledger: { summary: Object, recentTransactions: Array }}>}
   */
  getFinancials: async () => {
    const res = await api.get('/admin/financials');
    return res.data;
  },

  /**
   * Records cash settlement remittance and administrative reconciliation.
   *
   * @param {string} requestId - ServiceRequest ID
   * @param {Object} data - { amount, method, reference, notes, isVerified }
   * @returns {Promise<{success: boolean, message: string, data: Object}>}
   */
  recordSettlement: async (requestId, data) => {
    const res = await api.patch(`/admin/requests/${requestId}/settlement`, data);
    return res.data;
  },

  /**
   * Performs privileged emergency reassignment of an active roadside dispatch.
   *
   * @param {string} requestId - ServiceRequest ID
   * @param {Object} data - { targetMechanicId, reason }
   * @returns {Promise<{success: boolean, message: string, request: Object}>}
   */
  reassignDispatch: async (requestId, data) => {
    const res = await api.patch(`/admin/requests/${requestId}/reassign`, data);
    return res.data;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 8. EMERGENCY SOS API NAMESPACE (Day 41)
// ─────────────────────────────────────────────────────────────────────────────
export const emergencyAPI = {
  /**
   * Fetches authoritative emergency contacts from backend.
   * Automatically updates IndexedDB local cache and falls back to IndexedDB/statutory cache when offline.
   *
   * @returns {Promise<{success: boolean, count: number, contacts: Array, fromCache?: boolean, cachedAt?: number}>}
   */
  getEmergencyContacts: async () => {
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const cached = await getEmergencyContactsCache();
        return {
          success: true,
          count: cached.contacts.length,
          contacts: cached.contacts,
          fromCache: true,
          cachedAt: cached.cachedAt,
          isStatutoryDefault: cached.isStatutoryDefault,
        };
      }

      const res = await api.get('/emergency/contacts');
      if (res.data && res.data.success && Array.isArray(res.data.contacts)) {
        saveEmergencyContactsCache(res.data.contacts).catch((err) => {
          console.warn('[emergencyAPI] Background IndexedDB cache write failed:', err);
        });
      }
      return { ...res.data, fromCache: false };
    } catch (err) {
      console.warn('[emergencyAPI] Network fetch failed, falling back to offline cache:', err);
      const cached = await getEmergencyContactsCache();
      return {
        success: true,
        count: cached.contacts.length,
        contacts: cached.contacts,
        fromCache: true,
        cachedAt: cached.cachedAt,
        isStatutoryDefault: cached.isStatutoryDefault,
      };
    }
  }
};

export default api;
