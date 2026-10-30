/**
 * ============================================================================
 * FILE: client/src/components/layout/BottomNav.jsx
 * ============================================================================
 * 
 * RAPIDFIX MASTER MOBILE BOTTOM NAVIGATION BAR
 * Fixed across ALL Customer (Driver) and Mechanic Partner views.
 * 
 * ROLE-SPECIFIC HIGHWAY MAPPINGS:
 * 1. Customer (Driver) Persona:
 *    • Home     → /services (Breakdown issue catalog & rescue request)
 *    • Activity → /history (Saved vehicle garage, live trip radar & invoices)
 *    • Account  → Integrated Customer Drawer (Profile, Wallet & Logout)
 * 
 * 2. Mechanic Partner Persona:
 *    • Shift    → /mechanic/dashboard (Live duty toggle, GPS status & alerts)
 *    • Earnings → /mechanic/earnings (7-day revenue ledger & weekly bank settlements)
 *    • Account  → Integrated Partner Drawer (Workshop specs, KYC link & Logout)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, 
  Clock, 
  User, 
  LogOut, 
  FileText, 
  X, 
  ShieldCheck, 
  Wallet, 
  Wrench,
  Car,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import EmergencyContactsModal from '../customer/EmergencyContactsModal';
import AlertModal from '../ui/AlertModal';

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, isAuthenticated, logout } = useAuth();

  // Active in-flight booking check (for green pulse beacon)
  const [hasActiveBooking, setHasActiveBooking] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isContactsModalOpen, setIsContactsModalOpen] = useState(false);
  const [walletAlert, setWalletAlert] = useState(false);

  useEffect(() => {
    const checkBooking = () => {
      try {
        const saved = localStorage.getItem('rapidfix_active_booking');
        setHasActiveBooking(!!saved);
      } catch {
        setHasActiveBooking(false);
      }
    };

    checkBooking();
    window.addEventListener('rapidfix-active-booking-cleared', checkBooking);
    window.addEventListener('storage', checkBooking);
    return () => {
      window.removeEventListener('rapidfix-active-booking-cleared', checkBooking);
      window.removeEventListener('storage', checkBooking);
    };
  }, [location.pathname]);

  // Only show for authenticated users
  if (!isAuthenticated || !user) {
    return null;
  }

  // Admin HQ uses dedicated desktop command console
  const normalizedRole = (role === 'user' ? 'customer' : role) || 'customer';
  if (normalizedRole === 'admin') {
    return null;
  }

  // Public unauthenticated routes
  const publicRoutes = ['/', '/login', '/admin/login'];
  if (publicRoutes.includes(location.pathname)) {
    return null;
  }

  // Dedicated transactional / booking / dispatch / onboarding flows where bottom tabs MUST be hidden
  // Prevents bottom navigation from blocking primary CTAs (Next, Confirm, Book, Accept, Handshake PIN)
  const fullScreenFlowRoutes = [
    '/book-mechanic',
    '/request/confirm',
    '/mechanic/alert',
    '/mechanic/kyc',
  ];

  if (
    fullScreenFlowRoutes.includes(location.pathname) ||
    location.pathname.startsWith('/tracking') ||
    location.pathname.startsWith('/mechanic/nav') ||
    location.pathname.startsWith('/mechanic/job') ||
    location.pathname.startsWith('/mechanic/kyc') ||
    location.pathname.startsWith('/invoice') ||
    location.pathname.includes('/bill')
  ) {
    return null;
  }

  // Customer Active States
  const isHome = location.pathname === '/services';
  const isActivity = location.pathname === '/history' || location.pathname === '/garage' || location.pathname === '/request/radar';

  // Mechanic Active States
  const isShift = location.pathname === '/mechanic/dashboard';
  const isEarnings = location.pathname === '/mechanic/earnings';

  const userInitial = user?.name 
    ? user.name.charAt(0).toUpperCase() 
    : (normalizedRole === 'mechanic' ? 'M' : 'C');

  return (
    <>
      <nav className="bottom-nav-fixed-bar" style={styles.navWrapper} aria-label="Bottom Navigation">
        <div style={styles.container}>
          
          {normalizedRole === 'mechanic' ? (
            /* ─── MECHANIC PARTNER NAVIGATION ──────────────────────────────── */
            <>
              {/* 1. Shift Console Tab */}
              <button
                onClick={() => {
                  setIsAccountOpen(false);
                  navigate('/mechanic/dashboard');
                }}
                style={{
                  ...styles.tabBtn,
                  color: isShift ? 'var(--primary)' : '#64748B',
                }}
                title="Shift Dashboard & Radar"
              >
                <div style={{
                  ...styles.iconContainer,
                  backgroundColor: isShift ? 'var(--primary-soft)' : 'transparent',
                }}>
                  <Wrench size={20} strokeWidth={isShift ? 2.5 : 2} />
                </div>
                <span style={{
                  ...styles.tabLabel,
                  fontWeight: isShift ? '700' : '500',
                }}>
                  Shift
                </span>
              </button>

              {/* 2. Earnings Ledger Tab */}
              <button
                onClick={() => {
                  setIsAccountOpen(false);
                  navigate('/mechanic/earnings');
                }}
                style={{
                  ...styles.tabBtn,
                  color: isEarnings ? 'var(--primary)' : '#64748B',
                }}
                title="Performance & Financial Ledger"
              >
                <div style={{
                  ...styles.iconContainer,
                  backgroundColor: isEarnings ? 'var(--primary-soft)' : 'transparent',
                }}>
                  <Wallet size={20} strokeWidth={isEarnings ? 2.5 : 2} />
                </div>
                <span style={{
                  ...styles.tabLabel,
                  fontWeight: isEarnings ? '700' : '500',
                }}>
                  Earnings
                </span>
              </button>

              {/* 3. Partner Account Tab */}
              <button
                onClick={() => setIsAccountOpen(true)}
                style={{
                  ...styles.tabBtn,
                  color: isAccountOpen ? 'var(--primary)' : '#64748B',
                }}
                title="Partner Profile & KYC"
              >
                <div style={{
                  ...styles.iconContainer,
                  backgroundColor: isAccountOpen ? 'var(--primary-soft)' : 'transparent',
                }}>
                  <User size={20} strokeWidth={isAccountOpen ? 2.5 : 2} />
                </div>
                <span style={{
                  ...styles.tabLabel,
                  fontWeight: isAccountOpen ? '700' : '500',
                }}>
                  Account
                </span>
              </button>
            </>
          ) : (
            /* ─── CUSTOMER (DRIVER) NAVIGATION ─────────────────────────────── */
            <>
              {/* 1. Home / Services Tab */}
              <button
                onClick={() => {
                  setIsAccountOpen(false);
                  navigate('/services');
                }}
                style={{
                  ...styles.tabBtn,
                  color: isHome ? 'var(--primary)' : '#64748B',
                }}
                title="RapidFix Home"
              >
                <div style={{
                  ...styles.iconContainer,
                  backgroundColor: isHome ? 'var(--primary-soft)' : 'transparent',
                }}>
                  <Home size={20} strokeWidth={isHome ? 2.5 : 2} />
                </div>
                <span style={{
                  ...styles.tabLabel,
                  fontWeight: isHome ? '700' : '500',
                }}>
                  Home
                </span>
              </button>

              {/* 2. Activity / Garage Tab */}
              <button
                onClick={() => {
                  setIsAccountOpen(false);
                  navigate('/history');
                }}
                style={{
                  ...styles.tabBtn,
                  color: isActivity ? 'var(--primary)' : '#64748B',
                }}
                title="My Garage & Invoices"
              >
                <div style={{
                  ...styles.iconContainer,
                  backgroundColor: isActivity ? 'var(--primary-soft)' : 'transparent',
                  position: 'relative',
                }}>
                  <Clock size={20} strokeWidth={isActivity ? 2.5 : 2} />
                  {hasActiveBooking && <span style={styles.livePulseDot} />}
                </div>
                <span style={{
                  ...styles.tabLabel,
                  fontWeight: isActivity ? '700' : '500',
                }}>
                  Activity
                </span>
              </button>

              {/* 3. Account Tab */}
              <button
                onClick={() => setIsAccountOpen(true)}
                style={{
                  ...styles.tabBtn,
                  color: isAccountOpen ? 'var(--primary)' : '#64748B',
                }}
                title="Account & Profile Menu"
              >
                <div style={{
                  ...styles.iconContainer,
                  backgroundColor: isAccountOpen ? 'var(--primary-soft)' : 'transparent',
                }}>
                  <User size={20} strokeWidth={isAccountOpen ? 2.5 : 2} />
                </div>
                <span style={{
                  ...styles.tabLabel,
                  fontWeight: isAccountOpen ? '700' : '500',
                }}>
                  Account
                </span>
              </button>
            </>
          )}

        </div>
      </nav>

      {/* ─── INTEGRATED ACCOUNT DRAWER / MODAL ───────────────────────────── */}
      {isAccountOpen && (
        <div style={styles.modalOverlay} onClick={() => setIsAccountOpen(false)}>
          <div style={styles.accountCard} onClick={(e) => e.stopPropagation()}>
            
            {/* Header with Close */}
            <div style={styles.accountHeader}>
              <div style={styles.userProfileInfo}>
                <div style={styles.avatarLarge}>
                  {userInitial}
                </div>
                <div style={{ minWidth: 0 }}>
                  <h4 style={styles.userName}>{user?.name || (normalizedRole === 'mechanic' ? 'Partner Technician' : 'RapidFix Member')}</h4>
                  <p style={styles.userContact}>{user?.workshopName || user?.shopName || user?.phone || user?.email || 'Verified Account'}</p>
                  <span style={{
                    ...styles.roleBadge,
                    backgroundColor: normalizedRole === 'mechanic'
                      ? ((user?.verificationStatus === 'approved' || user?.isVerified === true) ? '#DCFCE7' : '#FEF3C7')
                      : 'var(--primary-soft)',
                    color: normalizedRole === 'mechanic'
                      ? ((user?.verificationStatus === 'approved' || user?.isVerified === true) ? '#16A34A' : '#D97706')
                      : 'var(--primary)',
                  }}>
                    {normalizedRole === 'mechanic'
                      ? ((user?.verificationStatus === 'approved' || user?.isVerified === true) ? 'VERIFIED PARTNER' : 'KYC PENDING')
                      : 'VERIFIED CUSTOMER'}
                  </span>
                </div>
              </div>
              <button 
                onClick={() => setIsAccountOpen(false)} 
                style={styles.closeBtn}
                title="Close"
              >
                <X size={18} color="#64748B" />
              </button>
            </div>

            <div style={styles.divider} />

            {/* Account Quick Links */}
            <div style={styles.linksList}>
              {normalizedRole === 'mechanic' ? (
                <>
                  <button
                    onClick={() => {
                      setIsAccountOpen(false);
                      navigate('/mechanic/dashboard');
                    }}
                    style={styles.drawerItem}
                  >
                    <Wrench size={18} color="#64748B" />
                    <span>Shift Console & Duty Radar</span>
                    <ChevronRight size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                  </button>

                  <button
                    onClick={() => {
                      setIsAccountOpen(false);
                      navigate('/mechanic/earnings');
                    }}
                    style={styles.drawerItem}
                  >
                    <Wallet size={18} color="#64748B" />
                    <span>Earnings & Bank Settlement</span>
                    <ChevronRight size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                  </button>

                  <button
                    onClick={() => {
                      setIsAccountOpen(false);
                      navigate('/mechanic/kyc');
                    }}
                    style={styles.drawerItem}
                  >
                    <ShieldCheck size={18} color="#64748B" />
                    <span>KYC Verification & Documents</span>
                    <ChevronRight size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setIsAccountOpen(false);
                      navigate('/history');
                    }}
                    style={styles.drawerItem}
                  >
                    <Car size={18} color="#64748B" />
                    <span>My Garage & Saved Vehicles</span>
                    <ChevronRight size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                  </button>

                  <button
                    onClick={() => {
                      setIsAccountOpen(false);
                      navigate('/services');
                    }}
                    style={styles.drawerItem}
                  >
                    <FileText size={18} color="#64748B" />
                    <span>Book Emergency Assistance</span>
                    <ChevronRight size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                  </button>

                  <button
                    onClick={() => {
                      setIsAccountOpen(false);
                      setWalletAlert(true);
                    }}
                    style={styles.drawerItem}
                  >
                    <Wallet size={18} color="#64748B" />
                    <span>RapidFix Wallet (₹{(user?.walletBalance ?? 0).toLocaleString('en-IN')})</span>
                    <ChevronRight size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                  </button>

                  <button
                    onClick={() => {
                      setIsAccountOpen(false);
                      setIsContactsModalOpen(true);
                    }}
                    style={styles.drawerItem}
                  >
                    <ShieldAlert size={18} color="#0F172A" />
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
                      <span style={{ fontSize: '0.825rem', fontWeight: 700, color: '#0F172A' }}>
                        Emergency Contacts
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
                        {Array.isArray(user?.personalEmergencyContacts) && user.personalEmergencyContacts.length > 0
                          ? `${user.personalEmergencyContacts.length} of 2 saved`
                          : 'No contacts saved — Set up now'}
                      </span>
                    </div>
                    <ChevronRight size={16} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                  </button>
                </>
              )}
            </div>

            <div style={styles.divider} />

            {/* Integrated Log Out Action */}
            <button
              onClick={() => {
                setIsAccountOpen(false);
                logout();
              }}
              style={styles.logoutBtn}
            >
              <LogOut size={16} color="#DC2626" />
              <span>Log Out</span>
            </button>

          </div>
        </div>
      )}

      {/* ─── PERSONAL EMERGENCY CONTACTS MODAL ─────────────────────────── */}
      <EmergencyContactsModal
        isOpen={isContactsModalOpen}
        onClose={() => setIsContactsModalOpen(false)}
      />

      {/* ─── RAPIDFIX EMERGENCY WALLET ALERT ─────────────────────────────── */}
      <AlertModal
        isOpen={walletAlert}
        onClose={() => setWalletAlert(false)}
        type="info"
        title="RapidFix Emergency Wallet"
        message={`Available Balance: ₹${(user?.walletBalance ?? 0).toLocaleString('en-IN')}. Cashless breakdown rescue funds for ${user?.phone || user?.name || 'Customer'}.`}
      />
    </>
  );
}

const styles = {
  navWrapper: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTop: '1px solid #E2E8F0',
    zIndex: 900,
    boxShadow: '0 -2px 10px rgba(15, 23, 42, 0.05)',
    paddingBottom: 'env(safe-area-inset-bottom, 4px)',
    fontFamily: 'var(--font-body)',
  },
  container: {
    maxWidth: '480px',
    margin: '0 auto',
    height: '58px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-around',
    padding: '0 1rem',
  },
  tabBtn: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px 0',
  },
  iconContainer: {
    width: '38px',
    height: '26px',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePulseDot: {
    position: 'absolute',
    top: '2px',
    right: '6px',
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#10B981',
    border: '2px solid #FFFFFF',
  },
  tabLabel: {
    fontSize: '0.68rem',
    marginTop: '2px',
    letterSpacing: '0.01em',
  },

  // Account Modal / Drawer Styles
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
    zIndex: 950,
    fontFamily: 'var(--font-body)',
  },
  accountCard: {
    width: '100%',
    maxWidth: '480px',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: '20px',
    borderTopRightRadius: '20px',
    padding: '1.25rem 1.25rem calc(1.25rem + env(safe-area-inset-bottom, 0px))',
    boxShadow: '0 -10px 25px rgba(15, 23, 42, 0.12)',
    border: '1px solid #E2E8F0',
    boxSizing: 'border-box',
  },
  accountHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '12px',
  },
  userProfileInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
  },
  avatarLarge: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.1rem',
    fontWeight: '800',
    flexShrink: 0,
  },
  userName: {
    fontSize: '0.98rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
    lineHeight: 1.2,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  userContact: {
    fontSize: '0.75rem',
    color: '#64748B',
    margin: '2px 0 0',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  roleBadge: {
    display: 'inline-block',
    fontSize: '0.62rem',
    fontWeight: '800',
    padding: '2px 6px',
    borderRadius: '4px',
    marginTop: '4px',
    letterSpacing: '0.04em',
  },
  closeBtn: {
    backgroundColor: '#F1F5F9',
    border: 'none',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  divider: {
    height: '1px',
    backgroundColor: '#F1F5F9',
    margin: '1rem 0',
  },
  linksList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  drawerItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    width: '100%',
    padding: '0.75rem 0.85rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    color: '#0F172A',
    fontSize: '0.84rem',
    fontWeight: '600',
    cursor: 'pointer',
    textAlign: 'left',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    width: '100%',
    padding: '0.7rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '10px',
    color: '#DC2626',
    fontSize: '0.84rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
};
