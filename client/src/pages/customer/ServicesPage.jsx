/**
 * ============================================================================
 * FILE: client/src/pages/customer/ServicesPage.jsx
 * ============================================================================
 * 
 * RAPIDFIX CUSTOMER HOME (MASTER DESIGN SYSTEM: MIDNIGHT SLATE & PURE WHITE)
 * Mobile App / PWA Viewport Standard (Centered, Max-width 480px)
 * 
 * DESIGN THEME COMPLIANCE:
 * - Page Canvas: #F8FAFC (var(--canvas))
 * - Card Surfaces: #FFFFFF (var(--card)) with 1px hairline border #E2E8F0
 * - Primary Brand / Heavy Text / Icons: #0F172A (var(--foreground))
 * - Muted Secondary Text: #64748B (var(--muted-foreground))
 * - Verified / Success Tags: #16A34A / #DCFCE7
 * - Emergency SOS Hotline: #DC2626 (var(--sos))
 * - Zero Rainbow Colors, Zero Neon Glows, 100% Theme Cohesion
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatVehicleName } from '../../utils/vehicleUtils';
import { 
  ShieldCheck, 
  Wrench, 
  Fuel, 
  Navigation, 
  FileText, 
  Wallet, 
  ArrowRight,
  Car,
  ChevronRight,
  ShieldAlert,
  CheckCircle2
} from 'lucide-react';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { requestAPI } from '../../services/api';
import ProfileGateModal from '../../components/auth/ProfileGateModal';
import FuelOrderModal from '../../components/common/FuelOrderModal';
import SOSButton from '../../components/common/SOSButton';
import EmergencyOnboardingModal from '../../components/customer/EmergencyOnboardingModal';
import EmergencyContactsModal from '../../components/customer/EmergencyContactsModal';
import AlertModal from '../../components/ui/AlertModal';

export default function ServicesPage() {
  const navigate = useNavigate();
  const { user, isProfileIncomplete } = useAuth();
  const { coordinates, openLocationModal } = useLocation();

  const [showProfileGate, setShowProfileGate] = useState(false);
  const [isFuelModalOpen, setIsFuelModalOpen] = useState(false);
  const [showEmergencyOnboarding, setShowEmergencyOnboarding] = useState(false);
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [walletAlert, setWalletAlert] = useState(false);

  // Active in-flight booking state from localStorage (only for matching user account)
  const [activeBooking, setActiveBooking] = useState(() => {
    try {
      const saved = localStorage.getItem('rapidfix_active_booking');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (parsed.customerPhone && user?.phone && parsed.customerPhone !== user.phone) {
        localStorage.removeItem('rapidfix_active_booking');
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  // Keep active booking strictly in sync with authenticated user and backend database
  useEffect(() => {
    let isMounted = true;

    // Listen for global booking clear events from Axios interceptor or other tabs
    const handleBookingCleared = () => {
      if (isMounted) setActiveBooking(null);
    };
    window.addEventListener('rapidfix-active-booking-cleared', handleBookingCleared);
    window.addEventListener('storage', handleBookingCleared);

    if (!user) {
      localStorage.removeItem('rapidfix_active_booking');
      setActiveBooking(null);
      return () => {
        isMounted = false;
        window.removeEventListener('rapidfix-active-booking-cleared', handleBookingCleared);
        window.removeEventListener('storage', handleBookingCleared);
      };
    }

    // Check user phone mismatch first
    try {
      const saved = localStorage.getItem('rapidfix_active_booking');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.customerPhone && user?.phone && parsed.customerPhone !== user.phone) {
          localStorage.removeItem('rapidfix_active_booking');
          setActiveBooking(null);
          return () => {
            isMounted = false;
            window.removeEventListener('rapidfix-active-booking-cleared', handleBookingCleared);
            window.removeEventListener('storage', handleBookingCleared);
          };
        }
      }
    } catch {
      localStorage.removeItem('rapidfix_active_booking');
      setActiveBooking(null);
      return () => {
        isMounted = false;
        window.removeEventListener('rapidfix-active-booking-cleared', handleBookingCleared);
        window.removeEventListener('storage', handleBookingCleared);
      };
    }

    // Authoritative check against MongoDB database
    requestAPI
      .getActiveRequest()
      .then((res) => {
        if (!isMounted) return;
        const active = res.request || res.data?.request || res.data;
        if (active && (active._id || active.id) && ['pending', 'accepted', 'en_route', 'arrived', 'in_progress'].includes(active.status)) {
          setActiveBooking(active);
          localStorage.setItem('rapidfix_active_booking', JSON.stringify(active));
        } else {
          // No active booking found in DB -> purge stale cache permanently
          localStorage.removeItem('rapidfix_active_booking');
          window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
          setActiveBooking(null);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err.response?.status === 404 || err.response?.status === 400 || err.response?.status === 401) {
          localStorage.removeItem('rapidfix_active_booking');
          window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
          setActiveBooking(null);
        }
      });

    return () => {
      isMounted = false;
      window.removeEventListener('rapidfix-active-booking-cleared', handleBookingCleared);
      window.removeEventListener('storage', handleBookingCleared);
    };
  }, [user]);

  // Post-login automatic Location prompt: If user has no coordinates, ask first!
  useEffect(() => {
    const hasPrompted = sessionStorage.getItem('rapidfix_location_prompted_once');
    if (!coordinates?.latitude && !hasPrompted) {
      sessionStorage.setItem('rapidfix_location_prompted_once', 'true');
      openLocationModal(1);
    }
  }, [coordinates, openLocationModal]);

  // Profile Gate check for first-time user (Always prompt if name or email is missing)
  useEffect(() => {
    if (isProfileIncomplete) {
      const dismissed = sessionStorage.getItem('rapidfix_profile_gate_dismissed');
      // If user has no name at all, prioritize onboarding
      if (!dismissed || !user?.name || user.name.trim() === '' || user.name === 'Vehicle Owner') {
        setShowProfileGate(true);
      }
    }
  }, [isProfileIncomplete, user]);

  const handleDismissProfileGate = () => {
    sessionStorage.setItem('rapidfix_profile_gate_dismissed', 'true');
    setShowProfileGate(false);
  };

  // Optional Emergency Contacts Onboarding for customer
  useEffect(() => {
    const isCustomer = user && (!user.role || user.role === 'customer' || user.role === 'user');
    if (!isCustomer) return;

    const hasSkipped = Boolean(user?.hasSkippedEmergencyOnboarding);
    const sessionDismissed = sessionStorage.getItem('rapidfix_emergency_onboarding_dismissed');
    const hasContacts = Array.isArray(user?.personalEmergencyContacts) && user.personalEmergencyContacts.length > 0;

    if (!hasSkipped && !sessionDismissed && !hasContacts && !showProfileGate) {
      const timer = setTimeout(() => {
        setShowEmergencyOnboarding(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [user, showProfileGate]);

  const handleOpenEmergencySetup = () => {
    sessionStorage.setItem('rapidfix_emergency_onboarding_dismissed', 'true');
    setShowEmergencyOnboarding(false);
    setShowContactsModal(true);
  };

  const handleDismissEmergencyOnboarding = () => {
    sessionStorage.setItem('rapidfix_emergency_onboarding_dismissed', 'true');
    setShowEmergencyOnboarding(false);
  };

  const handleOpenSos = () => {
    window.dispatchEvent(new CustomEvent('open-rapidfix-sos'));
  };

  return (
    <div style={styles.appContainer}>
      <div style={styles.screenWrapper}>
        
        {/* ─── 1. TOP DISPATCH & EMERGENCY HERO BANNER SLOT ──────────────── */}
        <div style={styles.topHeroBannerSlot}>
          {activeBooking ? (
            <div 
              style={styles.activeOrderBanner}
              onClick={() => {
                const reqId = activeBooking._id || activeBooking.requestId || activeBooking.id;
                if (reqId && activeBooking.status && ['accepted', 'en_route', 'arrived', 'in_progress'].includes(activeBooking.status)) {
                  navigate(`/tracking/${reqId}`);
                } else {
                  navigate('/request/radar');
                }
              }}
              title="Click to view live mechanic dispatch status"
            >
              <div style={styles.activeOrderLeft}>
                <div style={styles.radarPulseDot}>
                  <div style={styles.radarInnerDot} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <span style={styles.activeOrderTag}>CURRENT BOOKING • EN-ROUTE</span>
                  <p style={styles.activeOrderTitle}>
                    {activeBooking.serviceTitle || 'Roadside Assistance'} (~{activeBooking.eta || '12 mins'} ETA)
                  </p>
                </div>
              </div>
              <div style={styles.activeOrderRightGroup}>
                <div style={styles.activeOrderAction}>
                  <span>Track</span>
                  <ArrowRight size={14} color="#FFFFFF" />
                </div>
                <SOSButton 
                  onClick={handleOpenSos} 
                  variant="compact"
                  label="SOS"
                  style={styles.compactSosBtn}
                />
              </div>
            </div>
          ) : (
            <div style={styles.emergencyBanner}>
              <div style={styles.emergencyBannerLeft}>
                <div style={styles.shieldIconWrap}>
                  <ShieldCheck size={20} color="#FFFFFF" />
                </div>
                <div style={styles.bannerTextCol}>
                  <div style={styles.bannerTagRow}>
                    <span style={styles.bannerTitle}>Roadside Emergency</span>
                    <span style={styles.bannerLiveTag}>24×7</span>
                  </div>
                  <p style={styles.bannerSubtitle}>
                    Breakdown, flat tyre, dead battery or stall
                  </p>
                </div>
              </div>

              <SOSButton 
                onClick={handleOpenSos} 
                variant="compact"
                label="Get help"
                style={styles.getHelpBtn}
              />
            </div>
          )}
        </div>

        {/* ─── 3. PRIMARY ACTION CARDS (2-CARD GRID) ────────────────────────── */}
        <div style={styles.primaryGrid}>
          {/* Card 1: Book a Mechanic */}
          <div 
            style={styles.actionCard}
            onClick={() => navigate('/book-mechanic')}
            title="Book At-Scene Roadside Mechanic"
          >
            <div style={styles.cardHeaderRow}>
              <div style={styles.cardIconWrap}>
                <Wrench size={20} color="#0F172A" />
              </div>
              <span style={styles.etaBadge}>⚡ 15–20 min</span>
            </div>

            <div style={styles.cardBody}>
              <h3 style={styles.cardTitle}>Book a Mechanic</h3>
              <p style={styles.cardDesc}>
                At-scene roadside visit, live tracked & verified breakdown experts.
              </p>
            </div>

            <div style={styles.cardFooter}>
              <span style={styles.cardActionLink}>
                Book now &rarr;
              </span>
            </div>
          </div>

          {/* Card 2: Order Fuel / Spares */}
          <div 
            style={styles.actionCard}
            onClick={() => setIsFuelModalOpen(true)}
            title="Order Emergency Fuel (5L Canister roadside dispatch)"
          >
            <div style={styles.cardHeaderRow}>
              <div style={styles.cardIconWrap}>
                <Fuel size={20} color="#0F172A" />
              </div>
              <span style={styles.etaBadge}>
                ⚡ Fast delivery
              </span>
            </div>

            <div style={styles.cardBody}>
              <h3 style={styles.cardTitle}>Order Fuel / Spares</h3>
              <p style={styles.cardDesc}>
                Emergency petrol or diesel canister delivered directly to your breakdown spot.
              </p>
            </div>

            <div style={styles.cardFooter}>
              <span style={styles.cardActionLink}>
                Order now &rarr;
              </span>
            </div>
          </div>
        </div>

        {/* ─── 5. ACTIVE BREAKDOWN VEHICLE (MY GARAGE) ───────────────────────── */}
        <div 
          style={styles.garageCard}
          onClick={() => navigate('/history')}
          title="Manage Saved Vehicles & Garage"
        >
          <div style={styles.garageLeft}>
            <div style={styles.garageIconWrap}>
              <Car size={20} color="#0F172A" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={styles.garageBadgeRow}>
                <span style={styles.garageTag}>REGISTERED GARAGE</span>
                <span style={styles.verifiedChip}>
                  <CheckCircle2 size={10} color={user?.vehicleModel || user?.vehicles?.[0] ? "#16A34A" : "#64748B"} />
                  <span>{user?.vehicleModel || user?.vehicles?.[0] ? "Ready" : "Add Vehicle"}</span>
                </span>
              </div>
              <p style={styles.garageVehicleTitle}>
                {formatVehicleName(user?.vehicles?.[0] || user?.vehicleModel, 'No Vehicle Registered Yet')}
              </p>
              <p style={styles.garageVehicleSub}>
                {user?.vehicleNumber || user?.vehicles?.[0]?.registrationNo ? `${user?.vehicleNumber || user?.vehicles?.[0]?.registrationNo} • ` : ''}Active for 1-Tap Roadside Dispatch
              </p>
            </div>
          </div>
          <div style={styles.garageAction}>
            <span style={styles.garageActionText}>Manage</span>
            <ChevronRight size={14} color="#64748B" />
          </div>
        </div>

        {/* ─── 6. HIGHWAY BREAKDOWN SAFETY RULES ────────────────────────────── */}
        <div style={styles.safetyCard}>
          <div style={styles.safetyHeader}>
            <div style={styles.safetyIconBadge}>
              <ShieldAlert size={16} color="#0F172A" />
            </div>
            <div>
              <h4 style={styles.safetyTitle}>Highway Breakdown Safety Protocol</h4>
              <p style={styles.safetySub}>Essential steps while waiting for your verified mechanic</p>
            </div>
          </div>

          <div style={styles.safetyStepsList}>
            <div style={styles.safetyStepItem}>
              <span style={styles.stepNumber}>1</span>
              <div style={styles.stepContent}>
                <p style={styles.stepTitle}>Turn On Hazard Indicators</p>
                <p style={styles.stepDesc}>Turn on double flashers to alert oncoming highway traffic 200m ahead.</p>
              </div>
            </div>

            <div style={styles.safetyStepItem}>
              <span style={styles.stepNumber}>2</span>
              <div style={styles.stepContent}>
                <p style={styles.stepTitle}>Wait Behind Crash Guardrails</p>
                <p style={styles.stepDesc}>Exit vehicle from the safe shoulder side and stand behind the barrier.</p>
              </div>
            </div>

            <div style={styles.safetyStepItem}>
              <span style={styles.stepNumber}>3</span>
              <div style={styles.stepContent}>
                <p style={styles.stepTitle}>Verify Arrival Handshake PIN</p>
                <p style={styles.stepDesc}>Only hand over keys after technician enters your 4-digit arrival PIN.</p>
              </div>
            </div>
          </div>
        </div>

        {/* ─── 7. SECONDARY QUICK ACTION HUB (3-TILE GRID) ──────────────────── */}
        <div style={styles.secondaryTilesGrid}>
          {/* Tile 1: Track Service */}
          <div 
            style={styles.actionTile}
            onClick={() => navigate('/request/radar')}
            title="Open Live Dispatch Sonar Radar"
          >
            <div style={styles.tileIconCircle}>
              <Navigation size={18} color="#0F172A" />
            </div>
            <span style={styles.tileTitle}>Track Service</span>
            <span style={styles.tileSub}>Live Radar</span>
          </div>

          {/* Tile 2: Trip History */}
          <div 
            style={styles.actionTile}
            onClick={() => navigate('/history')}
            title="Service History & GST Tax Invoices"
          >
            <div style={styles.tileIconCircle}>
              <FileText size={18} color="#0F172A" />
            </div>
            <span style={styles.tileTitle}>Trip History</span>
            <span style={styles.tileSub}>Tax Invoices</span>
          </div>

          {/* Tile 3: RapidFix Wallet */}
          <div 
            style={styles.actionTile}
            onClick={() => setWalletAlert(true)}
            title="Emergency Cashless Breakdown Balance"
          >
            <div style={styles.tileIconCircle}>
              <Wallet size={18} color="#0F172A" />
            </div>
            <span style={styles.tileTitle}>RF Wallet</span>
            <span style={styles.tileSub}>₹{(user?.walletBalance ?? 0).toLocaleString('en-IN')}</span>
          </div>
        </div>

      </div>

      {/* ─── 8. DEDICATED EMERGENCY FUEL ORDER MODAL ───────────────────────── */}
      <FuelOrderModal
        isOpen={isFuelModalOpen}
        onClose={() => setIsFuelModalOpen(false)}
      />

      {/* ─── 9. CUSTOMER PROFILE GATE MODAL (Post-OTP onboarding) ───────────── */}
      <ProfileGateModal
        isOpen={showProfileGate}
        onClose={handleDismissProfileGate}
      />

      {/* ─── 10. OPTIONAL EMERGENCY CONTACTS ONBOARDING & SETUP MODALS ─────────── */}
      <EmergencyOnboardingModal
        isOpen={showEmergencyOnboarding}
        onOpenSetup={handleOpenEmergencySetup}
        onDismiss={handleDismissEmergencyOnboarding}
      />

      <EmergencyContactsModal
        isOpen={showContactsModal}
        onClose={() => setShowContactsModal(false)}
      />

      {/* ─── 11. RAPIDFIX EMERGENCY WALLET MODAL ─────────────────────────────── */}
      <AlertModal
        isOpen={walletAlert}
        onClose={() => setWalletAlert(false)}
        type="info"
        title="RapidFix Emergency Wallet"
        message={`Available Balance: ₹${(user?.walletBalance ?? 0).toLocaleString('en-IN')}. Cashless breakdown rescue funds for ${user?.phone || user?.name || 'Customer'}.`}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES: MOBILE APP / PWA VIEWPORT STANDARD (MAX-WIDTH 480PX)
// 100% Theme Adherence: Pure White (#FFFFFF), Slate (#F8FAFC) & Midnight (#0F172A)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  appContainer: {
    minHeight: '100vh',
    backgroundColor: '#F8FAFC',
    paddingTop: '0.85rem',
    paddingBottom: '88px', // Prevents content clipping under fixed BottomNav
  },
  screenWrapper: {
    maxWidth: '480px',
    margin: '0 auto',
    padding: '0 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.95rem',
  },

  topHeroBannerSlot: {
    height: '72px',
    minHeight: '72px',
    marginBottom: '1rem',
  },
  activeOrderRightGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    flexShrink: 0,
  },
  compactSosBtn: {
    padding: '0.35rem 0.65rem',
    fontSize: '0.75rem',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    borderRadius: '8px',
    border: 'none',
    fontWeight: '800',
    cursor: 'pointer',
    flexShrink: 0,
  },
  // 1. In-flight active order banner
  activeOrderBanner: {
    height: '72px',
    minHeight: '72px',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderRadius: '16px',
    padding: '0.65rem 1rem',
    cursor: 'pointer',
    border: '1px solid #1E293B',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
  },
  activeOrderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    minWidth: 0,
    flex: 1,
  },
  radarPulseDot: {
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radarInnerDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#10B981',
  },
  activeOrderTag: {
    display: 'block',
    fontSize: '0.65rem',
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: '0.05em',
  },
  activeOrderTitle: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#FFFFFF',
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  activeOrderAction: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    color: '#FFFFFF',
    fontSize: '0.75rem',
    fontWeight: '700',
    flexShrink: 0,
  },

  // 2. Authoritative 24x7 Roadside Emergency banner
  emergencyBanner: {
    height: '72px',
    minHeight: '72px',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    borderRadius: '16px',
    padding: '0.65rem 1rem',
    border: '1px solid #1E293B',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
  },
  emergencyBannerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    minWidth: 0,
    flex: 1,
  },
  shieldIconWrap: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: '#1E293B',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bannerTextCol: {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
  },
  bannerTagRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: '0.9rem',
    fontWeight: '800',
    letterSpacing: '-0.01em',
  },
  bannerLiveTag: {
    backgroundColor: '#1E293B',
    color: '#94A3B8',
    fontSize: '0.65rem',
    fontWeight: '700',
    padding: '0.1rem 0.35rem',
    borderRadius: '4px',
  },
  bannerSubtitle: {
    color: '#94A3B8',
    fontSize: '0.725rem',
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  getHelpBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    border: 'none',
    padding: '0.5rem 0.85rem',
    borderRadius: '9999px',
    fontSize: '0.775rem',
    fontWeight: '700',
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'background-color 0.15s ease',
  },

  // 3. Primary action grid (2 cards)
  primaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.75rem',
  },
  actionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '0.95rem',
    display: 'flex',
    flexDirection: 'column',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
    transition: 'transform 0.15s ease, border-color 0.15s ease',
  },
  cardHeaderRow: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: '0.65rem',
  },
  cardIconWrap: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  etaBadge: {
    backgroundColor: '#F1F5F9',
    color: '#0F172A',
    border: '1px solid #E2E8F0',
    fontSize: '0.675rem',
    fontWeight: '700',
    padding: '0.2rem 0.45rem',
    borderRadius: '6px',
    letterSpacing: '-0.01em',
  },
  cardBody: {
    flex: 1,
    marginBottom: '0.65rem',
  },
  cardTitle: {
    fontSize: '0.95rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.25rem 0',
    letterSpacing: '-0.01em',
  },
  cardDesc: {
    fontSize: '0.725rem',
    color: '#64748B',
    lineHeight: 1.35,
    margin: 0,
  },
  cardFooter: {
    marginTop: 'auto',
  },
  cardActionLink: {
    fontSize: '0.775rem',
    fontWeight: '800',
    color: '#0F172A',
    display: 'inline-flex',
    alignItems: 'center',
  },



  // 5. Active Vehicle (My Garage) Card
  garageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '0.85rem 1rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
  },
  garageLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    minWidth: 0,
    flex: 1,
  },
  garageIconWrap: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  garageBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    marginBottom: '0.15rem',
  },
  garageTag: {
    fontSize: '0.625rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  verifiedChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.2rem',
    backgroundColor: '#DCFCE7',
    color: '#16A34A',
    border: '1px solid #BBF7D0',
    fontSize: '0.6rem',
    fontWeight: '700',
    padding: '0.05rem 0.35rem',
    borderRadius: '4px',
  },
  garageVehicleTitle: {
    fontSize: '0.85rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  garageVehicleSub: {
    fontSize: '0.7rem',
    color: '#64748B',
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  garageAction: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.2rem',
    flexShrink: 0,
  },
  garageActionText: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#0F172A',
  },

  // 6. Highway Breakdown Safety Rules Card
  safetyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '0.95rem',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
  },
  safetyHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.6rem',
    marginBottom: '0.75rem',
  },
  safetyIconBadge: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  safetyTitle: {
    fontSize: '0.85rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.1rem 0',
  },
  safetySub: {
    fontSize: '0.7rem',
    color: '#64748B',
    margin: 0,
  },
  safetyStepsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.55rem',
  },
  safetyStepItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
    backgroundColor: '#F8FAFC',
    padding: '0.6rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid #E2E8F0',
  },
  stepNumber: {
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: '0.675rem',
    fontWeight: '800',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepContent: {
    minWidth: 0,
    flex: 1,
  },
  stepTitle: {
    fontSize: '0.75rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.1rem 0',
  },
  stepDesc: {
    fontSize: '0.685rem',
    color: '#64748B',
    lineHeight: 1.3,
    margin: 0,
  },

  // 7. Secondary action utility hub (3 tiles)
  secondaryTilesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.65rem',
  },
  actionTile: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '0.75rem 0.5rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
    transition: 'all 0.15s ease',
  },
  tileIconCircle: {
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '0.4rem',
  },
  tileTitle: {
    fontSize: '0.75rem',
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 1.2,
    marginBottom: '0.15rem',
  },
  tileSub: {
    fontSize: '0.675rem',
    color: '#64748B',
    fontWeight: '600',
  },
};
