/**
 * ============================================================================
 * FILE: client/src/components/layout/Navbar.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the GLOBAL MASTER NAVIGATION HEADER for RapidFix.
 * It is rendered persistently at the top of every screen in the application.
 *
 * KEY FEATURES IMPLEMENTED:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Official Brand Logo   → Uses /logo.svg (client/public/logo.svg)     │
 * │ 2. Live Role Indicator   → Dynamic Badge (CUSTOMER | MECHANIC | ADMIN) │
 * │ 3. Dev Role Switcher     → Instant one-click dropdown for rapid testing│
 * │ 4. Quick Nav Hub         → Direct links to Customer, Mechanic, Admin   │
 * │ 5. Statutory Pill        → Direct link to IRDAI Insurance Tax Invoice  │
 * │ 6. Responsive Drawer     → Full mobile navigation drawer for smartphones│
 * └────────────────────────────────────────────────────────────────────────┘
 *
 * DESKTOP vs MOBILE RESPONSIVENESS:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ [Logo] RapidFix     Customer | Mechanic | Admin    [Tokens] [Invoice]  │
 * └────────────────────────────────────────────────────────────────────────┘
 * On mobile viewports (width < 768px), the middle links collapse into a
 * clean hamburger menu drawer (`<X>` / `<Menu>` Lucide icons) so the screen
 * remains uncluttered on small smartphone displays.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Badge from '../ui/Badge';
import { 
  ShieldCheck, 
  Menu, 
  X, 
  Wrench, 
  User, 
  ShieldAlert, 
  Car,
  FileText,
  LogOut,
  LogIn
} from 'lucide-react';

export default function Navbar() {
  // Mobile drawer menu open/closed state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // React Router location for active link highlighting
  const location = useLocation();

  // Global Auth Context state & actions
  const { user, role, isAuthenticated, logout, switchRoleDev } = useAuth();

  // Helper function to detect active routes
  const isActive = (path) => location.pathname === path;

  return (
    <header style={styles.header}>
      <div style={styles.container}>
        
        {/* ─── 1. BRAND LOGO & PLATFORM TITLE ──────────────────────────────── */}
        <Link to="/" style={styles.brandLink}>
          <div style={styles.logoBadge}>
            <img 
              src="/logo.svg" 
              alt="RapidFix Logo" 
              style={styles.logoImg}
              onError={(e) => {
                // Graceful fallback if SVG fails to render
                e.target.style.display = 'none';
              }}
            />
          </div>
          <div style={styles.brandTextContainer}>
            <span style={styles.brandTitle}>RapidFix</span>
            <span style={styles.brandSubtitle}>Roadside Assistance</span>
          </div>
        </Link>

        {/* ─── 2. DESKTOP NAVIGATION HUB ──────────────────────────────────── */}
        <nav style={styles.desktopNav}>
          {/* Customer Journey Links */}
          <div style={styles.navGroup}>
            <span style={styles.groupLabel}>Customer</span>
            <Link 
              to="/services" 
              style={{ ...styles.navLink, ...(isActive('/services') ? styles.activeNavLink : {}) }}
            >
              Services
            </Link>
            <Link 
              to="/history" 
              style={{ ...styles.navLink, ...(isActive('/history') ? styles.activeNavLink : {}) }}
            >
              Garage
            </Link>
          </div>

          <div style={styles.divider} />

          {/* Mechanic Partner Links */}
          <div style={styles.navGroup}>
            <span style={styles.groupLabel}>Mechanic</span>
            <Link 
              to="/mechanic/dashboard" 
              style={{ ...styles.navLink, ...(isActive('/mechanic/dashboard') ? styles.activeNavLink : {}) }}
            >
              Shift
            </Link>
            <Link 
              to="/mechanic/kyc" 
              style={{ ...styles.navLink, ...(isActive('/mechanic/kyc') ? styles.activeNavLink : {}) }}
            >
              KYC
            </Link>
            <Link 
              to="/mechanic/earnings" 
              style={{ ...styles.navLink, ...(isActive('/mechanic/earnings') ? styles.activeNavLink : {}) }}
            >
              Earnings
            </Link>
          </div>

          <div style={styles.divider} />

          {/* Admin Operations Links */}
          <div style={styles.navGroup}>
            <span style={styles.groupLabel}>Admin</span>
            <Link 
              to="/admin" 
              style={{ ...styles.navLink, ...(isActive('/admin') ? styles.activeNavLink : {}) }}
            >
              KPIs
            </Link>
            <Link 
              to="/admin/kyc" 
              style={{ ...styles.navLink, ...(isActive('/admin/kyc') ? styles.activeNavLink : {}) }}
            >
              Moderation
            </Link>
            <Link 
              to="/admin/dispatches" 
              style={{ ...styles.navLink, ...(isActive('/admin/dispatches') ? styles.activeNavLink : {}) }}
            >
              Dispatches
            </Link>
          </div>
        </nav>

        {/* ─── 3. RIGHT ACTIONS & ROLE SWITCHER ────────────────────────────── */}
        <div style={styles.rightActions}>
          
          {/* Interactive Role Switcher & Live Role Badge */}
          <div style={styles.roleSwitcherWrapper}>
            <Badge 
              variant={role === 'admin' ? 'danger' : role === 'mechanic' ? 'warning' : 'info'}
              icon={role === 'admin' ? ShieldAlert : role === 'mechanic' ? Wrench : User}
              size="sm"
            >
              {role.toUpperCase()}
            </Badge>
            <select
              value={role}
              onChange={(e) => switchRoleDev(e.target.value)}
              style={styles.roleSelect}
              title="Switch role in development"
            >
              <option value="customer">Customer Mode</option>
              <option value="mechanic">Mechanic Partner</option>
              <option value="admin">Platform Admin</option>
            </select>
          </div>

          {/* Day 17 Design System Tokens Showcase Pill */}
          <Link to="/design-system" style={styles.designSystemPill} title="Day 17 Design System Tokens">
            Design Tokens
          </Link>

          {/* Statutory Tax Invoice Dossier Pill */}
          <Link to="/invoice/test-req-1" style={styles.invoicePill} title="IRDAI Tax Invoice Dossier">
            Tax Invoice
          </Link>

          {/* Session Login / Logout Action */}
          {isAuthenticated ? (
            <button onClick={logout} style={styles.authBtn} title="Log Out">
              <LogOut size={16} />
            </button>
          ) : (
            <Link to="/" style={styles.loginBtnLink} title="Login / OTP">
              <LogIn size={16} />
            </Link>
          )}

          {/* Mobile Hamburger Drawer Trigger */}
          <button 
            style={styles.mobileMenuButton} 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* ─── 4. MOBILE DRAWER MENU (Rendered on Small Viewports) ──────────── */}
      {mobileMenuOpen && (
        <div style={styles.mobileMenu}>
          <div style={styles.mobileSection}>
            <Link to="/design-system" style={{ ...styles.mobileLink, fontWeight: 700, color: 'var(--primary-600)' }} onClick={() => setMobileMenuOpen(false)}>
              ✦ Day 17: Design System Showcase
            </Link>
          </div>

          <div style={styles.mobileSection}>
            <p style={styles.mobileSectionTitle}>Vehicle Owner Experience</p>
            <Link to="/" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 1: Mobile Login & OTP
            </Link>
            <Link to="/services" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 2: Breakdown Issue Picker (+ EV)
            </Link>
            <Link to="/request/confirm" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 3: Slide-Up Breakdown Confirmation
            </Link>
            <Link to="/request/radar" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 4: 5km Sonar Radar Scan
            </Link>
            <Link to="/tracking/demo-123" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 5: Live Tracking & On-Screen PIN [4][8][2][9]
            </Link>
            <Link to="/request/demo-123/bill" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 6: Itemized Bill & 5D Trust Rating
            </Link>
            <Link to="/history" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 7: Saved Vehicles & Trip History
            </Link>
          </div>

          <div style={styles.mobileSection}>
            <p style={styles.mobileSectionTitle}>Mechanic Partner Experience</p>
            <Link to="/mechanic/kyc" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 8: Partner Onboarding & KYC Upload
            </Link>
            <Link to="/mechanic/dashboard" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 9: Shift Dashboard & Duty Toggle
            </Link>
            <Link to="/mechanic/alert" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 10: 30s Countdown Dispatch Alert
            </Link>
            <Link to="/mechanic/nav/demo-123" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 11: Turn-by-Turn GPS Navigation HUD
            </Link>
            <Link to="/mechanic/job/demo-123" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 12: In-App PIN Handshake & Repair Timer
            </Link>
            <Link to="/mechanic/earnings" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 13: 7-Day Performance & Earnings Ledger
            </Link>
          </div>

          <div style={styles.mobileSection}>
            <p style={styles.mobileSectionTitle}>Admin Governance & Ops</p>
            <Link to="/admin" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 14: Platform KPIs & Volume Chart
            </Link>
            <Link to="/admin/kyc" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 15: KYC Inspector & Moderation
            </Link>
            <Link to="/admin/dispatches" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 16: Citywide Dispatches Matrix
            </Link>
            <Link to="/invoice/INV-2026-089" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Statutory: IRDAI Insurance Reimbursement Dossier
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  header: {
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #E2E8F0',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)'
  },
  container: {
    maxWidth: '1280px',
    margin: '0 auto',
    padding: '0.65rem 1.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem'
  },
  brandLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    textDecoration: 'none'
  },
  logoBadge: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF8FF',
    border: '1px solid #E2E8F0',
    overflow: 'hidden'
  },
  logoImg: {
    width: '28px',
    height: '28px',
    objectFit: 'contain'
  },
  brandTextContainer: {
    display: 'flex',
    flexDirection: 'column'
  },
  brandTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '1.15rem',
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 1.1
  },
  brandSubtitle: {
    fontFamily: 'var(--font-body)',
    fontSize: '0.65rem',
    color: '#64748B',
    fontWeight: '500',
    letterSpacing: '0.02em'
  },
  desktopNav: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  navGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem'
  },
  groupLabel: {
    fontSize: '0.65rem',
    textTransform: 'uppercase',
    color: '#94A3B8',
    fontWeight: '700',
    letterSpacing: '0.05em',
    marginRight: '0.25rem'
  },
  navLink: {
    fontSize: '0.85rem',
    fontWeight: '500',
    color: '#475569',
    textDecoration: 'none',
    padding: '0.35rem 0.65rem',
    borderRadius: '8px',
    transition: 'all 0.15s ease'
  },
  activeNavLink: {
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    fontWeight: '600'
  },
  divider: {
    width: '1px',
    height: '22px',
    backgroundColor: '#E2E8F0'
  },
  rightActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  roleSwitcherWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#F8FAFC',
    padding: '2px 8px 2px 4px',
    borderRadius: '9999px',
    border: '1px solid #E2E8F0'
  },
  roleSelect: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#334155',
    backgroundColor: 'transparent',
    border: 'none',
    outline: 'none',
    cursor: 'pointer'
  },
  authBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#F1F5F9',
    color: '#64748B',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  loginBtnLink: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    textDecoration: 'none'
  },
  designSystemPill: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#EA580C',
    backgroundColor: '#FFF7ED',
    border: '1px solid #FED7AA',
    padding: '0.35rem 0.75rem',
    borderRadius: '9999px',
    textDecoration: 'none',
    display: 'inline-block'
  },
  invoicePill: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#059669',
    backgroundColor: '#ECFDF5',
    border: '1px solid #A7F3D0',
    padding: '0.35rem 0.75rem',
    borderRadius: '9999px',
    textDecoration: 'none',
    display: 'inline-block'
  },
  mobileMenuButton: {
    background: 'none',
    border: 'none',
    color: '#0F172A',
    cursor: 'pointer',
    padding: '0.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  mobileMenu: {
    backgroundColor: '#FFFFFF',
    borderTop: '1px solid #E2E8F0',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    maxHeight: 'calc(100vh - 70px)',
    overflowY: 'auto'
  },
  mobileSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    paddingBottom: '0.75rem',
    borderBottom: '1px solid #F1F5F9'
  },
  mobileSectionTitle: {
    fontSize: '0.75rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#94A3B8',
    letterSpacing: '0.05em',
    marginBottom: '0.25rem'
  },
  mobileLink: {
    fontSize: '0.9rem',
    color: '#334155',
    textDecoration: 'none',
    padding: '0.4rem 0',
    fontWeight: '500'
  }
};
