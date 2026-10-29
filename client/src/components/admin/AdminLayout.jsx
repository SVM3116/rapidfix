/**
 * ============================================================================
 * FILE: client/src/components/admin/AdminLayout.jsx
 * ============================================================================
 * 
 * RAPIDFIX MASTER ENTERPRISE ADMIN SHELL & PERSISTENT NAVIGATION
 * 
 * ARCHITECTURAL DESIGN:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ Left Sidebar: 240px persistent navigation deck (collapsible on mobile) │
 * │ Top Header: Real-time telemetry ribbon, sync trigger & admin profile   │
 * │ Main Viewport: Context-preserving workspace with responsive scrolling   │
 * └────────────────────────────────────────────────────────────────────────┘
 * 
 * NAVIGATION HIGHWAYS (Seamless query param & deep-link compatibility):
 * • Live Dispatches   → /admin?tab=command (Stitch Screen 16 50/50 Cockpit)
 * • Overview          → /admin?tab=overview (Executive KPI Summary)
 * • Mechanics Fleet   → /admin?tab=fleet (Partner Fleet Management)
 * • KYC Moderation    → /admin?tab=kyc (Forensic Document Inspection)
 * • Incident Audit    → /admin?tab=requests (Historical Audit Ledger)
 * • Revenue & GST     → /admin?tab=revenue (Financial & Statutory Ledger)
 * ============================================================================
 */

import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Radio,
  Activity,
  Wrench,
  ShieldCheck,
  Layers,
  IndianRupee,
  RefreshCw,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Shield,
  Clock,
  Sparkles,
} from 'lucide-react';

export default function AdminLayout({
  children,
  activeTab = 'command',
  onTabChange,
  telemetry = {},
  isSyncing = false,
  onSync,
  lastSyncedAt,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Derive counts from live telemetry payload
  const activeDispatchesCount = telemetry.activeDispatches || telemetry.inProgressCount || 0;
  const pendingKYCCount = telemetry.pendingKYC || 0;
  const fleetCount = telemetry.totalMechanics || telemetry.mechanicsOnShift || 0;
  const totalRequestsCount = telemetry.totalRequests || 0;

  const navItems = [
    {
      id: 'command',
      label: 'Live Dispatches',
      subtitle: 'Screen 16 Cockpit',
      icon: Radio,
      badge: activeDispatchesCount > 0 ? activeDispatchesCount : null,
      badgeType: 'active',
    },
    {
      id: 'overview',
      label: 'Executive Overview',
      subtitle: 'Platform KPIs & Volume',
      icon: Activity,
    },
    {
      id: 'fleet',
      label: 'Mechanics Fleet',
      subtitle: 'Roster & Duty Status',
      icon: Wrench,
      badge: fleetCount > 0 ? fleetCount : null,
      badgeType: 'neutral',
    },
    {
      id: 'kyc',
      label: 'KYC Moderation',
      subtitle: 'Identity Vetting Desk',
      icon: ShieldCheck,
      badge: pendingKYCCount > 0 ? pendingKYCCount : null,
      badgeType: 'warning',
    },
    {
      id: 'requests',
      label: 'Incident Audit',
      subtitle: 'Forensic History Ledger',
      icon: Layers,
      badge: totalRequestsCount > 0 ? totalRequestsCount : null,
      badgeType: 'neutral',
    },
    {
      id: 'revenue',
      label: 'Revenue & GST',
      subtitle: 'Financial Compliance',
      icon: IndianRupee,
    },
  ];

  const handleNavClick = (tabId) => {
    setIsMobileMenuOpen(false);
    if (onTabChange) {
      onTabChange(tabId);
    } else {
      setSearchParams({ tab: tabId });
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/admin/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const activeItem = navItems.find((item) => item.id === activeTab) || navItems[0];

  return (
    <div style={styles.shellContainer}>
      {/* ─── DESKTOP & TABLET PERSISTENT SIDEBAR ─────────────────────────────── */}
      <aside style={styles.sidebar} className="admin-desktop-sidebar">
        {/* Brand Area */}
        <div style={styles.sidebarHeader}>
          <div style={styles.brandWrapper}>
            <div style={styles.logoBadge}>
              <img src="/logo.svg" alt="RapidFix Logo" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
            <div>
              <div style={styles.brandTitle}>RapidFix</div>
              <div style={styles.brandSubtitle}>Operations Command HQ</div>
            </div>
          </div>
          <div style={styles.livePulsePill}>
            <span style={styles.pulseDot} />
            <span style={styles.pulseText}>OPS COMMAND LIVE</span>
          </div>
        </div>

        {/* Navigation List */}
        <nav style={styles.navDeck}>
          <div style={styles.navSectionLabel}>OPERATIONAL HIGHWAYS</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id || (activeTab === 'dispatches' && item.id === 'command');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                style={{
                  ...styles.navButton,
                  ...(isActive ? styles.navButtonActive : {}),
                }}
              >
                <div style={styles.navButtonLeft}>
                  <div
                    style={{
                      ...styles.navIconBox,
                      ...(isActive ? styles.navIconBoxActive : {}),
                    }}
                  >
                    <Icon size={16} color={isActive ? '#FFFFFF' : '#64748B'} />
                  </div>
                  <div style={styles.navTextContainer}>
                    <span
                      style={{
                        ...styles.navLabel,
                        ...(isActive ? styles.navLabelActive : {}),
                      }}
                    >
                      {item.label}
                    </span>
                    <span style={styles.navSubtitle}>{item.subtitle}</span>
                  </div>
                </div>

                {item.badge !== null && item.badge !== undefined && (
                  <span
                    style={{
                      ...styles.badgeBase,
                      ...(item.badgeType === 'active'
                        ? styles.badgeActive
                        : item.badgeType === 'warning'
                        ? styles.badgeWarning
                        : styles.badgeNeutral),
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer / Admin Identity */}
        <div style={styles.sidebarFooter}>
          <div style={styles.adminProfileCard}>
            <div style={styles.adminAvatar}>
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div style={styles.adminInfo}>
              <div style={styles.adminName}>{user?.name || 'Operations Director'}</div>
              <div style={styles.adminRole}>{user?.email || 'admin@rapidfix.in'}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            style={styles.logoutBtn}
            title="Sign out of Operations HQ"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ─── MOBILE SLIDE-OUT DRAWER OVERLAY ─────────────────────────────────── */}
      {isMobileMenuOpen && (
        <div
          style={styles.mobileBackdrop}
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            style={styles.mobileDrawer}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={styles.mobileDrawerHeader}>
              <div style={styles.brandWrapper}>
                <div style={styles.logoBadge}>
                  <img src="/logo.svg" alt="RapidFix Logo" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
                </div>
                <div>
                  <div style={styles.brandTitle}>RapidFix</div>
                  <div style={styles.brandSubtitle}>Operations Command</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                style={styles.closeDrawerBtn}
              >
                <X size={18} />
              </button>
            </div>

            <nav style={styles.mobileNavDeck}>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id || (activeTab === 'dispatches' && item.id === 'command');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    style={{
                      ...styles.mobileNavButton,
                      ...(isActive ? styles.mobileNavButtonActive : {}),
                    }}
                  >
                    <div style={styles.navButtonLeft}>
                      <Icon size={18} color={isActive ? '#FFFFFF' : '#0F172A'} />
                      <span style={{ fontWeight: isActive ? '700' : '500', fontSize: '0.92rem' }}>
                        {item.label}
                      </span>
                    </div>
                    {item.badge !== null && item.badge !== undefined && (
                      <span
                        style={{
                          ...styles.badgeBase,
                          ...(item.badgeType === 'active'
                            ? styles.badgeActive
                            : item.badgeType === 'warning'
                            ? styles.badgeWarning
                            : styles.badgeNeutral),
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div style={styles.mobileDrawerFooter}>
              <button
                type="button"
                onClick={handleLogout}
                style={styles.mobileLogoutBtn}
              >
                <LogOut size={16} />
                <span>Sign Out ({user?.name || 'Admin'})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MAIN WORKSPACE COLUMN ───────────────────────────────────────────── */}
      <div style={styles.mainArea}>
        {/* Top Operations Header Bar */}
        <header style={styles.topHeader}>
          <div style={styles.topHeaderLeft}>
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setIsMobileMenuOpen(true)}
              style={styles.mobileToggleBtn}
              title="Open Navigation"
            >
              <Menu size={20} />
            </button>

            <div>
              <div style={styles.headerBreadcrumb}>
                <span>RapidFix HQ</span>
                <ChevronRight size={12} color="#94A3B8" />
                <span style={styles.breadcrumbActive}>{activeItem.label}</span>
              </div>
              <h1 style={styles.pageTitle}>{activeItem.label}</h1>
            </div>
          </div>

          <div style={styles.topHeaderRight}>
            <div style={styles.telemetryStatusBadge}>
              <span style={styles.liveGreenDot} />
              <span style={styles.telemetryText}>MongoDB Live</span>
            </div>

            {lastSyncedAt && (
              <span style={styles.syncTimestamp} className="admin-sync-time">
                <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
                {new Date(lastSyncedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}

            <button
              type="button"
              onClick={onSync}
              disabled={isSyncing}
              style={styles.syncBtn}
              title="Sync real-time data from MongoDB Atlas"
            >
              <RefreshCw size={13} style={isSyncing ? styles.spinIcon : {}} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Telemetry'}</span>
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main style={styles.contentContainer}>
          {children}
        </main>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN TOKENS & STYLES (Adhering strictly to RapidFix Master System)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  shellContainer: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  sidebar: {
    width: '260px',
    minWidth: '260px',
    backgroundColor: '#FFFFFF',
    borderRight: '1px solid #E2E8F0',
    display: 'flex',
    flexDirection: 'column',
    position: 'sticky',
    top: 0,
    height: '100vh',
    zIndex: 40,
  },
  sidebarHeader: {
    padding: '1.25rem 1.15rem',
    borderBottom: '1px solid #E2E8F0',
  },
  brandWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
  },
  logoBadge: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: '#101A25',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid rgba(15, 23, 42, 0.12)',
    boxShadow: '0 2px 4px rgba(15, 23, 42, 0.15)',
    overflow: 'hidden',
    flexShrink: 0,
  },
  brandTitle: {
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.02em',
    lineHeight: 1.1,
  },
  brandSubtitle: {
    fontSize: '0.70rem',
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  livePulsePill: {
    marginTop: '0.75rem',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.25rem 0.6rem',
    borderRadius: '9999px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FEE2E2',
  },
  pulseDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: '#DC2626',
  },
  pulseText: {
    fontSize: '0.65rem',
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: '0.05em',
  },
  navDeck: {
    flex: 1,
    padding: '1rem 0.75rem',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  navSectionLabel: {
    fontSize: '0.65rem',
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    padding: '0.5rem 0.5rem 0.35rem',
  },
  navButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    padding: '0.65rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid transparent',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.15s ease',
  },
  navButtonActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.15)',
  },
  navButtonLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
  },
  navIconBox: {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.15s ease',
  },
  navIconBoxActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  navTextContainer: {
    display: 'flex',
    flexDirection: 'column',
  },
  navLabel: {
    fontSize: '0.84rem',
    fontWeight: '600',
    color: '#334155',
  },
  navLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  navSubtitle: {
    fontSize: '0.68rem',
    color: '#94A3B8',
  },
  badgeBase: {
    fontSize: '0.70rem',
    fontWeight: '700',
    padding: '0.15rem 0.45rem',
    borderRadius: '9999px',
  },
  badgeActive: {
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
  },
  badgeWarning: {
    backgroundColor: '#FEF3C7',
    color: '#B45309',
    border: '1px solid #FDE68A',
  },
  badgeNeutral: {
    backgroundColor: '#E2E8F0',
    color: '#475569',
  },
  sidebarFooter: {
    padding: '1rem 0.85rem',
    borderTop: '1px solid #E2E8F0',
    backgroundColor: '#FAFAFA',
  },
  adminProfileCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    marginBottom: '0.75rem',
  },
  adminAvatar: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.82rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminInfo: {
    overflow: 'hidden',
  },
  adminName: {
    fontSize: '0.80rem',
    fontWeight: '700',
    color: '#0F172A',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  adminRole: {
    fontSize: '0.68rem',
    color: '#64748B',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.45rem',
    width: '100%',
    padding: '0.5rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#475569',
    fontSize: '0.76rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  mainArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    overflowX: 'hidden',
  },
  topHeader: {
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #E2E8F0',
    padding: '0.85rem 1.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'sticky',
    top: 0,
    zIndex: 30,
  },
  topHeaderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.85rem',
  },
  mobileToggleBtn: {
    display: 'none', // Overridden in responsive CSS
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    cursor: 'pointer',
  },
  headerBreadcrumb: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.72rem',
    color: '#64748B',
    marginBottom: '0.15rem',
  },
  breadcrumbActive: {
    color: '#0F172A',
    fontWeight: '600',
  },
  pageTitle: {
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
  },
  topHeaderRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.85rem',
  },
  telemetryStatusBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.3rem 0.65rem',
    borderRadius: '9999px',
    backgroundColor: '#F0FDF4',
    border: '1px solid #DCFCE7',
  },
  liveGreenDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#16A34A',
  },
  telemetryText: {
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#16A34A',
  },
  syncTimestamp: {
    fontSize: '0.74rem',
    color: '#64748B',
  },
  syncBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.42rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #0F172A',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: '0.78rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  spinIcon: {
    animation: 'spin 1s linear infinite',
  },
  contentContainer: {
    flex: 1,
    padding: '1.25rem 1.5rem',
    overflowY: 'auto',
  },
  // Mobile Drawer
  mobileBackdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(3px)',
    zIndex: 100,
    display: 'flex',
  },
  mobileDrawer: {
    width: '280px',
    maxWidth: '85vw',
    backgroundColor: '#FFFFFF',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '4px 0 24px rgba(0, 0, 0, 0.25)',
  },
  mobileDrawerHeader: {
    padding: '1.25rem 1rem',
    borderBottom: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeDrawerBtn: {
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748B',
    cursor: 'pointer',
    padding: '0.25rem',
  },
  mobileNavDeck: {
    flex: 1,
    padding: '1rem 0.75rem',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  mobileNavButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    padding: '0.75rem 0.85rem',
    borderRadius: '10px',
    border: '1px solid transparent',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    textAlign: 'left',
  },
  mobileNavButtonActive: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
  },
  mobileDrawerFooter: {
    padding: '1rem',
    borderTop: '1px solid #E2E8F0',
    backgroundColor: '#FAFAFA',
  },
  mobileLogoutBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.65rem',
    borderRadius: '8px',
    border: '1px solid #DC2626',
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
    fontSize: '0.82rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
};

