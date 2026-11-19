/**
 * ============================================================================
 * FILE: client/src/services/firebase.js
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the CLIENT-SIDE FIREBASE PHONE AUTHENTICATION SERVICE.
 * It initializes the Google Firebase Web SDK on the user's browser,
 * manages the invisible Google reCAPTCHA bot-protection container,
 * dispatches cellular SMS OTPs to Indian mobile numbers (+91),
 * and verifies entered OTPs to acquire Google-signed Firebase ID Tokens.
 *
 * REAL-WORLD ANALOGY (Uber / Ola / Swiggy Login):
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Driver enters phone number on mobile app                           │
 * │ 2. Invisible Google reCAPTCHA verifies driver is human (no puzzles)    │
 * │ 3. Google telecom gateway dispatches 6-digit SMS OTP                  │
 * │ 4. Driver enters 6 digits → Google confirms validity                   │
 * │ 5. Google issues a tamper-proof cryptographic token (Firebase ID Token)│
 * └────────────────────────────────────────────────────────────────────────┘
 *
 * WHY TWO SEPARATE AUTH STEPS? (Firebase Client vs RapidFix Backend):
 * ┌─────────────────────────┬──────────────────────────────────────────────┐
 * │ Component               │ Responsibility                               │
 * ├─────────────────────────┼──────────────────────────────────────────────┤
 * │ Firebase Web SDK (Here) │ Verifies physical possession of phone number │
 * │                         │ Produces: Google Firebase ID Token           │
 * ├─────────────────────────┼──────────────────────────────────────────────┤
 * │ RapidFix Express Backend│ Verifies Google signature, assigns user role │
 * │ (POST /api/auth/verify) │ (Customer vs Mechanic vs Admin), queries DB  │
 * │                         │ Produces: RapidFix JWT Session Token         │
 * └─────────────────────────┴──────────────────────────────────────────────┘
 *
 * FUNCTIONS IN THIS FILE:
 * 1. setupRecaptcha(containerId) - Configures invisible reCAPTCHA verifier
 * 2. sendPhoneOtp(phone, verifier)- Dispatches 6-digit SMS OTP via Google
 * 3. verifyPhoneOtp(result, otp) - Validates code and retrieves ID token
 * ============================================================================
 */

import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber
} from 'firebase/auth';
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported
} from 'firebase/messaging';

// ─────────────────────────────────────────────────────────────────────────────
// 1. FIREBASE CLIENT CONFIGURATION
// ─────────────────────────────────────────────────────────────────────────────
/**
 * In Vite, environment variables exposed to the browser must be prefixed with `VITE_`.
 * We provide safe development fallbacks matching our project `rapidfix-efafd`
 * so the application boots gracefully even if .env variables are pending.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBiODH6omEqIVqe758bHnEDgymfJ3RZQEM',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'rapidfix-efafd.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'rapidfix-efafd',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'rapidfix-efafd.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '217654167597',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:217654167597:web:896c4644ff2c4a7a8690a4'
};

/**
 * Singleton Firebase App Initialization:
 * In React Hot Module Replacement (HMR), re-evaluating initializeApp()
 * throws an error if already initialized. We check `getApps().length` first.
 */
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

/**
 * Cached singleton Firebase Auth instance.
 * Initialized lazily on first invocation of getFirebaseAuth() to eliminate
 * premature Google Identity Toolkit network requests and iframe injection
 * on initial landing page visits.
 */
let authInstance = null;

export const getFirebaseAuth = () => {
  if (typeof window === 'undefined') return null;
  if (!authInstance) {
    authInstance = getAuth(app);
  }
  return authInstance;
};

/**
 * Backward-compatible proxy for direct SDK operations.
 * Evaluates the singleton instance on property access rather than at module load time.
 */
export const auth = typeof Proxy !== 'undefined'
  ? new Proxy({}, {
      get: (_target, prop) => {
        const instance = getFirebaseAuth();
        if (!instance) return undefined;
        const val = instance[prop];
        return typeof val === 'function' ? val.bind(instance) : val;
      }
    })
  : null;

// ─────────────────────────────────────────────────────────────────────────────
// 2. INVISIBLE GOOGLE reCAPTCHA VERIFIER
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Initializes and binds Google's Invisible reCAPTCHA to a DOM container.
 *
 * WHY INVISIBLE reCAPTCHA?
 * Standard CAPTCHAs require users to click fire hydrants or crosswalks.
 * Roadside emergency breakdown victims are stressed on the highway.
 * Google's Invisible reCAPTCHA scores user interactions passively in the
 * background (mouse telemetry, touch latency) without showing any UI puzzles,
 * completely blocking automated SMS toll-fraud bot attacks.
 *
 * @param {string} containerId - DOM ID where reCAPTCHA widget binds (default: 'recaptcha-container')
 * @returns {RecaptchaVerifier|null}
 */
export const setupRecaptcha = (containerId = 'recaptcha-container') => {
  // Guard against server-side rendering or non-browser environments
  if (typeof window === 'undefined') return null;

  // Clear pre-existing verifier to prevent duplicate widget DOM rendering on page re-renders
  if (window.recaptchaVerifier) {
    try {
      window.recaptchaVerifier.clear();
    } catch (clearErr) {
      console.warn('Silent cleanup of stale reCAPTCHA verifier:', clearErr);
    }
  }

  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) {
    console.error('Firebase Auth unavailable for reCAPTCHA initialization');
    return null;
  }

  /**
   * Instantiate Google RecaptchaVerifier:
   * - size: 'invisible' means zero visual friction for human drivers
   * - callback: automatically triggered once bot-check passes
   * - expired-callback: handles token timeout if user leaves screen idle
   */
  window.recaptchaVerifier = new RecaptchaVerifier(firebaseAuth, containerId, {
    size: 'invisible',
    callback: () => {
      // Bot verification succeeded; proceed with SMS dispatch
    },
    'expired-callback': () => {
      console.warn('reCAPTCHA security token expired. Resetting verifier.');
    }
  });

  return window.recaptchaVerifier;
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. SEND PHONE OTP DISPATCHER
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Normalizes an Indian phone number and dispatches a 6-digit SMS OTP via Firebase.
 *
 * TELECOM NUMBER SANITIZATION:
 * Indian mobile numbers must be in E.164 format (+91 followed by 10 digits).
 * Users often type: "9876543210", "09876543210", or "+91 98765-43210".
 * This function strips whitespace, dashes, and country prefixes to guarantee
 * a standardized `+91XXXXXXXXXX` string before communicating with telecom towers.
 *
 * @param {string} rawPhoneNumber - Raw phone number entered by user in UI
 * @param {RecaptchaVerifier} [appVerifier] - Optional explicit verifier instance
 * @returns {Promise<{success: boolean, confirmationResult?: Object, phone?: string, error?: string}>}
 */
export const sendPhoneOtp = async (rawPhoneNumber, appVerifier = null) => {
  try {
    const firebaseAuth = getFirebaseAuth();
    if (!firebaseAuth) {
      throw new Error('Firebase Auth failed to initialize.');
    }

    // Acquire active verifier or create a fresh invisible container
    const verifier = appVerifier || window.recaptchaVerifier || setupRecaptcha();
    if (!verifier) {
      throw new Error('Failed to initialize reCAPTCHA security verifier.');
    }

    // Strip all non-numeric characters
    const digitsOnly = String(rawPhoneNumber).replace(/\D/g, '');

    // Format strictly to Indian international E.164 standard
    let formattedPhone;
    if (digitsOnly.startsWith('91') && digitsOnly.length === 12) {
      formattedPhone = `+${digitsOnly}`;
    } else {
      // Take the last 10 digits and prefix +91
      const last10 = digitsOnly.slice(-10);
      if (last10.length !== 10) {
        throw new Error('Please enter a valid 10-digit Indian mobile number.');
      }
      formattedPhone = `+91${last10}`;
    }

    /**
     * Dispatch OTP via Google Firebase Telecom Gateways:
     * Returns a confirmationResult object containing the internal verification ID
     * needed in Step 4 to match the 6 digits the user types.
     */
    const confirmationResult = await signInWithPhoneNumber(firebaseAuth, formattedPhone, verifier);

    return {
      success: true,
      confirmationResult,
      phone: formattedPhone
    };
  } catch (error) {
    console.error('Firebase sendPhoneOtp error:', error);
    return {
      success: false,
      error: error.message || 'Failed to dispatch SMS OTP. Please check mobile number.'
    };
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. VERIFY OTP CODE & EXTRACT ID TOKEN
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Validates the 6-digit code entered by the user against Google's verification session.
 * On success, extracts the signed Firebase ID Token to send to our backend.
 *
 * @param {Object} confirmationResult - Result object returned from sendPhoneOtp()
 * @param {string} otpCode - 6-digit numeric OTP string entered by user
 * @returns {Promise<{success: boolean, idToken?: string, user?: Object, error?: string}>}
 */
export const verifyPhoneOtp = async (confirmationResult, otpCode) => {
  try {
    // Guard against expired or missing session
    if (!confirmationResult || typeof confirmationResult.confirm !== 'function') {
      throw new Error('No active OTP session found. Please request a new code.');
    }

    // Guard against incomplete OTP
    const cleanOtp = String(otpCode).trim();
    if (cleanOtp.length !== 6) {
      throw new Error('Please enter the full 6-digit verification code.');
    }

    /**
     * Confirm code with Google Auth servers:
     * If valid, Google produces a UserCredential object containing the user's
     * authenticated Firebase UID and identity tokens.
     */
    const userCredential = await confirmationResult.confirm(cleanOtp);

    /**
     * Extract Firebase ID Token (JWT signed by Google's private key):
     * Our Express backend will verify this token using Firebase Admin SDK
     * in `POST /api/auth/verify-token`.
     */
    const idToken = await userCredential.user.getIdToken();

    return {
      success: true,
      user: userCredential.user,
      idToken
    };
  } catch (error) {
    console.error('Firebase verifyPhoneOtp error:', error);
    return {
      success: false,
      error: error.message || 'Invalid or expired OTP code. Please try again.'
    };
  }
};

/**
 * Maps raw Firebase Authentication error codes to user-friendly status explanations.
 * Prevents technical jargon from leaking while giving actionable guidance.
 *
 * @param {Error|string} error - Firebase error instance, message, or code
 * @returns {string} Sanitized, user-friendly error string
 */
export const formatFirebaseError = (error) => {
  if (!error) return 'An unexpected authentication error occurred. Please try again.';
  const code = typeof error === 'string' ? error : (error.code || error.message || '');

  if (code.includes('auth/invalid-phone-number')) {
    return 'Please enter a valid 10-digit Indian mobile number (+91).';
  }
  if (code.includes('auth/quota-exceeded')) {
    return 'SMS verification quota exceeded for today. Please contact support or try again later.';
  }
  if (code.includes('auth/too-many-requests')) {
    return 'Too many authentication attempts from this device. Please wait a few minutes before retrying.';
  }
  if (code.includes('auth/captcha-check-failed') || code.includes('auth/missing-recaptcha-token') || code.includes('auth/recaptcha-not-enabled')) {
    return 'Security verification (reCAPTCHA) failed. Please refresh the page and try again.';
  }
  if (code.includes('auth/unauthorized-domain')) {
    return 'This domain is not authorized for phone authentication. Please use the official RapidFix domain.';
  }
  if (code.includes('auth/operation-not-allowed')) {
    return 'Phone authentication is currently unavailable. Please contact support.';
  }
  if (code.includes('auth/invalid-verification-code')) {
    return 'Incorrect 6-digit verification code. Please check your SMS and try again.';
  }
  if (code.includes('auth/code-expired') || code.includes('auth/session-expired')) {
    return 'Verification code has expired. Please request a new OTP.';
  }
  if (code.includes('auth/network-request-failed')) {
    return 'Network connection issue. Please check your internet connectivity and try again.';
  }

  if (typeof error === 'string') return error;
  return error.message || 'Authentication failed. Please verify your details and try again.';
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. FIREBASE CLOUD MESSAGING (FCM) SERVICES (Day 42 + Day 43)
// ─────────────────────────────────────────────────────────────────────────────

let messagingInstance = null;

/**
 * Checks if Firebase Cloud Messaging is supported in the current environment
 * (guards against unsupported browsers, private windows, or insecure origins).
 * @returns {Promise<boolean>}
 */
export const isMessagingSupported = async () => {
  try {
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      return false;
    }
    return await isSupported();
  } catch {
    return false;
  }
};

/**
 * Initializes and caches the Firebase Messaging instance if supported.
 * @returns {Promise<Object|null>}
 */
export const getMessagingInstance = async () => {
  if (messagingInstance) return messagingInstance;
  const supported = await isMessagingSupported();
  if (!supported) return null;

  try {
    messagingInstance = getMessaging(app);
    return messagingInstance;
  } catch (err) {
    console.warn('[FCM] Failed to initialize Firebase Messaging:', err);
    return null;
  }
};

/**
 * Requests browser push notification permission from the user.
 * @returns {Promise<{supported: boolean, permission: NotificationPermission}>}
 */
export const requestNotificationPermission = async () => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { supported: false, permission: 'denied' };
  }

  try {
    const permission = await Notification.requestPermission();
    return {
      supported: true,
      permission,
    };
  } catch (err) {
    console.warn('[FCM] Error requesting notification permission:', err);
    return {
      supported: true,
      permission: Notification.permission || 'denied',
    };
  }
};

/**
 * Retrieves the device FCM registration token.
 *
 * @param {ServiceWorkerRegistration} [serviceWorkerRegistration] - Optional custom SW registration
 * @returns {Promise<{success: boolean, token?: string, error?: string}>}
 */
export const getFCMToken = async (serviceWorkerRegistration = null) => {
  try {
    const supported = await isMessagingSupported();
    if (!supported) {
      return { success: false, error: 'Web push notifications are not supported in this browser.' };
    }

    if (Notification.permission !== 'granted') {
      return { success: false, error: 'Notification permission has not been granted.' };
    }

    const messaging = await getMessagingInstance();
    if (!messaging) {
      return { success: false, error: 'Firebase messaging instance unavailable.' };
    }

    const tokenOptions = {};
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (vapidKey && typeof vapidKey === 'string' && vapidKey.trim()) {
      tokenOptions.vapidKey = vapidKey.trim();
    }

    // Attach to active PWA Service Worker to guarantee single-worker architecture
    let swReg = serviceWorkerRegistration;
    if (!swReg && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        swReg = await navigator.serviceWorker.ready;
      } catch (swErr) {
        console.warn('[FCM] navigator.serviceWorker.ready lookup note:', swErr);
      }
    }

    if (swReg) {
      tokenOptions.serviceWorkerRegistration = swReg;
    }

    const token = await getToken(messaging, tokenOptions);
    if (!token) {
      return { success: false, error: 'No FCM registration token returned from Firebase SDK.' };
    }

    return {
      success: true,
      token,
    };
  } catch (error) {
    console.warn('[FCM] getFCMToken error:', error);
    return {
      success: false,
      error: error.message || 'Failed to acquire FCM token.',
    };
  }
};

/**
 * Subscribes to foreground push notifications (received when RapidFix tab is active).
 *
 * @param {Function} callback - Function called with message payload
 * @returns {Promise<Function|null>} Unsubscribe function
 */
export const onForegroundMessage = async (callback) => {
  try {
    const messaging = await getMessagingInstance();
    if (!messaging) return null;
    return onMessage(messaging, (payload) => {
      console.log('[FCM] Foreground push received:', payload);
      if (typeof callback === 'function') {
        callback(payload);
      }
    });
  } catch (err) {
    console.warn('[FCM] onForegroundMessage subscription failed:', err);
    return null;
  }
};

export default app;
