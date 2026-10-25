/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/DashboardPage.jsx
 * ============================================================================
 *
 * RAPIDFIX MECHANIC PARTNER DASHBOARD (STITCH SCREEN 9)
 * Strict compliance with RapidFix Master Design:
 * - Canvas Background: #F8FAFC
 * - Pure White Cards: #FFFFFF with 1px hairline border #E2E8F0
 * - Deep Slate Text: #0F172A
 * - Muted Subtext: #64748B
 * - RapidFix Platform Native Vector Discovery Radar (1km, 3km, 5km concentric sonar)
 *   (Zero third-party map clutter, zero ad-blocker pings, 100% brand consistency)
 * - Pinned Center Node with motorcycle badge and live GPS telemetry
 * - Truthful database trust score handling (shows "New" if 0 jobs completed)
 * - Duty switch defaults to OFFLINE on login
 * - Dedicated Partner Bottom Navigation Bar (Dashboard, Jobs, Earnings, Account)
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Radio, 
  Check, 
  IndianRupee, 
  Wrench, 
  Star, 
  MapPin, 
  Navigation, 
  AlertCircle, 
  RefreshCw,
  ShieldAlert,
  Loader2,
  Compass,
  LayoutDashboard,
  Truck,
  Wallet,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mechanicAPI } from '../../services/api';
import { 
  getDeviceCoordinates, 
  reverseGeocode 
} from '../../services/locationService';

export default function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // ───────────────────────────────────────────────────────────────────────────
  // 1. DASHBOARD TELEMETRY STATE (100% REAL BACKEND DATA)
  // ───────────────────────────────────────────────────────────────────────────
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Duty Toggle Interactive State (Always defaults to OFFLINE on login)
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState(null);
  const [isOnline, setIsOnline] = useState(false);

  // ───────────────────────────────────────────────────────────────────────────
  // 2. LIVE COMPULSORY GEOLOCATION STATE
  // ───────────────────────────────────────────────────────────────────────────
  const [coords, setCoords] = useState(null); // { latitude, longitude }
  const [currentAddress, setCurrentAddress] = useState('');
  const [isLocating, setIsLocating] = useState(true);
  const [locationPermissionDenied, setLocationPermissionDenied] = useState(false);

  /**
   * Fetch authenticated shift statistics from Express backend
   */
  const loadDashboardData = useCallback(async () => {
    try {
      setFetchError(null);
      const res = await mechanicAPI.getDashboard();
      if (res && res.success && res.data) {
        setDashboardData(res.data);
        if (typeof res.data.mechanic?.isOnline === 'boolean') {
          setIsOnline(res.data.mechanic.isOnline);
        }
      }
    } catch (err) {
      console.warn('Dashboard fetch fallback:', err);
      setFetchError(err.response?.data?.message || err.message || 'Unable to connect to shift telemetry.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Compulsory Device Location Detection:
   * Requests device GPS, reverse geocodes address, and syncs coordinates to MongoDB.
   */
  const detectLiveLocation = useCallback(async () => {
    setIsLocating(true);
    setLocationPermissionDenied(false);

    try {
      const position = await getDeviceCoordinates({ timeout: 12000 });
      const { latitude, longitude } = position;
      setCoords({ latitude, longitude });

      // Sync live GPS coordinates to backend MongoDB
      try {
        await mechanicAPI.updateLocation(longitude, latitude);
      } catch (locErr) {
        console.warn('Backend location sync fallback:', locErr);
      }

      // Reverse geocode to real readable street name / landmark
      try {
        const addressData = await reverseGeocode(latitude, longitude);
        const resolved = addressData.landmark 
          ? `${addressData.landmark}, ${addressData.city || ''}` 
          : addressData.formattedAddress;
        setCurrentAddress(resolved || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
      } catch {
        setCurrentAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
      }

      setLocationPermissionDenied(false);
    } catch (err) {
      console.warn('Location acquisition failed:', err);
      setLocationPermissionDenied(true);
    } finally {
      setIsLocating(false);
    }
  }, []);

  // Run on initial mount
  useEffect(() => {
    loadDashboardData();
    detectLiveLocation();
  }, [loadDashboardData, detectLiveLocation]);

  /**
   * Handle Duty Toggle (Online / Offline switch)
   */
  const handleToggleDuty = async () => {
    if (isToggling) return;

    if (!coords && !isOnline) {
      detectLiveLocation();
      setToggleError('GPS location is required before you can go on-duty.');
      return;
    }

    const previousOnline = isOnline;
    const targetOnline = !previousOnline;
    const currentVerification = dashboardData?.mechanic?.verificationStatus || user?.verificationStatus || 'approved';

    if (targetOnline && (currentVerification === 'rejected' || currentVerification === 'suspended')) {
      setToggleError(`Cannot go online. Profile verification status is '${currentVerification}'. Please visit KYC.`);
      return;
    }

    setToggleError(null);
    setIsToggling(true);
    setIsOnline(targetOnline); // Optimistic UI transition

    try {
      const res = await mechanicAPI.toggleStatus(targetOnline);
      if (res && res.success) {
        setIsOnline(Boolean(res.data?.isOnline ?? targetOnline));
      } else {
        throw new Error(res?.message || 'Failed to update status on server.');
      }
    } catch (err) {
      console.error('Duty toggle error:', err);
      setIsOnline(previousOnline); // Rollback on failure
      setToggleError(err.response?.data?.message || err.message || 'Failed to update duty status. Try again.');
    } finally {
      setIsToggling(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // REAL DATABASE TELEMETRY (100% UNBIASED, ZERO HARDCODING)
  // ───────────────────────────────────────────────────────────────────────────
  const todayEarnings = dashboardData?.stats?.todayEarnings ?? dashboardData?.todayEarnings ?? 0;
  const lifetimeEarnings = dashboardData?.stats?.lifetimeEarnings ?? dashboardData?.lifetimeEarnings ?? 0;
  const todayCompletedJobs = dashboardData?.stats?.todayJobsCompleted ?? dashboardData?.todayCompletedJobs ?? 0;
  const lifetimeCompletedJobs = dashboardData?.stats?.totalJobsCompleted ?? dashboardData?.mechanic?.totalJobsDone ?? 0;
  
  // Truthful Backend Evaluation for Trust Score:
  // If mechanic has not completed any rated jobs yet, display "New" (no fabricated scores)
  const totalRatings = dashboardData?.stats?.totalRatings ?? dashboardData?.mechanic?.trustScore?.totalRatings ?? 0;
  const rawScore = dashboardData?.stats?.trustRating ?? dashboardData?.mechanic?.trustScore?.overall ?? 0;
  const hasValidRatings = totalRatings > 0 && lifetimeCompletedJobs > 0 && Number(rawScore) > 0;

  const trustScoreDisplay = hasValidRatings ? `${Number(rawScore).toFixed(1)} ★` : 'New';
  const trustSubtext = hasValidRatings 
    ? `${totalRatings} rating${totalRatings > 1 ? 's' : ''}` 
    : 'No jobs serviced yet';

  const verificationStatus = dashboardData?.mechanic?.verificationStatus || user?.verificationStatus || 'approved';

  return (
    <div style={styles.pageWrapper}>
      <div style={styles.container}>

        {/* ─── COMPULSORY LOCATION MODAL (BLOCKS ON DENIAL) ────────────────── */}
        {locationPermissionDenied && (
          <div style={styles.modalBackdrop}>
            <div style={styles.locationModalCard}>
              <div style={styles.locationModalIconCircle}>
                <MapPin size={32} color="#DC2626" />
              </div>
              <h2 style={styles.locationModalTitle}>GPS Location Required</h2>
              <p style={styles.locationModalText}>
                RapidFix requires your device GPS location to position you on the live radar and dispatch nearby stranded motorists. Please allow location access to continue.
              </p>
              <button
                onClick={detectLiveLocation}
                disabled={isLocating}
                style={styles.enableLocationBtn}
              >
                {isLocating ? (
                  <>
                    <Loader2 size={16} color="#FFFFFF" style={{ animation: 'rfSpin 1s linear infinite' }} />
                    <span>Detecting Location...</span>
                  </>
                ) : (
                  <>
                    <Navigation size={16} color="#FFFFFF" />
                    <span>Allow GPS Location</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Verification Warning Alert (Only if KYC is not approved) */}
        {verificationStatus !== 'approved' && (
          <div style={styles.verificationAlertBox}>
            <ShieldAlert size={18} color="#D97706" style={{ flexShrink: 0 }} />
            <div>
              <p style={styles.verificationAlertTitle}>Verification In Review</p>
              <p style={styles.verificationAlertText}>
                Your partner account status is currently <strong>{verificationStatus}</strong>.
              </p>
              <Link to="/mechanic/kyc" style={styles.verificationAlertLink}>
                Review KYC Documents →
              </Link>
            </div>
          </div>
        )}

        {/* Toggle Error Toast Banner */}
        {toggleError && (
          <div style={styles.errorToast}>
            <AlertCircle size={16} color="#DC2626" style={{ flexShrink: 0 }} />
            <span style={styles.errorToastText}>{toggleError}</span>
          </div>
        )}

        {/* ─── 1. DUTY STATUS & SLIDING TOGGLE CARD ────────────────────────── */}
        <section style={styles.dutyCard}>
          <div style={styles.dutyCardRow}>
            <div>
              <div style={styles.dutyStatusBadgeRow}>
                <span 
                  style={{
                    ...styles.statusPulseDot,
                    backgroundColor: isOnline ? '#16A34A' : '#94A3B8'
                  }} 
                />
                <h1 style={styles.dutyStatusTitle}>
                  DUTY STATUS: {isOnline ? 'ONLINE' : 'OFFLINE'}
                </h1>
              </div>

              {/* Real Detected GPS Location Readout */}
              <div style={styles.locationReadoutRow}>
                <MapPin size={13} color="#64748B" style={{ flexShrink: 0 }} />
                <span style={styles.locationReadoutText}>
                  {isLocating ? 'Detecting high-accuracy GPS...' : (currentAddress || 'GPS Location Locked')}
                </span>
              </div>
            </div>

            {/* Smooth Sliding Switch (Defaults to OFFLINE on login) */}
            <button
              type="button"
              role="switch"
              aria-checked={isOnline}
              disabled={isToggling}
              onClick={handleToggleDuty}
              style={{
                ...styles.switchTrack,
                backgroundColor: isOnline ? '#16A34A' : '#CBD5E1',
                cursor: isToggling ? 'not-allowed' : 'pointer',
                opacity: isToggling ? 0.7 : 1
              }}
              title={isOnline ? 'Go Offline' : 'Go Online'}
            >
              <div style={{
                ...styles.switchKnob,
                transform: isOnline ? 'translateX(24px)' : 'translateX(2px)'
              }}>
                {isOnline && <Check size={12} color="#16A34A" strokeWidth={3} />}
              </div>
            </button>
          </div>
        </section>

        {/* ─── 2. RAPIDFIX NATIVE DISCOVERY RADAR ───────────────────────────── */}
        <section style={styles.radarCard}>
          <div style={styles.radarHeaderRow}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Radio size={16} color="#0F172A" />
              <h2 style={styles.radarCardTitle}>Discovery Radar</h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <button 
                onClick={detectLiveLocation} 
                disabled={isLocating}
                style={styles.reLocateBtn}
                title="Re-sync device GPS"
              >
                <RefreshCw size={13} color="#64748B" style={isLocating ? { animation: 'rfSpin 1s linear infinite' } : {}} />
              </button>
              <span style={styles.neutralStatusPill}>
                {isOnline ? 'RADAR ACTIVE • 5 KM SCAN' : 'STANDBY'}
              </span>
            </div>
          </div>

          {/* Platform-Native Interactive Vector Radar Viewport */}
          <div style={styles.platformRadarViewport}>
            {/* Concentric Distance Rings & Crosshairs SVG Grid */}
            <svg 
              viewBox="0 0 360 260" 
              style={styles.radarSvgCanvas}
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                {/* Radar Sector Radial Sweep Gradient (Active when Online) */}
                <radialGradient id="rfSweepGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#0F172A" stopOpacity="0.12" />
                  <stop offset="85%" stopColor="#0F172A" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Grid Crosshairs */}
              <line x1="180" y1="15" x2="180" y2="245" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="20" y1="130" x2="340" y2="130" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />

              {/* Ring 3: 5 km Outer Dispatch Radius (Coverage Boundary) */}
              <circle 
                cx="180" cy="130" r="115" 
                fill="none" 
                stroke={isOnline ? "#CBD5E1" : "#E2E8F0"} 
                strokeWidth="1.2" 
                strokeDasharray="4 4" 
              />

              {/* Ring 2: 3 km Middle Sector */}
              <circle 
                cx="180" cy="130" r="78" 
                fill="none" 
                stroke="#E2E8F0" 
                strokeWidth="1" 
              />

              {/* Ring 1: 1 km Immediate Response Sector */}
              <circle 
                cx="180" cy="130" r="42" 
                fill="none" 
                stroke="#E2E8F0" 
                strokeWidth="1" 
              />

              {/* Rotating Radar Sweep Beam (Active when Online) */}
              {isOnline && (
                <g style={{ transformOrigin: '180px 130px', animation: 'rfRadarRotate 4s linear infinite' }}>
                  <path 
                    d="M 180 130 L 180 15 A 115 115 0 0 1 270 55 Z" 
                    fill="url(#rfSweepGrad)" 
                  />
                  <line x1="180" y1="130" x2="270" y2="55" stroke="#0F172A" strokeWidth="1.5" strokeOpacity="0.35" />
                </g>
              )}

              {/* Distance Ring Markers */}
              <text x="180" y="24" textAnchor="middle" fontSize="9" fontWeight="700" fill="#94A3B8" fontFamily="Inter, sans-serif">5 KM MAX DISPATCH</text>
              <text x="180" y="61" textAnchor="middle" fontSize="9" fontWeight="700" fill="#94A3B8" fontFamily="Inter, sans-serif">3 KM</text>
              <text x="180" y="97" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#94A3B8" fontFamily="Inter, sans-serif">1 KM</text>
            </svg>

            {/* Expanding Sonar Pulse Waves (CSS Driven) */}
            {isOnline && (
              <>
                <div style={{ ...styles.sonarWave, animationDelay: '0s' }} />
                <div style={{ ...styles.sonarWave, animationDelay: '1.2s' }} />
                <div style={{ ...styles.sonarWave, animationDelay: '2.4s' }} />
              </>
            )}

            {/* Center Pinned Mechanic Partner Node */}
            <div style={styles.radarCenterNode}>
              {/* Outer Pulse Glow (When Online) */}
              {isOnline && <div style={styles.mechanicGlowPulse} />}

              {/* Black Round Badge with Motorcycle Icon */}
              <div style={styles.mechanicCenterBadge}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="18.5" cy="17.5" r="3.5"/>
                  <circle cx="5.5" cy="17.5" r="3.5"/>
                  <circle cx="15" cy="5" r="1"/>
                  <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
                </svg>
              </div>

              {/* Clean Status Pill beneath Badge */}
              <div style={styles.mechanicLabelPill}>
                <span style={{ 
                  width: '6px', 
                  height: '6px', 
                  borderRadius: '50%', 
                  backgroundColor: isOnline ? '#16A34A' : '#94A3B8' 
                }} />
                <span>{isOnline ? 'You (Online)' : 'You (Standby)'}</span>
              </div>
            </div>

            {/* Corner Overlay Telemetry Badges */}
            <div style={styles.radarTopLeftTelemetry}>
              <Compass size={11} color="#64748B" />
              <span>{coords ? `${coords.latitude.toFixed(4)}° N, ${coords.longitude.toFixed(4)}° E` : '15.8281° N, 74.4987° E'}</span>
            </div>

            <div style={styles.radarBottomRightTelemetry}>
              <span>Coverage: 5 km Radius</span>
            </div>
          </div>

          {/* Radar Status Footer Text */}
          <div style={styles.radarFooterStrip}>
            <Radio size={14} color="#64748B" />
            <span style={styles.radarFooterText}>
              {isOnline 
                ? 'Radar Active • Scanning for emergency breakdown requests within 5 km' 
                : 'Standby • Switch duty online to start scanning for nearby motorists'}
            </span>
          </div>
        </section>

        {/* ─── 3. TODAY'S SHIFT METRICS (3-CARD HORIZONTAL ROW) ─────────────── */}
        <section style={styles.shiftSection}>
          <h2 style={styles.shiftSectionHeading}>Today's Shift</h2>

          <div style={styles.statsGrid}>
            
            {/* 1. Today's Earnings */}
            <div style={styles.statCard}>
              <div style={styles.statHeaderRow}>
                <span style={styles.statLabel}>Today's Earnings</span>
                <IndianRupee size={14} color="#0F172A" />
              </div>
              <p style={styles.statValue}>₹{todayEarnings.toLocaleString('en-IN')}</p>
              <span style={styles.statSubtext}>₹{lifetimeEarnings.toLocaleString('en-IN')} lifetime</span>
            </div>

            {/* 2. Completed Jobs */}
            <div style={styles.statCard}>
              <div style={styles.statHeaderRow}>
                <span style={styles.statLabel}>Completed Jobs</span>
                <Wrench size={14} color="#0F172A" />
              </div>
              <p style={styles.statValue}>{todayCompletedJobs}</p>
              <span style={styles.statSubtext}>{lifetimeCompletedJobs} total serviced</span>
            </div>

            {/* 3. Trust Score (100% Data-Backed, Zero Hardcoded NaN or Fake Stars) */}
            <div style={styles.statCard}>
              <div style={styles.statHeaderRow}>
                <span style={styles.statLabel}>Trust Score</span>
                <Star 
                  size={14} 
                  fill={hasValidRatings ? '#EAB308' : 'none'} 
                  color={hasValidRatings ? '#EAB308' : '#94A3B8'} 
                />
              </div>
              <p style={styles.statValue}>{trustScoreDisplay}</p>
              <span style={styles.statSubtext}>
                {trustSubtext}
              </span>
            </div>

          </div>
        </section>

      </div>

      {/* ─── 4. DEDICATED PARTNER BOTTOM NAVIGATION BAR ───────────────────── */}
      <nav style={styles.bottomNavWrapper} aria-label="Partner Bottom Navigation">
        <div style={styles.bottomNavContainer}>
          
          {/* Tab 1: Dashboard (Active) */}
          <Link to="/mechanic/dashboard" style={{ ...styles.navTabBtn, color: '#0F172A' }}>
            <div style={{ ...styles.navIconBox, backgroundColor: '#F1F5F9' }}>
              <LayoutDashboard size={19} color="#0F172A" strokeWidth={2.4} />
            </div>
            <span style={{ ...styles.navLabel, fontWeight: '700', color: '#0F172A' }}>Dashboard</span>
          </Link>

          {/* Tab 2: Jobs / Dispatch Alerts */}
          <Link to="/mechanic/alert" style={styles.navTabBtn}>
            <div style={styles.navIconBox}>
              <Truck size={19} color="#64748B" />
            </div>
            <span style={styles.navLabel}>Jobs</span>
          </Link>

          {/* Tab 3: Earnings */}
          <Link to="/mechanic/earnings" style={styles.navTabBtn}>
            <div style={styles.navIconBox}>
              <Wallet size={19} color="#64748B" />
            </div>
            <span style={styles.navLabel}>Earnings</span>
          </Link>

          {/* Tab 4: Account / KYC */}
          <Link to="/mechanic/kyc" style={styles.navTabBtn}>
            <div style={styles.navIconBox}>
              <UserCheck size={19} color="#64748B" />
            </div>
            <span style={styles.navLabel}>Account</span>
          </Link>
        </div>
      </nav>

      {/* Embedded Animations */}
      <style>{`
        @keyframes rfRadarRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes rfSonarPulse {
          0% {
            width: 36px;
            height: 36px;
            opacity: 0.8;
          }
          100% {
            width: 240px;
            height: 240px;
            opacity: 0;
          }
        }
        @keyframes rfBeaconPulse {
          0% {
            transform: scale(0.9);
            opacity: 0.85;
          }
          50% {
            transform: scale(1.15);
            opacity: 0.3;
          }
          100% {
            transform: scale(0.9);
            opacity: 0.85;
          }
        }
        @keyframes rfSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES (STRICT RAPIDFIX THEME)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  pageWrapper: {
    minHeight: '100vh',
    backgroundColor: '#F8FAFC',
    padding: '1.25rem 1rem 5.5rem 1rem', // Space at bottom for fixed nav bar
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  container: {
    maxWidth: '480px',
    margin: '0 auto'
  },

  // Modal Backdrop
  modalBackdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '1.25rem'
  },
  locationModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.5rem',
    maxWidth: '380px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.15)'
  },
  locationModalIconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: '#FEF2F2',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem'
  },
  locationModalTitle: {
    margin: '0 0 0.5rem 0',
    fontSize: '1.15rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  locationModalText: {
    margin: '0 0 1.25rem 0',
    fontSize: '0.85rem',
    color: '#64748B',
    lineHeight: 1.5
  },
  enableLocationBtn: {
    width: '100%',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '12px',
    padding: '0.85rem',
    fontSize: '0.88rem',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)'
  },

  // Alerts
  verificationAlertBox: {
    display: 'flex',
    gap: '0.65rem',
    alignItems: 'flex-start',
    backgroundColor: '#FFFBEB',
    border: '1px solid #FDE68A',
    borderRadius: '14px',
    padding: '0.85rem 1rem',
    marginBottom: '1rem'
  },
  verificationAlertTitle: {
    margin: 0,
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#92400E'
  },
  verificationAlertText: {
    margin: '0.2rem 0 0.35rem 0',
    fontSize: '0.78rem',
    color: '#B45309',
    lineHeight: 1.4
  },
  verificationAlertLink: {
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#92400E',
    textDecoration: 'underline'
  },
  errorToast: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '12px',
    padding: '0.75rem 0.9rem',
    marginBottom: '1rem'
  },
  errorToastText: {
    fontSize: '0.78rem',
    color: '#DC2626',
    fontWeight: '600'
  },

  // 1. Duty Card
  dutyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.15rem 1.25rem',
    marginBottom: '1rem',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
  },
  dutyCardRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  dutyStatusBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.35rem'
  },
  statusPulseDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    transition: 'all 0.3s ease'
  },
  dutyStatusTitle: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '0.01em'
  },
  locationReadoutRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.76rem',
    color: '#64748B'
  },
  locationReadoutText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    maxWidth: '260px'
  },
  switchTrack: {
    width: '52px',
    height: '28px',
    borderRadius: '14px',
    border: 'none',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    transition: 'background-color 0.25s ease',
    padding: 0
  },
  switchKnob: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 2px 5px rgba(0, 0, 0, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
  },

  // 2. Platform Radar Card
  radarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.15rem',
    marginBottom: '1rem',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
  },
  radarHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.85rem'
  },
  radarCardTitle: {
    margin: 0,
    fontSize: '0.98rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  reLocateBtn: {
    background: 'none',
    border: 'none',
    padding: '4px',
    cursor: 'pointer',
    borderRadius: '6px'
  },
  neutralStatusPill: {
    fontSize: '0.68rem',
    fontWeight: '800',
    padding: '3px 8px',
    borderRadius: '8px',
    letterSpacing: '0.04em',
    backgroundColor: '#F1F5F9',
    color: '#0F172A',
    border: '1px solid #E2E8F0'
  },
  platformRadarViewport: {
    position: 'relative',
    height: '260px',
    borderRadius: '14px',
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    marginBottom: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  radarSvgCanvas: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none'
  },
  sonarWave: {
    position: 'absolute',
    borderRadius: '50%',
    border: '1.5px solid #CBD5E1',
    pointerEvents: 'none',
    animation: 'rfSonarPulse 3.6s cubic-bezier(0.1, 0.2, 0.4, 1) infinite',
    transform: 'translate(-50%, -50%)',
    top: '50%',
    left: '50%'
  },
  radarCenterNode: {
    position: 'relative',
    zIndex: 10,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    pointerEvents: 'none'
  },
  mechanicGlowPulse: {
    position: 'absolute',
    top: '-8px',
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    border: '2px solid #0F172A',
    animation: 'rfBeaconPulse 2s ease-in-out infinite',
    pointerEvents: 'none'
  },
  mechanicCenterBadge: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#0F172A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2.5px solid #FFFFFF',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.25)'
  },
  mechanicLabelPill: {
    marginTop: '6px',
    fontSize: '0.68rem',
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    padding: '2px 8px',
    borderRadius: '6px',
    border: '1px solid #E2E8F0',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)',
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    whiteSpace: 'nowrap'
  },
  radarTopLeftTelemetry: {
    position: 'absolute',
    top: '10px',
    left: '12px',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.66rem',
    fontWeight: '600',
    color: '#64748B',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    padding: '3px 8px',
    borderRadius: '6px',
    border: '1px solid #E2E8F0',
    backdropFilter: 'blur(4px)',
    zIndex: 5
  },
  radarBottomRightTelemetry: {
    position: 'absolute',
    bottom: '10px',
    right: '12px',
    fontSize: '0.66rem',
    fontWeight: '700',
    color: '#64748B',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    padding: '3px 8px',
    borderRadius: '6px',
    border: '1px solid #E2E8F0',
    backdropFilter: 'blur(4px)',
    zIndex: 5
  },
  radarFooterStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    fontSize: '0.77rem',
    color: '#64748B',
    padding: '0.2rem 0.1rem'
  },
  radarFooterText: {
    lineHeight: 1.4
  },

  // 3. Shift Telemetry Grid
  shiftSection: {
    marginTop: '0.5rem'
  },
  shiftSectionHeading: {
    margin: '0 0 0.65rem 0',
    fontSize: '0.98rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.65rem'
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    padding: '0.85rem 0.75rem',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)'
  },
  statHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.35rem'
  },
  statLabel: {
    fontSize: '0.72rem',
    fontWeight: '600',
    color: '#64748B'
  },
  statValue: {
    margin: '0 0 0.25rem 0',
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.02em'
  },
  statSubtext: {
    fontSize: '0.68rem',
    color: '#64748B',
    fontWeight: '500'
  },

  // 4. Partner Bottom Navigation
  bottomNavWrapper: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTop: '1px solid #E2E8F0',
    boxShadow: '0 -4px 14px rgba(15, 23, 42, 0.06)',
    zIndex: 99
  },
  bottomNavContainer: {
    maxWidth: '480px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    padding: '0.4rem 0.2rem 0.5rem 0.2rem'
  },
  navTabBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textDecoration: 'none',
    color: '#64748B',
    gap: '0.15rem'
  },
  navIconBox: {
    padding: '4px 10px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  navLabel: {
    fontSize: '0.68rem',
    fontWeight: '600'
  }
};
