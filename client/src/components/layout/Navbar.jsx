/**
 * ============================================================================
 * FILE: client/src/components/layout/Navbar.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the AUTHENTIC CONSUMER APP HEADER for RapidFix.
 * Designed following the exact UX patterns of industry benchmarks:
 * Swiggy, Zomato, Uber, and Rapido.
 *
 * DESIGN PRINCIPLES ENFORCED:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Authentic Brand Anchor (Left):                                      │
 * │    Official RapidFix logo badge and title. Clicking returns Home.      │
 * │ 2. Zero Technical Clutter in the Navbar:                               │
 * │    NO developer role dropdowns ("Customer Mode / Mechanic / Admin").   │
 * │    NO isolated standalone logout arrow icons floating in the header.   │
 * │ 3. Swiggy / Uber Standard Account Controls (Right):                    │
 * │    - When Logged Out: Clean, elevated "Sign In" button with user icon. │
 * │    - When Logged In: Sleek User Profile Avatar pill (e.g. "👤 Rahul ▾")│
 * │      which opens a modern floating card containing user details,       │
 * │      "My Bookings", emergency help, and an integrated "Log Out" item.  │
 * │    - 24/7 Emergency Roadside Assistance quick-help pill (1800-RAPID-FIX)│
 * └────────────────────────────────────────────────────────────────────────┘
 * ============================================================================
 */

import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  PhoneCall, 
  User, 
  ChevronDown, 
  LogOut, 
  Car, 
  Wrench, 
  ShieldCheck,
  HelpCircle
} from 'lucide-react';

export default function Navbar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Determine brand anchor destination based on active persona
  const getBrandHomeLink = () => {
    if (!isAuthenticated) return '/';
    if (role === 'admin') return '/admin';
    if (role === 'mechanic') return '/mechanic/dashboard';
    return '/services';
  };

  // Determine user display label
  const getUserDisplayName = () => {
    if (user?.name) return user.name;
    if (role === 'admin') return 'Admin';
    if (role === 'mechanic') return 'Partner';
    return 'Account';
  };

  return (
    <header style={styles.header}>
      <div style={styles.container}>
        
        {/* ─── 1. BRAND LOGO & TITLE (Swiggy / Uber Style) ─────────────────── */}
        <Link to={getBrandHomeLink()} style={styles.brandLink} title="RapidFix Home">
          <div style={styles.logoBadge}>
            <img 
              src="/logo.svg" 
              alt="RapidFix" 
              style={styles.logoImg}
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
          <div style={styles.brandTextContainer}>
            <span style={styles.brandTitle} className="brand-title">RapidFix</span>
            <span style={styles.brandSubtitle} className="brand-subtitle">Roadside Assistance</span>
          </div>
        </Link>

        {/* ─── 2. RIGHT-SIDE ACTIONS (Swiggy / Zomato / Uber Benchmark) ─────── */}
        <div style={styles.rightActions}>
          
          {/* Emergency Helpline Pill (Like Uber / Swiggy "Help") */}
          <a 
            href="tel:180072743349" 
            style={styles.helpBtn} 
            title="24/7 Roadside Emergency Helpline: 1800-RAPID-FIX"
          >
            <PhoneCall size={14} color="#EA580C" style={{ flexShrink: 0 }} />
            <span className="helpline-text" style={styles.helpText}>1800-RAPID-FIX</span>
          </a>

          {/* Account Profile / Sign In (Swiggy / Uber Standard) */}
          {!isAuthenticated ? (
            /* When Logged Out: Clean Swiggy/Zomato "Sign In" Button */
            <Link to="/" style={styles.signInBtn} title="Sign In with Mobile OTP">
              <User size={15} color="#0F172A" />
              <span style={styles.signInText}>Sign In</span>
            </Link>
          ) : (
            /* When Logged In: Sleek User Profile Avatar Dropdown */
            <div style={styles.profileContainer} ref={dropdownRef}>
              <button 
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                style={styles.profileTriggerBtn}
                aria-label="User Account Menu"
              >
                <div style={styles.avatarCircle}>
                  {user?.name ? user.name.charAt(0).toUpperCase() : <User size={14} color="#1D4ED8" />}
                </div>
                <span style={styles.profileName} className="profile-name-text">
                  {getUserDisplayName()}
                </span>
                <ChevronDown size={14} color="#64748B" />
              </button>

              {/* Floating Profile Dropdown Card (Swiggy / Uber Style) */}
              {profileDropdownOpen && (
                <div style={styles.dropdownCard}>
                  {/* User Profile Header */}
                  <div style={styles.dropdownUserHeader}>
                    <p style={styles.dropdownUserName}>
                      {user?.name || (role === 'admin' ? 'Operations Admin' : role === 'mechanic' ? 'Certified Partner' : 'Vehicle Owner')}
                    </p>
                    <p style={styles.dropdownUserPhone}>{user?.email || user?.phone || '+91 98765 43210'}</p>
                    <span style={{
                      ...styles.roleTag,
                      backgroundColor: role === 'admin' ? '#FEF2F2' : role === 'mechanic' ? '#FFF7ED' : '#EFF6FF',
                      color: role === 'admin' ? '#DC2626' : role === 'mechanic' ? '#EA580C' : '#1D4ED8'
                    }}>
                      {role.toUpperCase()}
                    </span>
                  </div>

                  <div style={styles.dropdownDivider} />

                  {/* Contextual Navigation Links */}
                  {(role === 'customer' || role === 'user') && (
                    <>
                      <Link 
                        to="/services" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Car size={16} color="#64748B" />
                        <span>Emergency Services</span>
                      </Link>
                      <Link 
                        to="/history" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Wrench size={16} color="#64748B" />
                        <span>My Bookings & History</span>
                      </Link>
                    </>
                  )}

                  {role === 'mechanic' && (
                    <>
                      <Link 
                        to="/mechanic/dashboard" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Wrench size={16} color="#64748B" />
                        <span>Duty Dashboard</span>
                      </Link>
                      <Link 
                        to="/mechanic/earnings" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Car size={16} color="#64748B" />
                        <span>Earnings & Ledger</span>
                      </Link>
                      <Link 
                        to="/mechanic/kyc" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <ShieldCheck size={16} color="#64748B" />
                        <span>KYC Verification</span>
                      </Link>
                    </>
                  )}

                  {role === 'admin' && (
                    <>
                      <Link 
                        to="/admin" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <ShieldCheck size={16} color="#64748B" />
                        <span>Command Overview</span>
                      </Link>
                      <Link 
                        to="/admin/kyc" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Wrench size={16} color="#64748B" />
                        <span>Mechanic KYC Vetting</span>
                      </Link>
                      <Link 
                        to="/admin/dispatches" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Car size={16} color="#64748B" />
                        <span>Live Dispatch Radar</span>
                      </Link>
                    </>
                  )}

                  <a 
                    href="tel:180072743349" 
                    style={styles.dropdownItem}
                    onClick={() => setProfileDropdownOpen(false)}
                  >
                    <HelpCircle size={16} color="#64748B" />
                    <span>24/7 Roadside Assistance</span>
                  </a>

                  <div style={styles.dropdownDivider} />

                  {/* Integrated Logout Option */}
                  <button 
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      logout();
                    }} 
                    style={styles.dropdownLogoutBtn}
                  >
                    <LogOut size={16} color="#EF4444" />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES (Swiggy / Uber Clean Aesthetics)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  header: {
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #E2E8F0',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    height: '62px',
    display: 'flex',
    alignItems: 'center'
  },
  container: {
    width: '100%',
    maxWidth: '1240px',
    margin: '0 auto',
    padding: '0 1.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem'
  },
  brandLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    textDecoration: 'none'
  },
  logoBadge: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#101A25',
    border: '1px solid rgba(15, 23, 42, 0.12)',
    boxShadow: 'var(--shadow-xs)',
    overflow: 'hidden',
    flexShrink: 0
  },
  logoImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block'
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
  rightActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  helpBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#FFF7ED',
    border: '1px solid #FED7AA',
    color: '#EA580C',
    padding: '0.35rem 0.75rem',
    borderRadius: '9999px',
    textDecoration: 'none',
    fontSize: '0.75rem',
    fontWeight: '700',
    transition: 'background-color 0.15s ease'
  },
  helpText: {
    letterSpacing: '0.02em'
  },
  signInBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    color: '#0F172A',
    padding: '0.4rem 0.85rem',
    borderRadius: '9999px',
    textDecoration: 'none',
    fontSize: '0.8rem',
    fontWeight: '700',
    transition: 'all 0.15s ease'
  },
  signInText: {
    lineHeight: 1
  },
  profileContainer: {
    position: 'relative'
  },
  profileTriggerBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    padding: '0.3rem 0.65rem 0.3rem 0.35rem',
    borderRadius: '9999px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  avatarCircle: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    fontWeight: '800'
  },
  profileName: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A'
  },
  dropdownCard: {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    right: 0,
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '14px',
    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.1)',
    width: '240px',
    padding: '0.75rem 0',
    zIndex: 1100,
    animation: 'fadeIn 0.15s ease-out'
  },
  dropdownUserHeader: {
    padding: '0.5rem 1rem 0.65rem',
    textAlign: 'left'
  },
  dropdownUserName: {
    fontSize: '0.875rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 2px'
  },
  dropdownUserPhone: {
    fontSize: '0.75rem',
    color: '#64748B',
    margin: '0 0 6px'
  },
  roleTag: {
    display: 'inline-block',
    fontSize: '0.65rem',
    fontWeight: '800',
    padding: '0.15rem 0.5rem',
    borderRadius: '9999px',
    letterSpacing: '0.04em'
  },
  dropdownDivider: {
    height: '1px',
    backgroundColor: '#F1F5F9',
    margin: '0.4rem 0'
  },
  dropdownItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    padding: '0.6rem 1rem',
    fontSize: '0.8rem',
    color: '#334155',
    textDecoration: 'none',
    fontWeight: '500',
    transition: 'background-color 0.15s ease',
    textAlign: 'left'
  },
  dropdownLogoutBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    padding: '0.6rem 1rem',
    fontSize: '0.8rem',
    color: '#EF4444',
    background: 'none',
    border: 'none',
    fontWeight: '600',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background-color 0.15s ease'
  }
};


