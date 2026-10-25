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
 * - ZERO green map tints or green overlays (crystal-clear street view)
 * - Map marker physically anchored to coordinates via native Google Maps Marker
 *   (NEVER drifts during pan or zoom)
 * - Pulse radar animation mathematically locked to GPS coordinates
 * - Floating interactive zoom controls (+ / - / re-center)
 * - Truthful database trust score handling (shows "New" if 0 jobs completed)
 * - Dedicated Partner Bottom Navigation Bar (Dashboard, Jobs, Earnings, Account)
 * ============================================================================
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Plus,
  Minus,
  Crosshair,
  LayoutDashboard,
  Truck,
  Wallet,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mechanicAPI } from '../../services/api';
import { 
  getDeviceCoordinates, 
  reverseGeocode, 
  loadGoogleMaps 
} from '../../services/locationService';

/**
 * Creates SVG Data URI Icon for Google Maps native Marker:
 * - 44px motorcycle badge with deep slate background (#0F172A), 2.5px white border, drop shadow
 * - Pill label beneath with "You (Online)" or "You (Standby)"
 * - Anchored at (46, 20) — the exact mathematical center of the motorcycle circle
 */
const createMechanicMarkerIcon = (maps, online) => {
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="92" height="66" viewBox="0 0 92 66">
  <defs>
    <filter id="rfShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.3"/>
    </filter>
  </defs>
  
  <!-- Outer subtle dashed ring when online -->
  ${online ? '<circle cx="46" cy="20" r="19" fill="none" stroke="#0F172A" stroke-width="1.5" stroke-opacity="0.35" stroke-dasharray="3 3"/>' : ''}
  
  <!-- Circular Badge -->
  <circle cx="46" cy="20" r="16" fill="#0F172A" stroke="#FFFFFF" stroke-width="2.5" filter="url(#rfShadow)"/>
  
  <!-- Motorcycle Icon -->
  <g transform="translate(36.5, 10.5) scale(0.8)">
    <circle cx="18.5" cy="17.5" r="3.2" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>
    <circle cx="5.5" cy="17.5" r="3.2" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>
    <circle cx="15" cy="5" r="1.2" fill="#FFFFFF"/>
    <path d="M12 17.5V14l-3-3 4-3 2 3h2" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  
  <!-- Label Pill -->
  <g filter="url(#rfShadow)">
    <rect x="6" y="43" width="80" height="18" rx="5" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
    <text x="46" y="56" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="700" fill="#0F172A">
      ${online ? 'You (Online)' : 'You (Standby)'}
    </text>
  </g>
</svg>
`;

  return {
    url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg.trim()),
    scaledSize: new maps.Size(92, 66),
    anchor: new maps.Point(46, 20),
  };
};

/**
 * Creates custom DOM element for Google Maps AdvancedMarkerElement:
 * Native HTML DOM element rendered with GPU acceleration on vector maps.
 */
const createMarkerDomElement = (online) => {
  const container = document.createElement('div');
  container.style.position = 'relative';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = 'center';
  container.style.cursor = 'default';

  container.innerHTML = `
    <div style="position: relative; display: flex; align-items: center; justify-content: center;">
      ${online ? '<div style="position: absolute; width: 44px; height: 44px; border-radius: 50%; border: 1.5px dashed #0F172A; opacity: 0.35;"></div>' : ''}
      <div style="width: 36px; height: 36px; border-radius: 50%; background-color: #0F172A; display: flex; align-items: center; justify-content: center; border: 2.5px solid #FFFFFF; box-shadow: 0 4px 10px rgba(15, 23, 42, 0.35);">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="18.5" cy="17.5" r="3.5"/>
          <circle cx="5.5" cy="17.5" r="3.5"/>
          <circle cx="15" cy="5" r="1"/>
          <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
        </svg>
      </div>
    </div>
    <div style="margin-top: 4px; font-size: 10px; font-weight: 700; color: #0F172A; background-color: #FFFFFF; padding: 2px 8px; border-radius: 6px; border: 1px solid #E2E8F0; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1); white-space: nowrap; font-family: Inter, sans-serif;">
      ${online ? 'You (Online)' : 'You (Standby)'}
    </div>
  `;
  return container;
};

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

  // Duty Toggle Interactive State
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState(null);
  const [isOnline, setIsOnline] = useState(user?.isOnline ?? false);

  // ───────────────────────────────────────────────────────────────────────────
  // 2. LIVE COMPULSORY GEOLOCATION STATE
  // ───────────────────────────────────────────────────────────────────────────
  const [coords, setCoords] = useState(null); // { latitude, longitude }
  const [currentAddress, setCurrentAddress] = useState('');
  const [isLocating, setIsLocating] = useState(true);
  const [locationPermissionDenied, setLocationPermissionDenied] = useState(false);

  // Map DOM Container Ref & Google Maps Instances
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerInstanceRef = useRef(null);
  const pulseCircleRef = useRef(null);
  const pulseTimerRef = useRef(null);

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
   * Initialize Google Maps with Hardware-Accelerated Native Marker:
   * Physically anchored to the geographic coordinates so it NEVER drifts on pan or zoom.
   */
  useEffect(() => {
    if (!coords || !mapRef.current) return;

    let isMounted = true;

    const initMap = async () => {
      try {
        const maps = await loadGoogleMaps();
        if (!isMounted || !mapRef.current) return;

        const center = new maps.LatLng(coords.latitude, coords.longitude);

        if (!mapInstanceRef.current) {
          // Initialize Clean Google Map with modern vector engine mapId
          mapInstanceRef.current = new maps.Map(mapRef.current, {
            center,
            zoom: 15,
            mapId: 'rapidfix_radar_map',
            disableDefaultUI: true,
            zoomControl: false,
            gestureHandling: 'greedy',
            styles: [
              { featureType: 'poi', stylers: [{ visibility: 'on' }] },
              { featureType: 'transit', stylers: [{ visibility: 'on' }] },
            ]
          });

          // 1. Radar Pulse Circle (Centered at GPS coordinate, neutral dark slate, ZERO green tint)
          pulseCircleRef.current = new maps.Circle({
            strokeColor: '#0F172A',
            strokeOpacity: isOnline ? 0.4 : 0,
            strokeWeight: 1.5,
            fillColor: '#0F172A',
            fillOpacity: isOnline ? 0.04 : 0,
            map: mapInstanceRef.current,
            center,
            radius: 80,
          });

          // 2. Hardware-accelerated Marker (AdvancedMarkerElement modern API with maps.Marker fallback)
          if (maps.marker && maps.marker.AdvancedMarkerElement) {
            markerInstanceRef.current = new maps.marker.AdvancedMarkerElement({
              position: center,
              map: mapInstanceRef.current,
              content: createMarkerDomElement(isOnline),
              zIndex: 100,
            });
          } else {
            markerInstanceRef.current = new maps.Marker({
              position: center,
              map: mapInstanceRef.current,
              icon: createMechanicMarkerIcon(maps, isOnline),
              zIndex: 100,
              optimized: false,
            });
          }
        } else {
          // Re-center smoothly and sync marker & circle
          mapInstanceRef.current.panTo(center);
          if (markerInstanceRef.current) {
            if (maps.marker && markerInstanceRef.current instanceof maps.marker.AdvancedMarkerElement) {
              markerInstanceRef.current.position = center;
              markerInstanceRef.current.content = createMarkerDomElement(isOnline);
            } else if (markerInstanceRef.current.setPosition) {
              markerInstanceRef.current.setPosition(center);
              markerInstanceRef.current.setIcon(createMechanicMarkerIcon(maps, isOnline));
            }
          }
          pulseCircleRef.current?.setCenter(center);
          pulseCircleRef.current?.setOptions({
            strokeOpacity: isOnline ? 0.4 : 0,
            fillOpacity: isOnline ? 0.04 : 0,
          });
        }

        // 3. Smooth Radar Pulse Animation (Centered exactly on GPS coordinates)
        if (pulseTimerRef.current) {
          clearInterval(pulseTimerRef.current);
          pulseTimerRef.current = null;
        }

        if (isOnline && pulseCircleRef.current) {
          let currentRadius = 60;
          let currentOpacity = 0.4;
          pulseTimerRef.current = setInterval(() => {
            currentRadius += 5;
            currentOpacity -= 0.015;
            if (currentRadius > 180) {
              currentRadius = 60;
              currentOpacity = 0.4;
            }
            if (pulseCircleRef.current) {
              pulseCircleRef.current.setRadius(currentRadius);
              pulseCircleRef.current.setOptions({
                strokeOpacity: Math.max(0, currentOpacity),
                fillOpacity: Math.max(0, currentOpacity * 0.1),
              });
            }
          }, 80);
        }
      } catch (mapErr) {
        console.warn('Google Maps initialization fallback:', mapErr);
      }
    };

    initMap();

    return () => {
      isMounted = false;
      if (pulseTimerRef.current) {
        clearInterval(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
    };
  }, [coords, isOnline]);

  /**
   * Map Zoom Controls
   */
  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      const nextZoom = (mapInstanceRef.current.getZoom() || 15) + 1;
      mapInstanceRef.current.setZoom(nextZoom);
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      const nextZoom = (mapInstanceRef.current.getZoom() || 15) - 1;
      mapInstanceRef.current.setZoom(nextZoom);
    }
  };

  const handleRecenter = () => {
    if (mapInstanceRef.current && coords) {
      const center = new window.google.maps.LatLng(coords.latitude, coords.longitude);
      mapInstanceRef.current.panTo(center);
      mapInstanceRef.current.setZoom(16);
    }
  };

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
  // If mechanic has not completed any rated jobs yet, display "New" (no fabricated 4.8)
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

            {/* Smooth Sliding Switch */}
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

        {/* ─── 2. LIVE MAP DISCOVERY RADAR (STRICTLY NEUTRAL THEME) ─────────── */}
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
                {isOnline ? 'RADAR ACTIVE' : 'STANDBY'}
              </span>
            </div>
          </div>

          {/* Clean Map Viewport (Strictly NO Green Tint Overlays) */}
          <div style={styles.mapContainer}>
            {/* Real Map Canvas DOM Target */}
            <div ref={mapRef} style={styles.mapCanvas} />

            {/* Fallback OpenStreetMap View if Google Maps API is offline */}
            {!window.google?.maps && coords && (
              <iframe
                title="OpenStreetMap Live Radar"
                style={styles.osmIframe}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords.longitude - 0.02}%2C${coords.latitude - 0.015}%2C${coords.longitude + 0.02}%2C${coords.latitude + 0.015}&layer=mapnik&marker=${coords.latitude}%2C${coords.longitude}`}
              />
            )}

            {/* Floating Interactive Zoom Controls */}
            <div style={styles.mapZoomControls}>
              <button onClick={handleZoomIn} style={styles.zoomBtn} title="Zoom In">
                <Plus size={15} color="#0F172A" />
              </button>
              <button onClick={handleZoomOut} style={styles.zoomBtn} title="Zoom Out">
                <Minus size={15} color="#0F172A" />
              </button>
              <button onClick={handleRecenter} style={styles.zoomBtn} title="Re-center on My Location">
                <Crosshair size={14} color="#0F172A" />
              </button>
            </div>
          </div>

          {/* Radar Status Footer Text (Neutral Slate Colors) */}
          <div style={styles.radarFooterStrip}>
            <Radio size={14} color="#64748B" />
            <span style={styles.radarFooterText}>
              {isOnline 
                ? 'Radar Active • Listening for roadside breakdown requests within 5 km' 
                : 'Standby • Switch duty online to receive emergency dispatches'}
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

      {/* Animations */}
      <style>{`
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

  // 2. Radar Card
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
  mapContainer: {
    position: 'relative',
    height: '260px',
    borderRadius: '14px',
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    marginBottom: '0.75rem'
  },
  mapCanvas: {
    width: '100%',
    height: '100%'
  },
  osmIframe: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    border: 'none'
  },

  // Zoom Controls Overlay
  mapZoomControls: {
    position: 'absolute',
    top: '10px',
    right: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    zIndex: 10
  },
  zoomBtn: {
    width: '32px',
    height: '32px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.1)',
    transition: 'all 0.15s ease'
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
