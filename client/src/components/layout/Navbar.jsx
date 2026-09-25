import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  ShieldCheck, 
  Menu, 
  X, 
  Wrench, 
  User, 
  ShieldAlert, 
  ChevronDown,
  Car,
  Bell
} from 'lucide-react';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const location = useLocation();

  // Helper to highlight active links
  const isActive = (path) => location.pathname === path;

  return (
    <header style={styles.header}>
      <div style={styles.container}>
        {/* Brand Logo & Name */}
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

        {/* Desktop Quick Nav Hub */}
        <nav style={styles.desktopNav}>
          {/* Customer Links */}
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
            <Link 
              to="/tracking/test-req-1" 
              style={{ ...styles.navLink, ...(isActive('/tracking/test-req-1') ? styles.activeNavLink : {}) }}
            >
              Live Tracking
            </Link>
          </div>

          <div style={styles.divider} />

          {/* Mechanic Links */}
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

          {/* Admin Links */}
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

        {/* Right Action Icons & Mobile Toggle */}
        <div style={styles.rightActions}>
          <Link to="/design-system" style={styles.designSystemPill} title="Day 17 Design System Tokens">
            Design Tokens
          </Link>
          <Link to="/invoice/test-req-1" style={styles.invoicePill} title="IRDAI Tax Invoice Dossier">
            Tax Invoice
          </Link>
          <button 
            style={styles.mobileMenuButton} 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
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
              Screen 4: Finding Nearby Radar (5 km)
            </Link>
            <Link to="/tracking/test-req-1" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 5: Customer Live Tracking & PIN Handshake
            </Link>
            <Link to="/request/test-req-1/bill" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 6: Itemized Bill & 5D Rating
            </Link>
            <Link to="/history" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 7: Customer Garage & History
            </Link>
          </div>

          <div style={styles.mobileSection}>
            <p style={styles.mobileSectionTitle}>Mechanic Partner Experience</p>
            <Link to="/mechanic/kyc" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 8: Mechanic Onboarding & KYC
            </Link>
            <Link to="/mechanic/dashboard" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 9: Shift Dashboard & Duty Toggle
            </Link>
            <Link to="/mechanic/alert" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 10: 30-Second Emergency Dispatch Modal
            </Link>
            <Link to="/mechanic/nav/test-req-1" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 11: Turn-by-Turn Navigation HUD
            </Link>
            <Link to="/mechanic/job/test-req-1" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 12: Handshake PIN & Repair Stopwatch
            </Link>
            <Link to="/mechanic/earnings" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 13: Mechanic Earnings & Performance
            </Link>
          </div>

          <div style={styles.mobileSection}>
            <p style={styles.mobileSectionTitle}>Admin Governance & Ops</p>
            <Link to="/admin" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 14: Platform Overview & Live KPIs
            </Link>
            <Link to="/admin/kyc" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 15: KYC Moderation & Forensic Zoom
            </Link>
            <Link to="/admin/dispatches" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Screen 16: Live Citywide Dispatches Matrix
            </Link>
            <Link to="/invoice/test-req-1" style={styles.mobileLink} onClick={() => setMobileMenuOpen(false)}>
              Statutory: Printable IRDAI Tax Invoice Dossier
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

const styles = {
  header: {
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #E2E8F0',
    position: 'sticky',
    top: 0,
    zIndex: 50,
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
    fontFamily: "'Inter', sans-serif"
  },
  container: {
    maxWidth: '1280px',
    margin: '0 auto',
    padding: '0.75rem 1.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  brandLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    textDecoration: 'none'
  },
  logoBadge: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    backgroundColor: '#0F172A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    border: '1px solid #E2E8F0'
  },
  logoImg: {
    width: '100%',
    height: '100%',
    objectFit: 'contain'
  },
  brandTextContainer: {
    display: 'flex',
    flexDirection: 'column'
  },
  brandTitle: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.02em',
    lineHeight: '1.1'
  },
  brandSubtitle: {
    fontSize: '0.7rem',
    color: '#EA580C',
    fontWeight: '600',
    letterSpacing: '0.02em',
    textTransform: 'uppercase'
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
    gap: '1.25rem',
    maxHeight: '80vh',
    overflowY: 'auto'
  },
  mobileSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem'
  },
  mobileSectionTitle: {
    fontSize: '0.75rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#64748B',
    marginBottom: '0.25rem'
  },
  mobileLink: {
    fontSize: '0.9rem',
    color: '#1E293B',
    textDecoration: 'none',
    padding: '0.4rem 0.5rem',
    borderRadius: '6px'
  }
};
