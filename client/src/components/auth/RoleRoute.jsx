/**
 * ============================================================================
 * FILE: client/src/components/auth/RoleRoute.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the STRICT ROLE-BASED ACCESS CONTROL (RBAC) ROUTE GUARD for RapidFix.
 * It intercepts every page navigation attempt and enforces strict isolation:
 *
 * 1. Unauthenticated Users:
 *    - Accessing /admin/*       -> Redirected to /admin/login (Admin Email Portal)
 *    - Accessing Customer/Mech  -> Redirected to / (Public Phone OTP Login)
 *
 * 2. Vehicle Owner (Customer / User):
 *    - Strictly allowed ONLY on customer booking, tracking, and history routes.
 *    - Attempting /mechanic/* or /admin/* -> Instantly redirected back to /services.
 *
 * 3. Mechanic Partner:
 *    - Strictly allowed ONLY on mechanic duty, radar alert, job, and earnings routes.
 *    - Attempting customer booking or /admin/* -> Instantly redirected back to /mechanic/dashboard.
 *
 * 4. Platform Administrator:
 *    - Strictly allowed ONLY on admin KPIs, KYC inspector, and dispatch map routes.
 *    - Attempting customer booking or mechanic jobs -> Instantly redirected back to /admin.
 * ============================================================================
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, Loader2 } from 'lucide-react';

/**
 * @param {Object} props
 * @param {string[]} props.allowedRoles - e.g. ['customer', 'user'] or ['mechanic'] or ['admin']
 * @param {React.ReactNode} props.children - Target component to render if authorized
 */
export default function RoleRoute({ allowedRoles = [], requireApprovedMechanic = false, children }) {
  const { user, role, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // 1. Session Hydration Gate
  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <Loader2 size={36} color="var(--primary)" style={styles.spinner} />
        <p style={styles.loadingText}>Securing RapidFix session...</p>
      </div>
    );
  }

  // 2. Unauthenticated Gate
  if (!isAuthenticated || !user) {
    // If the user was trying to access an administrative screen, send to dedicated Admin login
    if (allowedRoles.includes('admin')) {
      return <Navigate to="/admin/login" state={{ from: location }} replace />;
    }
    // Otherwise send to consumer phone login
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // 3. Normalize persona ('user' and 'customer' are equivalent)
  const normalizedUserRole = (role === 'user' ? 'customer' : role) || 'customer';
  const isAuthorized = allowedRoles.some((allowed) => {
    if (allowed === 'customer' || allowed === 'user') {
      return normalizedUserRole === 'customer';
    }
    return allowed === normalizedUserRole;
  });

  // 4. Role Authorization Check: Redirect mismatched roles to their authorized home
  if (!isAuthorized) {
    if (normalizedUserRole === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    if (normalizedUserRole === 'mechanic') {
      const isApproved = user?.verificationStatus === 'approved';
      return <Navigate to={isApproved ? "/mechanic/dashboard" : "/mechanic/kyc"} replace />;
    }
    // Default vehicle owner home
    return <Navigate to="/services" replace />;
  }

  // 5. Strict Mechanic KYC Approval Gate:
  // If route specifically requires an approved mechanic (e.g., live shift dashboard, radar dispatches),
  // unregistered or pending mechanics are strictly routed to /mechanic/kyc.
  if (normalizedUserRole === 'mechanic' && requireApprovedMechanic) {
    const isApproved = user?.verificationStatus === 'approved';
    if (!isApproved) {
      return <Navigate to="/mechanic/kyc" replace />;
    }
  }

  // 6. Authorized: Render target screen
  return children;
}

const styles = {
  loadingContainer: {
    minHeight: '70vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    backgroundColor: '#F8FAFC',
  },
  spinner: {
    animation: 'spin 1s linear infinite',
  },
  loadingText: {
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#64748B',
    letterSpacing: '0.02em',
  },
};
