/**
 * ============================================================================
 * FILE: client/src/components/common/ProtectedRoute.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the ROLE-BASED ACCESS CONTROL (RBAC) ROUTE GUARD for React Router.
 * It sits like a security checkpoint in front of private pages.
 *
 * WHY IS THIS COMPONENT CRITICAL?
 * Without route guards, anyone could manually type:
 * `http://localhost:8080/admin` or `http://localhost:8080/mechanic/dashboard`
 * and view private internal dashboards without authenticating or possessing
 * the proper role.
 *
 * HOW IT WORKS (DECISION TREE):
 * ┌────────────────────────────────────────────────────────┐
 * │ User navigates to a protected route (e.g. /mechanic/*) │
 * └───────────────────────────┬────────────────────────────┘
 *                             │
 *                             ▼
 *               ┌──────────────────────────┐
 *               │ Is session still loading │
 *               │   from localStorage?     │
 *               └─────────────┬────────────┘
 *                    YES ─────┴───── NO
 *                     │              │
 *                     ▼              ▼
 *             [Show Loading]  ┌──────────────────────────┐
 *             [Pulse Beacon]  │ Is user authenticated?   │
 *                             └──────────────┬───────────┘
 *                                  NO ───────┴────── YES
 *                                  │                  │
 *                                  ▼                  ▼
 *                            [Redirect to /]   ┌──────────────────────────┐
 *                            [Save return URL] │ Does user role match     │
 *                                              │ `allowedRoles` list?     │
 *                                              └──────────────┬───────────┘
 *                                                   NO ───────┴────── YES
 *                                                   │                  │
 *                                                   ▼                  ▼
 *                                          [Redirect to Home]    [RENDER PAGE!]
 *                                          [/services or /admin]
 *
 * USAGE IN App.jsx:
 * ```jsx
 * <Route
 *   path="/mechanic/dashboard"
 *   element={
 *     <ProtectedRoute allowedRoles={['mechanic']}>
 *       <DashboardPage />
 *     </ProtectedRoute>
 *   }
 * />
 * ```
 * ============================================================================
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PulseDot from '../ui/PulseDot';

/**
 * ProtectedRoute Guard
 *
 * @param {Object} props
 * @param {string[]} [props.allowedRoles=[]] - Whitelist of permitted roles (e.g. ['mechanic', 'admin']). Empty array permits any logged-in user.
 * @param {React.ReactNode} props.children - Target view component to render on successful authorization
 * @returns {React.ReactElement}
 */
export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  // ───────────────────────────────────────────────────────────────────────────
  // 1. SESSION RESTORATION LOADING STATE
  // ───────────────────────────────────────────────────────────────────────────
  /**
   * On initial page load or F5 refresh, AuthContext takes 50-100ms to parse
   * localStorage and verify tokens. Showing a brief ambient spinner prevents
   * "flicker" where an authorized user gets prematurely redirected to login.
   */
  if (loading) {
    return (
      <div style={styles.loadingWrapper}>
        <PulseDot color="amber" size="lg" />
        <p style={styles.loadingText}>Securing Session...</p>
        <span style={styles.loadingSubtext}>Verifying cryptographic access token</span>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 2. UNAUTHENTICATED GUARD
  // ───────────────────────────────────────────────────────────────────────────
  /**
   * If user has no valid token, redirect them to the Login screen (`/`).
   * We pass `state: { from: location }` so after successful login,
   * the login controller can automatically bounce them back to the exact page
   * they were trying to access.
   */
  if (!isAuthenticated) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 3. ROLE-BASED ACCESS CONTROL (RBAC) GUARD
  // ───────────────────────────────────────────────────────────────────────────
  /**
   * If this specific route requires higher privileges (e.g. 'mechanic' or 'admin')
   * and the current user's role is not in the whitelist, gracefully redirect
   * them to their own authorized home page rather than crashing with an unhandled error.
   */
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    console.warn(`Access Denied: Route requires [${allowedRoles.join(', ')}], but current role is '${role}'`);

    // Intelligent redirection based on user's legitimate role
    if (role === 'customer' || role === 'user') {
      return <Navigate to="/services" replace />;
    } else if (role === 'mechanic') {
      return <Navigate to="/mechanic/dashboard" replace />;
    } else if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    }

    return <Navigate to="/" replace />;
  }

  // User is authenticated and authorized: render the private child view
  return children;
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES (Clean Ambient Layout)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  loadingWrapper: {
    minHeight: '65vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    backgroundColor: 'var(--bg-page)',
    padding: '32px'
  },
  loadingText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '15px',
    fontWeight: 700,
    color: 'var(--slate-800)',
    margin: 0
  },
  loadingSubtext: {
    fontFamily: 'var(--font-body)',
    fontSize: '12px',
    color: 'var(--slate-400)',
    margin: 0
  }
};
