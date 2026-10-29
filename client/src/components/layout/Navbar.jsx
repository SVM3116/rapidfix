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
import { Link, useLocation as useRouterLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { 
  PhoneCall, 
  User, 
  ChevronDown, 
  LogOut, 
  Car, 
  Wrench, 
  ShieldCheck,
  HelpCircle,
  Activity,
  MapPin,
  Bell
} from 'lucide-react';

export default function Navbar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const { coordinates, formattedAddress, landmark, city, openLocationModal } = useLocation();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const routerLocation = useRouterLocation();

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

  const isLoginPage = routerLocation.pathname === '/' || routerLocation.pathname === '/login' || routerLocation.pathname === '/admin/login';
  const isAdminDashboard = routerLocation.pathname.startsWith('/admin') && routerLocation.pathname !== '/admin/login';

  // Admin portal has dedicated enterprise shell with integrated sidebar & telemetry header
  if (isAdminDashboard) {
    return null;
  }

  return (
    <header style={styles.header}>
      <div style={styles.container}>
        
        {/* ─── 1. LEFT SECTION ──────────────────────────────────────────────── */}
        <div style={styles.leftSection}>
          {role === 'admin' ? (
            <div style={styles.adminHeaderBrand}>
              <Link to="/admin" style={styles.brandLink} title="RapidFix Operations HQ">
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
                  <span style={{ ...styles.brandSubtitle, color: '#DC2626', fontWeight: '700' }} className="brand-subtitle">
                    Operations HQ
                  </span>
                </div>
              </Link>
              <div style={styles.adminLiveStatusBadge}>
                <span style={styles.adminPulseDot} />
                <span style={styles.adminLiveStatusText}>OPS COMMAND LIVE</span>
              </div>
            </div>
          ) : isLoginPage || role === 'mechanic' ? (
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
                <span style={styles.brandSubtitle} className="brand-subtitle">
                  {role === 'mechanic' ? 'Partner Console' : 'Roadside Assistance'}
                </span>
              </div>
            </Link>
          ) : (
            /* On Internal Customer Pages: Location Indicator Pill */
            <button
              onClick={() => openLocationModal(2)}
              style={styles.locationSelectorBtn}
              title="Change breakdown location or drop map pin"
            >
              <div style={styles.locationPulseIcon}>
                <MapPin size={15} color="var(--primary)" />
              </div>
              <div style={styles.locationTextContainer}>
                <div style={styles.locationLabelRow}>
                  <span style={styles.locationLabelText}>
                    {coordinates ? 'Breakdown Spot' : 'Set Location'}
                  </span>
                  <ChevronDown size={13} color="#64748B" />
                </div>
                <span style={styles.locationAddressText}>
                  {landmark || city || formattedAddress || 'Select on Map 📍'}
                </span>
              </div>
            </button>
          )}
        </div>

        {/* ─── 2. RIGHT-SIDE ACTIONS ────────────────────────────────────────── */}
        <div style={styles.rightActions}>
          
          {/* Account Profile Avatar Circle */}
          {!isAuthenticated ? (
            <Link to="/" style={styles.signInBtn} title="Sign In with Mobile OTP">
              <User size={15} color="#0F172A" />
              <span style={styles.signInText}>Sign In</span>
            </Link>
          ) : (
            <div style={styles.profileContainer} ref={dropdownRef}>
              <button 
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                style={styles.profileAvatarOnlyBtn}
                aria-label="User Account Menu"
                title="Account Menu"
              >
                <div style={styles.avatarCircle}>
                  {user?.name && user.name !== 'Vehicle Owner' ? user.name.charAt(0).toUpperCase() : <User size={14} color="#0F172A" />}
                </div>
              </button>

              {/* Floating Profile Dropdown Card */}
              {profileDropdownOpen && (
                <div style={styles.dropdownCard}>
                  {/* User Profile Header */}
                  <div style={styles.dropdownUserHeader}>
                    <p style={styles.dropdownUserName}>
                      {user?.name && user.name !== 'Vehicle Owner' ? user.name : (user?.phone || 'Customer Profile')}
                    </p>
                    <p style={styles.dropdownUserPhone}>{user?.phone || user?.email || 'Verified Account'}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                      <span style={{
                        ...styles.roleTag,
                        backgroundColor: '#F1F5F9',
                        color: '#0F172A'
                      }}>
                        {role.toUpperCase()}
                      </span>
                      {(role === 'customer' || role === 'user') && (
                        <span style={{
                          ...styles.roleTag,
                          backgroundColor: '#F1F5F9',
                          color: '#475569',
                          fontWeight: '600'
                        }}>
                          ₹{(user?.walletBalance ?? 0).toLocaleString('en-IN')} Wallet
                        </span>
                      )}
                    </div>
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
                        <span>Home & Assistance</span>
                      </Link>
                      <Link 
                        to="/history" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Wrench size={16} color="#64748B" />
                        <span>My Bookings & Invoices</span>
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
                        to="/admin?tab=command" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Activity size={16} color="#64748B" />
                        <span>Operations Command</span>
                      </Link>
                      <Link 
                        to="/admin?tab=dispatches" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Car size={16} color="#64748B" />
                        <span>Live Dispatches Matrix</span>
                      </Link>
                      <Link 
                        to="/admin?tab=kyc" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <ShieldCheck size={16} color="#64748B" />
                        <span>KYC Moderation Queue</span>
                      </Link>
                      <Link 
                        to="/admin?tab=fleet" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Wrench size={16} color="#64748B" />
                        <span>Mechanics & Fleet</span>
                      </Link>
                      <Link 
                        to="/admin?tab=revenue" 
                        style={styles.dropdownItem}
                        onClick={() => setProfileDropdownOpen(false)}
                      >
                        <Activity size={16} color="#64748B" />
                        <span>Financial & GST Ledger</span>
                      </Link>
                    </>
                  )}

                  <a 
                    href="tel:180072743349" 
                    style={styles.dropdownItem}
                    onClick={() => setProfileDropdownOpen(false)}
                  >
                    <HelpCircle size={16} color="#64748B" />
                    <span>24/7 Helpline: 1800-RAPID-FIX</span>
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
    padding: '0 1rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.65rem'
  },
  leftSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    minWidth: 0,
    flex: 1,
    overflow: 'hidden',
  },
  brandLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    textDecoration: 'none',
    flexShrink: 0,
  },
  adminHeaderBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.85rem',
    minWidth: 0,
    flexWrap: 'nowrap',
  },
  adminLiveStatusBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '9999px',
    padding: '3px 10px',
    flexShrink: 0,
  },
  adminPulseDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: '#DC2626',
    boxShadow: '0 0 0 2px rgba(220, 38, 38, 0.25)',
  },
  adminLiveStatusText: {
    fontSize: '0.68rem',
    fontWeight: '800',
    letterSpacing: '0.04em',
    color: '#991B1B',
    whiteSpace: 'nowrap',
  },
  locationSelectorBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    padding: '0.35rem 0.65rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    cursor: 'pointer',
    maxWidth: '100%',
    minWidth: 0,
    flexShrink: 1,
    textAlign: 'left',
    transition: 'all 0.15s ease',
  },
  locationPulseIcon: {
    width: '26px',
    height: '26px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-soft)',
    border: '1px solid #DBEAFE',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  locationTextContainer: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    overflow: 'hidden',
    flex: 1,
  },
  locationLabelRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  locationLabelText: {
    fontSize: '0.7rem',
    fontWeight: '800',
    color: 'var(--primary)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    lineHeight: 1.2,
  },
  locationAddressText: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    lineHeight: 1.2,
    maxWidth: '100%',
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
    gap: '0.65rem',
    flexShrink: 0,
  },
  compactHelpBtn: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary-soft)',
    border: '1px solid #BFDBFE',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textDecoration: 'none',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    flexShrink: 0,
  },
  profileAvatarOnlyBtn: {
    padding: '2px',
    borderRadius: '50%',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: 'var(--primary-soft)',
    border: '1px solid #BFDBFE',
    color: 'var(--primary)',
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
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: '#F8FAFC',
    border: '1.5px solid #CBD5E1',
    color: '#0F172A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.85rem',
    fontWeight: '700',
    flexShrink: 0,
    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)'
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


