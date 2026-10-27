/**
 * ============================================================================
 * FILE: client/src/components/common/ProtectedRoute.jsx
 * ============================================================================
 *
 * Universal RapidFix Role-Based Access Control (RBAC) Route Guard.
 * Standardized across Customer, Mechanic Partner, and Admin Governance flows.
 *
 * FEATURES:
 * 1. Session Restoration Hydration Gate with animated Loader.
 * 2. Dedicated Login Bouncing:
 *    - Unauthenticated admin route access -> redirects to /admin/login.
 *    - Unauthenticated customer/mechanic access -> redirects to / (phone login).
 * 3. Role Normalization (handles 'user' and 'customer' aliases).
 * 4. Strict KYC Verification Gate (`requireApprovedMechanic`):
 *    - Unapproved / pending mechanics are automatically routed to /mechanic/kyc.
 * 5. Persona Bouncing (mismatched roles are gracefully redirected to their own home).
 * ============================================================================
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Loader2 } from 'lucide-react';

/**
 * ProtectedRoute Component
 *
 * @param {Object} props
 * @param {string[]} [props.allowedRoles=[]] - Whitelisted roles (e.g. ['customer', 'user'] or ['mechanic'] or ['admin'])
 * @param {boolean} [props.requireApprovedMechanic=false] - If true, requires mechanic.verificationStatus === 'approved'
 * @param {React.ReactNode} props.children - Target view component
 */
export default function ProtectedRoute({
  allowedRoles = [],
  requireApprovedMechanic = false,
  children,
}) {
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
    if (allowedRoles.includes('admin')) {
      return <Navigate to="/admin/login" state={{ from: location }} replace />;
    }
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // 3. Persona Normalization ('user' and 'customer' are equivalent)
  const normalizedUserRole = (role === 'user' ? 'customer' : role) || 'customer';
  const isAuthorized =
    allowedRoles.length === 0 ||
    allowedRoles.some((allowed) => {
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
      const isApproved = user?.verificationStatus === 'approved' || user?.isVerified === true;
      return <Navigate to={isApproved ? '/mechanic/dashboard' : '/mechanic/kyc'} replace />;
    }
    // Default vehicle owner home
    return <Navigate to="/services" replace />;
  }

  // 5. Strict Mechanic KYC Approval Gate
  if (normalizedUserRole === 'mechanic' && requireApprovedMechanic) {
    const isApproved = user?.verificationStatus === 'approved' || user?.isVerified === true;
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
    backgroundColor: 'var(--canvas)',
    padding: '32px',
    fontFamily: 'var(--font-body)',
  },
  spinner: {
    animation: 'spin 1s linear infinite',
  },
  loadingText: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#0F172A',
    margin: 0,
  },
};
