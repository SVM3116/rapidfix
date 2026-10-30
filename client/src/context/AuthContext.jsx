/**
 * ============================================================================
 * FILE: client/src/context/AuthContext.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the GLOBAL AUTHENTICATION & ROLE MANAGEMENT CONTEXT for RapidFix.
 * In React, passing user data, login functions, and role permissions down
 * through 20 different components via props ("prop drilling") creates
 * fragile, unmaintainable code.
 *
 * The React Context API acts as a centralized "Cloud State" floating above
 * the entire component tree. Any page (Customer Tracking, Mechanic Dashboard,
 * Admin Inspector, Navbar) can instantly tap into this context using `useAuth()`.
 *
 * GLOBAL STATE MANAGED HERE:
 * ┌───────────────────┬────────────────────────────────────────────────────┐
 * │ State Variable    │ Purpose & Type                                     │
 * ├───────────────────┼────────────────────────────────────────────────────┤
 * │ user              │ User document object: { id, name, phone, role... } │
 * │ token             │ RapidFix JWT string (used for Bearer auth)         │
 * │ role              │ Active persona: 'customer' | 'mechanic' | 'admin'  │
 * │ isAuthenticated   │ Boolean: true if valid token exists                │
 * │ loading           │ Boolean: true while restoring session on startup   │
 * │ error             │ String: active authentication error message (if any│
 * └───────────────────┴────────────────────────────────────────────────────┘
 *
 * AUTHENTICATION LIFECYCLE & PERSISTENCE FLOW:
 *
 * 1. APP BOOT / BROWSER REFRESH:
 *    ┌──────────────────────────┐
 *    │ React mounts AuthProvider │
 *    └────────────┬─────────────┘
 *                 │
 *                 ▼
 *    ┌──────────────────────────────────────────┐
 *    │ Read `rapidfix_token` from localStorage  │
 *    └────────────┬─────────────────────────────┘
 *                 ├── (Found) ──► Load user, set isAuthenticated=true
 *                 │               Silently verify with backend GET /api/auth/me
 *                 │
 *                 └── (None)  ──► Set user=null, isAuthenticated=false
 *                                 Finish loading → Render App
 *
 * 2. USER LOGIN:
 *    User enters OTP → Backend returns JWT → `login(userData, jwtToken)` called
 *    → Saves to State AND localStorage → App re-renders with new permissions.
 *
 * 3. USER LOGOUT:
 *    User clicks Logout → `logout()` called → Clears localStorage
 *    → Resets State → Redirects to Login (`/`).
 *
 * 4. DEVELOPMENT ROLE SWITCHER:
 *    `switchRoleDev('mechanic')` allows developers and project evaluators
 *    to preview different roles with zero friction without creating 3 separate
 *    test accounts.
 * ============================================================================
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import { clearPersonalEmergencyContactsCache } from '../services/offline';

// Create the React Context container
const AuthContext = createContext(null);

/**
 * AuthProvider Component:
 * Wraps the entire application tree in App.jsx so all routes have access to authentication.
 */
export const AuthProvider = ({ children }) => {
  // ───────────────────────────────────────────────────────────────────────────
  // STATE DEFINITIONS
  // ───────────────────────────────────────────────────────────────────────────
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [role, setRole] = useState('customer'); // Default persona is Customer
  const [loading, setLoading] = useState(true); // True during initial localStorage hydration
  const [error, setError] = useState(null);

  // ───────────────────────────────────────────────────────────────────────────
  // INITIAL SESSION HYDRATION (Runs once on app boot)
  // ───────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Read persisted credentials from browser storage
        const savedToken = localStorage.getItem('rapidfix_token');
        const savedUserStr = localStorage.getItem('rapidfix_user');

        if (savedToken && savedUserStr) {
          const parsedUser = JSON.parse(savedUserStr);
          setToken(savedToken);
          setUser(parsedUser);
          setRole(parsedUser.role || 'customer');

          // Initialize shared socket with valid restored token
          connectSocket(savedToken);

          /**
           * Silent Background Verification:
           * Even though localStorage had data, check with the backend
           * to ensure the user wasn't banned, deleted, or role-modified.
           */
          if (typeof navigator === 'undefined' || navigator.onLine) {
            try {
              const profileRes = await authAPI.getMe();
            const fetchedUser = profileRes.user || profileRes.data;
            if (profileRes.success && fetchedUser) {
              setUser(fetchedUser);
              setRole(fetchedUser.role || 'customer');
              localStorage.setItem('rapidfix_user', JSON.stringify(fetchedUser));
            }
          } catch {
            // If server is unreachable (offline roadside), retain cached credentials
            console.warn('Silent auth validation offline. Using cached session.');
          }
          }
        }
      } catch (err) {
        console.error('Failed to restore authentication session from storage:', err);
        localStorage.removeItem('rapidfix_token');
        localStorage.removeItem('rapidfix_user');
        disconnectSocket();
      } finally {
        // Mark initialization complete so Route Guards can proceed
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // ───────────────────────────────────────────────────────────────────────────
  // AUTHENTICATION ACTIONS
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Commits an authenticated session to state and localStorage.
   * Called by the Login screen after backend verifies the Firebase Phone OTP.
   *
   * @param {Object} userData - User record from MongoDB ({ _id, phone, role, name })
   * @param {string} jwtToken - RapidFix JWT Bearer token signed by backend
   */
  const login = (userData, jwtToken) => {
    setUser(userData);
    setToken(jwtToken);
    const assignedRole = userData.role || 'customer';
    setRole(assignedRole);
    setError(null);

    // Persist across browser tab refreshes
    localStorage.setItem('rapidfix_token', jwtToken);
    localStorage.setItem('rapidfix_user', JSON.stringify(userData));

    // Connect authenticated Socket.IO singleton with new credentials
    connectSocket(jwtToken);

    // Reset session dismissal flags on new login so onboarding triggers properly
    sessionStorage.removeItem('rapidfix_profile_gate_dismissed');
    sessionStorage.removeItem('rapidfix_location_prompted_once');
  };

  /**
   * Terminates active session and purges sensitive tokens from the browser.
   */
  const logout = () => {
    setUser(null);
    setToken(null);
    setRole('customer');
    setError(null);

    // Disconnect and purge socket session
    disconnectSocket();

    // Purge tokens and stale active booking & dismissal flags from local and session storage
    localStorage.removeItem('rapidfix_token');
    localStorage.removeItem('rapidfix_user');
    localStorage.removeItem('rapidfix_active_booking');
    localStorage.removeItem('rapidfix_partner_fcm_token');
    sessionStorage.removeItem('rapidfix_dismiss_fcm_banner');
    sessionStorage.removeItem('rapidfix_profile_gate_dismissed');
    sessionStorage.removeItem('rapidfix_location_prompted_once');
    sessionStorage.removeItem('rapidfix_breakdown_draft');

    // Purge user-scoped personal emergency contacts cache from IndexedDB
    clearPersonalEmergencyContactsCache();
  };

  /**
   * Development Role Switcher:
   * Enables immediate persona switching during university demo & evaluator reviews.
   * E.g. Toggling from 'customer' to 'mechanic' or 'admin' without logging out.
   *
   * @param {'customer'|'mechanic'|'admin'} newRole
   */
  const switchRoleDev = (newRole) => {
    setRole(newRole);
    clearPersonalEmergencyContactsCache();
    if (user) {
      const updatedUser = { ...user, role: newRole };
      setUser(updatedUser);
      localStorage.setItem('rapidfix_user', JSON.stringify(updatedUser));
    }
  };

  /**
   * Updates partial user profile fields (e.g. updating vehicle model, changing profile name).
   *
   * @param {Object} partialData - Key-value pairs to merge into existing user state
   */
  const updateUser = useCallback((partialData) => {
    setUser((prev) => {
      const updated = { ...prev, ...partialData };
      localStorage.setItem('rapidfix_user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  /**
   * Persists profile updates to MongoDB via PATCH /api/auth/profile
   * and synchronizes local authentication state.
   */
  const updateUserProfile = async (profileData) => {
    try {
      const res = await authAPI.updateProfile(profileData);
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('rapidfix_user', JSON.stringify(res.user));
        return { success: true, user: res.user };
      }
      return { success: false, message: res.message || 'Failed to update profile' };
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to update profile';
      return { success: false, message: errMsg };
    }
  };

  // The shared context value accessible by useAuth() everywhere
  const value = {
    user,
    token,
    role,
    isAuthenticated: !!token,
    isProfileIncomplete: !!(user && (!user.name || user.name.trim() === '' || user.name === 'Vehicle Owner' || !user.email)),
    loading,
    error,
    login,
    logout,
    switchRoleDev,
    updateUser,
    updateUserProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Custom React Hook: `useAuth()`
 * Convenience hook that wraps `useContext(AuthContext)`.
 * Throws an explicit error if called outside an `<AuthProvider>` to catch developer bugs early.
 *
 * USAGE:
 * ```javascript
 * import { useAuth } from '../context/AuthContext';
 *
 * function MyComponent() {
 *   const { user, role, isAuthenticated, logout } = useAuth();
 *   ...
 * }
 * ```
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('FATAL: useAuth() was called outside of an <AuthProvider>. Check your App.jsx tree.');
  }
  return context;
};

export default AuthContext;
