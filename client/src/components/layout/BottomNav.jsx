/**
 * ============================================================================
 * FILE: client/src/components/layout/BottomNav.jsx
 * ============================================================================
 * 
 * RAPIDFIX MOBILE BOTTOM NAVIGATION BAR (CLEAN 3-TAB STANDARD)
 * Focused on On-Demand Mobility:
 * 1. Home     → /services
 * 2. Activity → /history (with live pulse dot if booking is active)
 * 3. Account  → Integrated Account Drawer (Profile, Bookings & Logout)
 * 
 * (SOS and Top Nav Helpline redundancy eliminated per user direction)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Clock, User, LogOut, FileText, X, Shield, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, isAuthenticated, logout } = useAuth();

  // Active in-flight booking check (for green beacon dot)
  const [hasActiveBooking, setHasActiveBooking] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('rapidfix_active_booking');
      setHasActiveBooking(!!saved);
    } catch {
      setHasActiveBooking(false);
    }
  }, [location.pathname]);

  // Only show for authenticated customer/user persona
  if (!isAuthenticated || (role !== 'customer' && role !== 'user')) {
    return null;
  }

  // Hide on multi-step booking & confirmation pages to give full room to action tray
  const hideOnRoutes = ['/book-mechanic', '/request/confirm', '/', '/login', '/admin/login'];
  if (hideOnRoutes.includes(location.pathname)) {
    return null;
  }

  const isHome = location.pathname === '/services';
  const isActivity = location.pathname === '/history' || location.pathname.startsWith('/tracking') || location.pathname === '/request/radar';

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'C';

  return (
    <>
      <nav style={styles.navWrapper} aria-label="Bottom Navigation">
        <div style={styles.container}>
          
          {/* 1. Home / Rescue Tab */}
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

          {/* 2. Activity / Trips Tab */}
          <button
            onClick={() => {
              setIsAccountOpen(false);
              navigate('/history');
            }}
            style={{
              ...styles.tabBtn,
              color: isActivity ? 'var(--primary)' : '#64748B',
            }}
            title="My Bookings & Invoices"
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

          {/* 3. Account / Profile Tab */}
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
                  <h4 style={styles.userName}>{user?.name || 'RapidFix Member'}</h4>
                  <p style={styles.userContact}>{user?.phone || user?.email || 'Verified Account'}</p>
                  <span style={styles.roleBadge}>VERIFIED CUSTOMER</span>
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
              <button
                onClick={() => {
                  setIsAccountOpen(false);
                  navigate('/history');
                }}
                style={styles.drawerItem}
              >
                <FileText size={18} color="#64748B" />
                <span>My Bookings & Invoices</span>
              </button>

              <button
                onClick={() => {
                  setIsAccountOpen(false);
                  alert(`RapidFix Emergency Wallet\nAvailable Balance: ₹${(user?.walletBalance ?? 0).toLocaleString('en-IN')}\nAccount: ${user?.phone || user?.name || 'Customer'}`);
                }}
                style={styles.drawerItem}
              >
                <Wallet size={18} color="#64748B" />
                <span>RapidFix Wallet (₹{(user?.walletBalance ?? 0).toLocaleString('en-IN')})</span>
              </button>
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
    zIndex: 850,
    boxShadow: '0 -1px 3px rgba(15, 23, 42, 0.04)',
    paddingBottom: 'env(safe-area-inset-bottom, 4px)',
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
    zIndex: 900,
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
  },
  userContact: {
    fontSize: '0.75rem',
    color: '#64748B',
    margin: '2px 0 0',
  },
  roleBadge: {
    display: 'inline-block',
    fontSize: '0.62rem',
    fontWeight: '800',
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    padding: '2px 6px',
    borderRadius: '4px',
    marginTop: '4px',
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
    padding: '0.65rem 0.75rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    color: '#0F172A',
    fontSize: '0.82rem',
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
    padding: '0.65rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '10px',
    color: '#DC2626',
    fontSize: '0.82rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
};
