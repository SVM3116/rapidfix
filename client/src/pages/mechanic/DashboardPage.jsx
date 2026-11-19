/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/DashboardPage.jsx
 * ============================================================================
 *
 * RAPIDFIX MECHANIC PARTNER DASHBOARD (STITCH SCREEN 9) — REBUILT PWA COCKPIT
 *
 * ARCHITECTURAL DESIGN:
 * 1. Mobile-First Tactical Command Cockpit for roadside emergency partners.
 * 2. 100% Real Database Telemetry (MongoDB Atlas via mechanicAPI.getDashboard).
 * 3. Live Hardware-Accelerated Google Maps Discovery Radar HUD:
 *    - Native Google Maps Marker mathematically anchored to GPS coordinates.
 *    - Dynamic coverage radius selector (3 km / 5 km / 10 km).
 *    - Street Roadmap vs. Satellite Imagery toggle.
 *    - Smooth re-center and zoom controls.
 * 4. 2-Card Balanced Shift Performance Grid (eliminating squished 3-column layout).
 * 5. Interactive Roadside Gear & Equipment Readiness Checklist (persisted locally).
 * 6. Real-time Emergency Dispatch Alert Modal (Day 33) & In-Flight Job Resume HUD (Day 34).
 * 7. 100% Responsive down to 320px with bottom navigation bar clearance (paddingBottom: 96px).
 * ============================================================================
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
  Loader2,
  Plus,
  Minus,
  Crosshair,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  PhoneCall,
  Clock,
  Compass,
  CheckCircle2,
  CircleAlert,
  Bell,
  BellRing
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mechanicAPI, requestAPI } from '../../services/api';
import {
  requestNotificationPermission,
  getFCMToken,
  onForegroundMessage
} from '../../services/firebase';
import {
  getDeviceCoordinates,
  reverseGeocode,
  loadGoogleMaps,
  fetchRoutesApiRoadPath,
} from '../../services/locationService';
import DispatchAlertModal from '../../components/mechanic/DispatchAlertModal';
import alertToneUrl from '../../../../alerttone.mp3';
import {
  subscribeToIncomingDispatches,
  subscribeToDispatchClaimed,
  subscribeToConnectionStatus,
} from '../../services/socket';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

/**
 * Creates SVG Data URI Icon for Google Maps native Marker:
 * Anchored at mathematical center of the circle so it NEVER drifts on pan or zoom.
 */
const createMechanicMarkerIcon = (maps, online) => {
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="92" height="66" viewBox="0 0 92 66">
  <defs>
    <filter id="rfShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.3"/>
    </filter>
  </defs>
  
  ${online ? '<circle cx="46" cy="20" r="19" fill="none" stroke="#0F172A" stroke-width="1.5" stroke-opacity="0.4" stroke-dasharray="3 3"/>' : ''}
  
  <circle cx="46" cy="20" r="16" fill="#0F172A" stroke="#FFFFFF" stroke-width="2.5" filter="url(#rfShadow)"/>
  
  <g transform="translate(36.5, 10.5) scale(0.8)">
    <circle cx="18.5" cy="17.5" r="3.2" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>
    <circle cx="5.5" cy="17.5" r="3.2" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>
    <circle cx="15" cy="5" r="1.2" fill="#FFFFFF"/>
    <path d="M12 17.5V14l-3-3 4-3 2 3h2" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  
  <g filter="url(#rfShadow)">
    <rect x="6" y="43" width="80" height="18" rx="5" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
    <text x="46" y="56" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="700" fill="#0F172A">
      ${online ? 'You (On-Duty)' : 'You (Standby)'}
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
 * Animated SVG Breakdown Pin for Customer emergency location
 */
const createBreakdownPinIcon = (maps) => {
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="108" height="74" viewBox="0 0 108 74">
  <defs>
    <filter id="bdShadow" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.35"/>
    </filter>
  </defs>

  <circle cx="54" cy="24" r="16" fill="none" stroke="#DC2626" stroke-width="2.5" opacity="0.8">
    <animate attributeName="r" values="16;28;16" dur="1.8s" repeatCount="indefinite" />
    <animate attributeName="opacity" values="0.8;0;0.8" dur="1.8s" repeatCount="indefinite" />
  </circle>
  
  <circle cx="54" cy="24" r="16" fill="#0F172A" stroke="#FFFFFF" stroke-width="2.2" filter="url(#bdShadow)"/>
  <circle cx="54" cy="24" r="13" fill="#DC2626"/>

  <path d="M54 15.5 L62.5 29.5 H45.5 Z" fill="#FFFFFF"/>
  <rect x="53.1" y="20" width="1.8" height="5" rx="0.9" fill="#DC2626"/>
  <circle cx="54" cy="27.2" r="1" fill="#DC2626"/>

  <g filter="url(#bdShadow)">
    <rect x="10" y="49" width="88" height="18" rx="5" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
    <text x="54" y="62" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="700" fill="#DC2626">
      Breakdown Spot
    </text>
  </g>
</svg>
`;

  return {
    url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg.trim()),
    scaledSize: new maps.Size(108, 74),
    anchor: new maps.Point(54, 24),
  };
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // ─── 1. Telemetry State ────────────────────────────────────────────────────
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Duty Toggle Interactive State
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState(null);
  const [isOnline, setIsOnline] = useState(user?.isOnline ?? false);

  // Live Shift Timer State
  const [shiftSeconds, setShiftSeconds] = useState(0);

  // ─── 2. Incoming Dispatch Alert State (Day 33) ──────────────────────────────
  const [incomingDispatch, setIncomingDispatch] = useState(null);

  // ─── 3. Active Ongoing Job State (Day 34) ──────────────────────────────────
  const [activeJob, setActiveJob] = useState(null);

  // Day 37: Real-Time Network Connection State
  const [networkStatus, setNetworkStatus] = useState(() => (typeof navigator !== 'undefined' && !navigator.onLine ? 'disconnected' : 'connected'));

  // ─── 4. Geolocation & Map State ───────────────────────────────────────────
  const isMechanicApproved = Boolean(
    dashboardData?.mechanic?.verificationStatus === 'approved' ||
    dashboardData?.mechanic?.isVerified === true ||
    user?.verificationStatus === 'approved' ||
    user?.isVerified === true
  );

  // Hydrate coordinates instantly from user profile or partner cache
  const [coords, setCoords] = useState(() => {
    if (Array.isArray(user?.location?.coordinates) && user.location.coordinates.length >= 2) {
      const [lng, lat] = user.location.coordinates;
      if (typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0)) {
        return { latitude: lat, longitude: lng };
      }
    }
    try {
      const saved = localStorage.getItem('rapidfix_partner_coords');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.latitude && parsed?.longitude) {
          return parsed;
        }
      }
    } catch {
      // fallback
    }
    return null;
  });
  const [currentAddress, setCurrentAddress] = useState('');
  const [currentCity, setCurrentCity] = useState('');
  const [isLocating, setIsLocating] = useState(true);
  const [locationPermissionDenied, setLocationPermissionDenied] = useState(false);

  // Radar Map Options
  const [isSatelliteView, setIsSatelliteView] = useState(false);

  // Map DOM Container Ref & Google Maps Instances
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerInstanceRef = useRef(null);
  const pulseCircleRef = useRef(null);
  const resizeObserverRef = useRef(null);

  // Driving Route Telemetry & Directions Renderer (Screen 10 route)
  const [routeTelemetry, setRouteTelemetry] = useState(null);
  const directionsRendererRef = useRef(null);
  const dispatchPolylineRef = useRef(null);
  const customerMarkerRef = useRef(null);

  // ─── 5. Roadside Readiness Gear Checklist (Persisted in LocalStorage) ──────
  const [gearChecklist, setGearChecklist] = useState(() => {
    try {
      const saved = localStorage.getItem('rapidfix_partner_gear');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {
      punctureKit: true,
      airCompressor: true,
      jumpStarter: true,
      towStrap: false,
    };
  });

  const toggleGearItem = (key) => {
    setGearChecklist((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('rapidfix_partner_gear', JSON.stringify(updated));
      } catch (err) {
        console.warn('Gear save error:', err);
      }
      return updated;
    });
  };

  // ─── 5b. Push Notification Permission & FCM Token (Day 42 + Day 43) ────────
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });
  const [isFCMRegistering, setIsFCMRegistering] = useState(false);
  const [dismissNotificationBanner, setDismissNotificationBanner] = useState(() => {
    try {
      return sessionStorage.getItem('rapidfix_dismiss_fcm_banner') === 'true';
    } catch {
      return false;
    }
  });

  const syncFCMToken = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
      setIsFCMRegistering(true);
      const res = await getFCMToken();
      if (res.success && res.token) {
        const cached = localStorage.getItem('rapidfix_partner_fcm_token');
        if (cached !== res.token) {
          await mechanicAPI.updateFCMToken(res.token);
          localStorage.setItem('rapidfix_partner_fcm_token', res.token);
          console.log('[DashboardPage] FCM push token synchronized with MongoDB.');
        }
      }
    } catch (err) {
      console.warn('[DashboardPage] FCM token synchronization note:', err.message);
    } finally {
      setIsFCMRegistering(false);
    }
  }, []);

  const handleEnableNotifications = async () => {
    try {
      setIsFCMRegistering(true);
      const permRes = await requestNotificationPermission();
      setNotificationPermission(permRes.permission);

      if (permRes.permission === 'granted') {
        await syncFCMToken();
      }
    } catch (err) {
      console.warn('[DashboardPage] Error requesting push permission:', err);
    } finally {
      setIsFCMRegistering(false);
    }
  };

  // ─── 6. Shift Timer with LocalStorage Persistence ─────────────────────────
  useEffect(() => {
    let interval = null;
    if (isOnline) {
      let startTime = null;
      try {
        const savedTime = localStorage.getItem('rapidfix_shift_start_time');
        if (savedTime) {
          startTime = parseInt(savedTime, 10);
        }
      } catch {
        // fallback
      }

      if (!startTime || isNaN(startTime)) {
        startTime = Date.now();
        try {
          localStorage.setItem('rapidfix_shift_start_time', String(startTime));
        } catch {
          // ignore
        }
      }

      const updateTimer = () => {
        const now = Date.now();
        const elapsed = Math.max(0, Math.floor((now - startTime) / 1000));
        setShiftSeconds(elapsed);
      };

      updateTimer();
      interval = setInterval(updateTimer, 1000);
    } else {
      try {
        localStorage.removeItem('rapidfix_shift_start_time');
      } catch {
        // ignore
      }
      setShiftSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOnline]);

  const formatShiftTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}h ${mins}m`;
    }
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  // ─── 7. Load Dashboard Telemetry ──────────────────────────────────────────
  const loadDashboardData = useCallback(async () => {
    try {
      setFetchError(null);
      const res = await mechanicAPI.getDashboard();
      if (res && res.success && res.data) {
        setDashboardData(res.data);
        if (typeof res.data.mechanic?.isOnline === 'boolean') {
          setIsOnline(res.data.mechanic.isOnline);
        }
        if (res.data.mechanic?.currentLocation?.coordinates && Array.isArray(res.data.mechanic.currentLocation.coordinates)) {
          const [lng, lat] = res.data.mechanic.currentLocation.coordinates;
          if (typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0)) {
            setCoords((prev) => prev || { latitude: lat, longitude: lng });
          }
        }
      }

      // Check for active ongoing job
      try {
        const activeRes = await requestAPI.getActiveRequest();
        if (activeRes && activeRes.success && activeRes.hasActiveRequest && activeRes.request) {
          setActiveJob(activeRes.request);
        } else {
          setActiveJob(null);
        }
      } catch (activeErr) {
        console.warn('Active request check fallback:', activeErr);
      }
    } catch (err) {
      console.warn('Dashboard fetch fallback:', err);
      setFetchError(err.response?.data?.message || err.message || 'Unable to connect to shift telemetry.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ─── 8. Compulsory Geolocation Detection ─────────────────────────────────
  const detectLiveLocation = useCallback(async () => {
    setIsLocating(true);
    setLocationPermissionDenied(false);

    try {
      const position = await getDeviceCoordinates({ timeout: 12000 });
      const { latitude, longitude } = position;
      setCoords({ latitude, longitude });
      try {
        localStorage.setItem('rapidfix_partner_coords', JSON.stringify({ latitude, longitude }));
      } catch {
        // ignore storage errors
      }

      // Sync to MongoDB backend
      try {
        await mechanicAPI.updateLocation(longitude, latitude);
      } catch (locErr) {
        console.warn('Backend location sync fallback:', locErr);
      }

      // Reverse geocode to street address & city
      try {
        const addressData = await reverseGeocode(latitude, longitude);
        const resolved = addressData.landmark
          ? `${addressData.landmark}, ${addressData.city || ''}`
          : addressData.formattedAddress;
        setCurrentAddress(resolved || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        if (addressData.city && addressData.city !== 'Unknown City' && addressData.city !== 'Local Area') {
          setCurrentCity(addressData.city.trim());
        } else {
          setCurrentCity('');
        }
      } catch {
        setCurrentAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        setCurrentCity('');
      }

      setLocationPermissionDenied(false);
    } catch (err) {
      console.warn('Location acquisition failed:', err);
      setLocationPermissionDenied(true);
    } finally {
      setIsLocating(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
    detectLiveLocation();
  }, [loadDashboardData, detectLiveLocation]);

  // ─── 8b. FCM Push Notification Auto-Sync & Foreground Message Listener ──────
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      syncFCMToken();
    }
  }, [syncFCMToken]);

  useEffect(() => {
    let unsubscribe = null;
    let isMounted = true;

    async function attachFCMListener() {
      unsubscribe = await onForegroundMessage((payload) => {
        if (!isMounted) return;
        console.log('[DashboardPage] Foreground FCM message received:', payload);
        if (payload?.data?.requestId) {
          loadDashboardData();
        }
      });
    }

    attachFCMListener();

    return () => {
      isMounted = false;
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [loadDashboardData]);

  // ─── 9. Real-Time Socket Incoming Dispatch Listeners ───────────────────────
  useEffect(() => {
    if (!isOnline) {
      setIncomingDispatch(null);
      return;
    }

    const handleIncomingDispatch = (payload) => {
      console.log('[DashboardPage] Real-time incoming dispatch alert received:', payload);
      if (payload && (payload.requestId || payload._id)) {
        setIncomingDispatch(payload);
      }
    };

    const handleDispatchClaimed = (claimedPayload) => {
      console.log('[DashboardPage] Competing mechanic claimed request:', claimedPayload);
      setIncomingDispatch((current) => {
        if (!current) return null;
        const currentId = String(current.requestId || current._id || '');
        const claimedId = String(claimedPayload?.requestId || '');
        if (currentId && claimedId && currentId === claimedId) {
          return null;
        }
        return current;
      });
    };

    const unsubscribeIncoming = subscribeToIncomingDispatches(handleIncomingDispatch);
    const unsubscribeClaimed = subscribeToDispatchClaimed(handleDispatchClaimed);

    return () => {
      unsubscribeIncoming();
      unsubscribeClaimed();
    };
  }, [isOnline]);

  // Day 37: Reconnect & Offline Lifecycle Handler
  useEffect(() => {
    let isMounted = true;

    const handleConnectionChange = (status) => {
      if (!isMounted) return;
      if (status === 'connected' && (typeof navigator === 'undefined' || navigator.onLine)) {
        setNetworkStatus('connected');
        loadDashboardData();
      } else {
        setNetworkStatus('reconnecting');
      }
    };

    const handleOnline = () => handleConnectionChange('connected');
    const handleOffline = () => setNetworkStatus('reconnecting');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsubscribeSocket = subscribeToConnectionStatus(handleConnectionChange);

    return () => {
      isMounted = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribeSocket();
    };
  }, [loadDashboardData]);

  // Viewport scroll lock during dispatch modal
  useEffect(() => {
    if (incomingDispatch) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      const origBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = origBodyOverflow || '';
      };
    }
  }, [incomingDispatch]);

  // Pre-unlock / prime custom alert audio permissions on first genuine user gesture
  // Uses synchronous mutex lock to guarantee that multiple rapid click, touch, pointer,
  // or ON-DUTY interactions NEVER create multiple audio elements while promise resolves.
  const primeAudio = useCallback(() => {
    if (typeof window === 'undefined' || window.__rf_audio_primed || window.__rf_audio_priming) {
      return;
    }
    // Synchronous mutex lock: set immediately before any async call or element instantiation
    window.__rf_audio_priming = true;

    // Synchronously detach all listeners so subsequent touch/pointer/click events in same gesture are dropped
    window.removeEventListener('click', primeAudio);
    window.removeEventListener('touchstart', primeAudio);
    window.removeEventListener('pointerdown', primeAudio);

    let audio = null;
    try {
      audio = new Audio(alertToneUrl);
      audio.volume = 0.001;
      const playPromise = audio.play();

      if (playPromise !== undefined && typeof playPromise?.then === 'function') {
        playPromise
          .then(() => {
            try {
              audio.pause();
              audio.currentTime = 0;
              audio.volume = 1;
              window.__rf_primed_audio = audio;
              window.__rf_audio_primed = true;
            } catch {
              // Discard if pause/reset threw
            } finally {
              window.__rf_audio_priming = false;
            }
          })
          .catch(() => {
            // Autoplay rejection: discard audio and release lock to permit subsequent gesture retry
            try {
              audio.pause();
              audio.currentTime = 0;
            } catch {}
            window.__rf_audio_priming = false;
          });
      } else {
        // Synchronous non-Promise legacy path: audio.play() returned undefined without throwing
        try {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = 1;
          window.__rf_primed_audio = audio;
          window.__rf_audio_primed = true;
        } catch {
          // Discard if pause/reset threw
        } finally {
          window.__rf_audio_priming = false;
        }
      }
    } catch {
      window.__rf_audio_priming = false;
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && !window.__rf_audio_primed && !window.__rf_audio_priming) {
      window.addEventListener('click', primeAudio, { passive: true, once: true });
      window.addEventListener('touchstart', primeAudio, { passive: true, once: true });
      window.addEventListener('pointerdown', primeAudio, { passive: true, once: true });
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('click', primeAudio);
        window.removeEventListener('touchstart', primeAudio);
        window.removeEventListener('pointerdown', primeAudio);
        if (window.__rf_primed_audio) {
          try {
            window.__rf_primed_audio.pause();
            window.__rf_primed_audio.currentTime = 0;
          } catch {}
        }
      }
    };
  }, [primeAudio]);

  // ─── 10. Initialize & Sync Google Maps Radar ───────────────────────────────
  useEffect(() => {
    // Await loading gate completion and DOM container availability
    if (isLoading || !isMechanicApproved) return;

    const targetDiv = mapContainerRef.current;
    if (!coords || !targetDiv) return;

    let isCancelled = false;

    // Helper to safely trigger map resize and re-center
    const safeResizeMap = () => {
      if (isCancelled || !mapInstanceRef.current || !window.google?.maps) return;
      window.google.maps.event.trigger(mapInstanceRef.current, 'resize');
      const center = new window.google.maps.LatLng(coords.latitude, coords.longitude);
      mapInstanceRef.current.panTo(center);
    };

    // Attach ResizeObserver to container to detect when container becomes measurable
    if (typeof ResizeObserver !== 'undefined' && targetDiv) {
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
      }
      resizeObserverRef.current = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
            safeResizeMap();
          }
        }
      });
      resizeObserverRef.current.observe(targetDiv);
    }

    const initMap = async () => {
      try {
        const maps = window.google?.maps || await loadGoogleMaps();
        if (isCancelled) return;

        const currentTarget = mapContainerRef.current;
        if (!currentTarget) return;

        const center = new maps.LatLng(coords.latitude, coords.longitude);

        // Detect if map instance was attached to an old detached DOM node from a prior route visit
        const isDetached = mapInstanceRef.current && mapInstanceRef.current.getDiv() !== currentTarget;
        if (isDetached) {
          if (markerInstanceRef.current) markerInstanceRef.current.setMap(null);
          if (pulseCircleRef.current) pulseCircleRef.current.setMap(null);
          mapInstanceRef.current = null;
          markerInstanceRef.current = null;
          pulseCircleRef.current = null;
        }

        if (!mapInstanceRef.current) {
          mapInstanceRef.current = new maps.Map(currentTarget, {
            center,
            zoom: 14,
            disableDefaultUI: true,
            zoomControl: false,
            gestureHandling: 'greedy',
            mapTypeId: isSatelliteView ? maps.MapTypeId.HYBRID : maps.MapTypeId.ROADMAP,
            styles: [
              { featureType: 'poi', stylers: [{ visibility: 'on' }] },
              { featureType: 'transit', stylers: [{ visibility: 'on' }] },
            ]
          });

          // Radar Radius Circle (Clean Slate, Zero Green Tint)
          pulseCircleRef.current = new maps.Circle({
            strokeColor: '#0F172A',
            strokeOpacity: isOnline ? 0.35 : 0.15,
            strokeWeight: 1.5,
            fillColor: '#0F172A',
            fillOpacity: isOnline ? 0.04 : 0.01,
            map: mapInstanceRef.current,
            center,
            radius: 5000,
          });

          // Native Hardware-Accelerated Marker
          markerInstanceRef.current = new maps.Marker({
            position: center,
            map: mapInstanceRef.current,
            icon: createMechanicMarkerIcon(maps, isOnline),
            zIndex: 100,
            optimized: false,
          });
        } else {
          mapInstanceRef.current.panTo(center);
          mapInstanceRef.current.setMapTypeId(isSatelliteView ? maps.MapTypeId.HYBRID : maps.MapTypeId.ROADMAP);
          markerInstanceRef.current?.setPosition(center);
          markerInstanceRef.current?.setIcon(createMechanicMarkerIcon(maps, isOnline));

          if (pulseCircleRef.current) {
            pulseCircleRef.current.setCenter(center);
            pulseCircleRef.current.setRadius(5000);
            pulseCircleRef.current.setOptions({
              strokeColor: '#0F172A',
              strokeOpacity: isOnline ? 0.35 : 0.15,
              fillColor: '#0F172A',
              fillOpacity: isOnline ? 0.04 : 0.01,
            });
          }
        }

        // Trigger immediate resize check in next animation frame
        requestAnimationFrame(safeResizeMap);
      } catch (err) {
        console.warn('[DashboardPage] Google Maps initialization error:', err);
      }
    };

    initMap();

    return () => {
      isCancelled = true;
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
        resizeObserverRef.current = null;
      }
    };
  }, [coords, isOnline, isSatelliteView, isLoading, isMechanicApproved]);

  // Clean up map markers on full unmount
  useEffect(() => {
    return () => {
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
        resizeObserverRef.current = null;
      }
      if (markerInstanceRef.current) {
        markerInstanceRef.current.setMap(null);
        markerInstanceRef.current = null;
      }
      if (pulseCircleRef.current) {
        pulseCircleRef.current.setMap(null);
        pulseCircleRef.current = null;
      }
      if (dispatchPolylineRef.current) {
        dispatchPolylineRef.current.setMap(null);
        dispatchPolylineRef.current = null;
      }
      mapInstanceRef.current = null;
    };
  }, []);

  // ─── 11. Compute Emergency Dispatch Route if Active ────────────────────────
  useEffect(() => {
    if (!incomingDispatch || !coords || !mapInstanceRef.current) {
      if (dispatchPolylineRef.current) {
        dispatchPolylineRef.current.setMap(null);
      }
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setMap(null);
      }
      if (customerMarkerRef.current) {
        customerMarkerRef.current.setMap(null);
      }
      return;
    }

    let isCancelled = false;
    const custCoords = incomingDispatch.location?.coordinates ||
      incomingDispatch.userLocation?.coordinates ||
      incomingDispatch.coordinates;

    if (!Array.isArray(custCoords) || custCoords.length < 2) return;
    const [custLng, custLat] = custCoords;
    if (typeof custLat !== 'number' || typeof custLng !== 'number') return;

    const computeRoute = async () => {
      try {
        const maps = await loadGoogleMaps();
        if (isCancelled || !mapInstanceRef.current) return;

        const origin = new maps.LatLng(coords.latitude, coords.longitude);
        const destination = new maps.LatLng(custLat, custLng);

        // 1. Primary Engine: Modern Google Routes API v2
        const modernRoute = await fetchRoutesApiRoadPath(
          { lat: coords.latitude, lng: coords.longitude },
          { lat: custLat, lng: custLng }
        );

        if (isCancelled || !mapInstanceRef.current) return;

        if (modernRoute && Array.isArray(modernRoute.points) && modernRoute.points.length > 0) {
          const pathPoints = modernRoute.points.map((pt) => new maps.LatLng(pt.lat, pt.lng));

          if (!dispatchPolylineRef.current) {
            dispatchPolylineRef.current = new maps.Polyline({
              map: mapInstanceRef.current,
              path: pathPoints,
              strokeColor: '#0F172A',
              strokeWeight: 5,
              strokeOpacity: 0.9,
              zIndex: 100,
            });
          } else {
            dispatchPolylineRef.current.setMap(mapInstanceRef.current);
            dispatchPolylineRef.current.setPath(pathPoints);
          }

          if (directionsRendererRef.current) {
            try {
              directionsRendererRef.current.setDirections({ routes: [] });
            } catch (_) {}
          }

          if (!customerMarkerRef.current) {
            customerMarkerRef.current = new maps.Marker({
              position: destination,
              map: mapInstanceRef.current,
              title: 'Customer Breakdown Spot',
              icon: createBreakdownPinIcon(maps),
              zIndex: 110,
            });
          } else {
            customerMarkerRef.current.setMap(mapInstanceRef.current);
            customerMarkerRef.current.setPosition(destination);
            customerMarkerRef.current.setIcon(createBreakdownPinIcon(maps));
          }

          setRouteTelemetry({
            distance: modernRoute.distanceText,
            duration: modernRoute.durationText,
          });

          const bounds = new maps.LatLngBounds();
          pathPoints.forEach((pt) => bounds.extend(pt));
          mapInstanceRef.current.fitBounds(bounds, {
            top: 70,
            bottom: 340,
            left: 24,
            right: 24,
          });
          return;
        }

        // 2. Secondary Engine: Legacy DirectionsService fallback
        if (dispatchPolylineRef.current) {
          dispatchPolylineRef.current.setMap(null);
        }

        if (!directionsRendererRef.current) {
          directionsRendererRef.current = new maps.DirectionsRenderer({
            map: mapInstanceRef.current,
            suppressMarkers: true,
            preserveViewport: true,
            polylineOptions: {
              strokeColor: '#0F172A',
              strokeWeight: 5,
              strokeOpacity: 0.9,
            },
          });
        } else {
          directionsRendererRef.current.setMap(mapInstanceRef.current);
          directionsRendererRef.current.setOptions({ suppressMarkers: true });
        }

        const directionsService = new maps.DirectionsService();
        directionsService.route(
          { origin, destination, travelMode: maps.TravelMode.DRIVING },
          (result, status) => {
            if (isCancelled || !mapInstanceRef.current) return;

            if (status === maps.DirectionsStatus.OK && result) {
              directionsRendererRef.current.setDirections(result);

              if (!customerMarkerRef.current) {
                customerMarkerRef.current = new maps.Marker({
                  position: destination,
                  map: mapInstanceRef.current,
                  title: 'Customer Breakdown Spot',
                  icon: createBreakdownPinIcon(maps),
                  zIndex: 110,
                });
              } else {
                customerMarkerRef.current.setMap(mapInstanceRef.current);
                customerMarkerRef.current.setPosition(destination);
                customerMarkerRef.current.setIcon(createBreakdownPinIcon(maps));
              }

              const leg = result.routes?.[0]?.legs?.[0];
              if (leg) {
                setRouteTelemetry({
                  distance: leg.distance?.text,
                  duration: leg.duration?.text,
                });
              }

              if (result.routes?.[0]?.bounds) {
                mapInstanceRef.current.fitBounds(result.routes[0].bounds, {
                  top: 70,
                  bottom: 340,
                  left: 24,
                  right: 24,
                });
              }
            }
          }
        );
      } catch (err) {
        console.warn('[DashboardPage] Route computation error:', err);
      }
    };

    computeRoute();

    return () => {
      isCancelled = true;
    };
  }, [incomingDispatch, coords]);

  // Zoom handlers
  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      const currentZoom = mapInstanceRef.current.getZoom() || 15;
      mapInstanceRef.current.setZoom(currentZoom + 1);
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      const currentZoom = mapInstanceRef.current.getZoom() || 15;
      mapInstanceRef.current.setZoom(currentZoom - 1);
    }
  };

  const handleRecenter = () => {
    if (mapInstanceRef.current && coords && window.google?.maps) {
      const center = new window.google.maps.LatLng(coords.latitude, coords.longitude);
      mapInstanceRef.current.panTo(center);
      mapInstanceRef.current.setZoom(15);
    }
  };

  // ─── 12. Duty Status Toggle ────────────────────────────────────────────────
  const handleToggleDuty = async () => {
    if (isToggling) return;

    // Pre-authorize audio ringtone on the genuine duty toggle user gesture (synchronously locked)
    primeAudio();

    if (!coords && !isOnline) {
      detectLiveLocation();
      setToggleError('High-accuracy GPS location is required before going on-duty.');
      return;
    }

    const previousOnline = isOnline;
    const targetOnline = !previousOnline;
    const currentVerification = dashboardData?.mechanic?.verificationStatus || user?.verificationStatus || 'pending';
    const isApprovedMechanic =
      dashboardData?.mechanic?.verificationStatus === 'approved' ||
      dashboardData?.mechanic?.isVerified === true ||
      user?.verificationStatus === 'approved' ||
      user?.isVerified === true;

    if (targetOnline && !isApprovedMechanic) {
      setToggleError(`Cannot go online. Profile status is '${currentVerification}'. Administrator KYC approval is required.`);
      return;
    }

    setToggleError(null);
    setIsToggling(true);
    setIsOnline(targetOnline);

    try {
      const res = await mechanicAPI.toggleStatus(targetOnline);
      if (res && res.success) {
        const finalOnline = Boolean(res.data?.isOnline ?? targetOnline);
        setIsOnline(finalOnline);
        if (finalOnline) {
          try {
            if (!localStorage.getItem('rapidfix_shift_start_time')) {
              localStorage.setItem('rapidfix_shift_start_time', String(Date.now()));
            }
          } catch {
            // ignore
          }
        } else {
          try {
            localStorage.removeItem('rapidfix_shift_start_time');
          } catch {
            // ignore
          }
          setShiftSeconds(0);
        }
      } else {
        throw new Error(res?.message || 'Failed to update duty status on server.');
      }
    } catch (err) {
      console.error('Duty toggle error:', err);
      setIsOnline(previousOnline);
      setToggleError(err.response?.data?.message || err.message || 'Failed to update duty status. Try again.');
    } finally {
      setIsToggling(false);
    }
  };

  // ─── 13. Database Telemetry Metrics (100% Real, Zero Mockup) ──────────────
  const todayEarnings = dashboardData?.stats?.todayEarnings ?? dashboardData?.todayEarnings ?? 0;
  const lifetimeEarnings = dashboardData?.stats?.lifetimeEarnings ?? dashboardData?.lifetimeEarnings ?? 0;
  const todayCompletedJobs = dashboardData?.stats?.todayJobsCompleted ?? dashboardData?.todayCompletedJobs ?? 0;
  const lifetimeCompletedJobs = dashboardData?.stats?.totalJobsCompleted ?? dashboardData?.mechanic?.totalJobsDone ?? 0;

  const totalRatings = dashboardData?.stats?.totalRatings ?? dashboardData?.mechanic?.trustScore?.totalRatings ?? 0;
  const rawScore = dashboardData?.stats?.trustRating ?? dashboardData?.mechanic?.trustScore?.overall ?? 0;
  const hasValidRatings = totalRatings > 0 && lifetimeCompletedJobs > 0 && Number(rawScore) > 0;

  const trustScoreDisplay = hasValidRatings ? `${Number(rawScore).toFixed(1)} ★` : 'New Partner';
  const trustSubtext = hasValidRatings
    ? `${totalRatings} verified motorist rating${totalRatings > 1 ? 's' : ''}`
    : 'No breakdown services rated yet';

  // Gate Check
  useEffect(() => {
    if (!isLoading && !isMechanicApproved) {
      navigate('/mechanic/kyc', { replace: true });
    }
  }, [isLoading, isMechanicApproved, navigate]);

  if (isLoading || !isMechanicApproved) {
    return (
      <div style={styles.gateLoadingWrapper}>
        <Loader2 size={36} color="#0F172A" style={{ animation: 'rfSpin 1s linear infinite' }} />
        <p style={styles.gateLoadingText}>
          {!isMechanicApproved
            ? 'Access Restricted: Redirecting to Partner KYC Verification...'
            : 'Connecting to Live Highway Shift Telemetry...'}
        </p>
      </div>
    );
  }


  return (
    <div style={{
      ...styles.pageWrapper,
      ...(incomingDispatch ? {
        height: 'calc(100vh - 62px)',
        maxHeight: 'calc(100vh - 62px)',
        overflow: 'hidden',
        padding: 0,
        margin: 0,
        touchAction: 'none',
      } : {})
    }}>
      <div style={incomingDispatch ? styles.containerFull : styles.container}>

        {/* ─── MODAL: COMPULSORY GPS LOCATION REQUIRED ──────────────────────── */}
        {locationPermissionDenied && (
          <div style={styles.modalBackdrop}>
            <div style={styles.locationModalCard}>
              <div style={styles.locationModalIconCircle}>
                <MapPin size={28} color="#DC2626" />
              </div>
              <h2 style={styles.locationModalTitle}>Device GPS Required</h2>
              <p style={styles.locationModalText}>
                RapidFix Highway Operations requires your device GPS to place your service unit on the live radar and dispatch nearby stranded motorists.
              </p>
              <button
                type="button"
                onClick={detectLiveLocation}
                disabled={isLocating}
                style={styles.enableLocationBtn}
              >
                {isLocating ? (
                  <>
                    <Loader2 size={16} color="#FFFFFF" style={{ animation: 'rfSpin 1s linear infinite' }} />
                    <span>Detecting Coordinates...</span>
                  </>
                ) : (
                  <>
                    <Navigation size={16} color="#FFFFFF" />
                    <span>Authorize Device GPS</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ─── TOAST: EXECUTIVE ERROR NOTICE ───────────────────────────────── */}
        {toggleError && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} color="#DC2626" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={styles.errorTag}>DUTY ACCESS NOTICE</span>
              <p style={styles.errorText}>{toggleError}</p>
            </div>
          </div>
        )}

        {/* ─── Day 37: Real-Time Network Interruption Notice ───────────────── */}
        {networkStatus !== 'connected' && (
          <div style={styles.reconnectBanner}>
            <div style={styles.reconnectLeft}>
              <span style={styles.reconnectPulse} />
              <div>
                <span style={styles.reconnectTitle}>NETWORK DISCONNECTED - RECONNECTING</span>
                <p style={styles.reconnectSubtitle}>
                  Real-time dispatch telemetry interrupted. Reconnecting to RapidFix network...
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadDashboardData()}
              style={styles.reconnectRetryBtn}
            >
              Retry Now
            </button>
          </div>
        )}

        {/* ─── Day 43: Push Notification Authorization Banner (RapidFix Theme) ─── */}
        {notificationPermission === 'default' && !dismissNotificationBanner && (
          <div style={styles.fcmPromptBanner} role="region" aria-label="Notification Permission Request">
            <div style={styles.fcmPromptIconCircle}>
              <Bell size={18} color="#0F172A" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={styles.fcmPromptHeaderRow}>
                <span style={styles.fcmPromptTag}>DISPATCH NOTIFICATIONS</span>
                <span style={styles.fcmPromptLiveDot} />
              </div>
              <h3 style={styles.fcmPromptTitle}>Enable Roadside Push Alerts</h3>
              <p style={styles.fcmPromptText}>
                Receive instant emergency job requests with high-priority dispatch alerts even when your phone is locked or RapidFix is in the background.
              </p>
              <div style={styles.fcmPromptActions}>
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  disabled={isFCMRegistering}
                  style={styles.fcmEnableBtn}
                >
                  {isFCMRegistering ? (
                    <>
                      <Loader2 size={13} color="#FFFFFF" style={{ animation: 'rfSpin 1s linear infinite' }} />
                      <span>Enabling...</span>
                    </>
                  ) : (
                    <>
                      <BellRing size={13} color="#FFFFFF" />
                      <span>Enable Notifications</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDismissNotificationBanner(true);
                    try {
                      sessionStorage.setItem('rapidfix_dismiss_fcm_banner', 'true');
                    } catch {
                      // ignore
                    }
                  }}
                  style={styles.fcmDismissBtn}
                >
                  Not Now
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── 0. IN-FLIGHT ACTIVE JOB BANNER (DAY 34) ──────────────────────── */}
        {activeJob && ['accepted', 'en_route', 'arrived', 'in_progress'].includes(activeJob.status) && (
          <aside style={styles.activeJobBanner} aria-label="Active Breakdown Assignment">
            <div style={styles.activeJobHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={styles.activePulseDot} />
                <span style={styles.activeJobTag}>
                  {activeJob.status === 'in_progress' ? 'REPAIR IN PROGRESS' :
                    activeJob.status === 'arrived' ? 'ARRIVED • ENTER PIN' :
                      'ACTIVE ASSIGNED DISPATCH'}
                </span>
              </div>
              <span style={styles.activeJobIdBadge}>
                #{String(activeJob._id).slice(-6).toUpperCase()}
              </span>
            </div>

            <div style={styles.activeJobBody}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={styles.activeJobTitle}>
                  {activeJob.serviceTitle || (typeof activeJob.issueType === 'string' ? activeJob.issueType.replace(/_/g, ' ').toUpperCase() : 'Emergency Breakdown')}
                </h3>
                <div style={styles.activeJobLocationRow}>
                  <MapPin size={12} color="#94A3B8" style={{ flexShrink: 0 }} />
                  <span style={styles.activeJobLocationText}>
                    {activeJob.address || activeJob.location?.address || 'Customer Breakdown Spot'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (['accepted', 'en_route'].includes(activeJob.status)) {
                    navigate(`/mechanic/nav/${activeJob._id}`);
                  } else {
                    navigate(`/mechanic/job/${activeJob._id}`);
                  }
                }}
                style={styles.resumeNavBtn}
              >
                {['accepted', 'en_route'].includes(activeJob.status) ? (
                  <>
                    <Navigation size={14} color="#0F172A" />
                    <span>Resume Nav</span>
                  </>
                ) : (
                  <>
                    <Wrench size={14} color="#0F172A" />
                    <span>Resume Job</span>
                  </>
                )}
              </button>
            </div>
          </aside>
        )}

        {/* ─── 1. TACTICAL DUTY COMMAND CARD ───────────────────────────────── */}
        {!incomingDispatch && (
          <Card
            variant="default"
            padding="lg"
            style={styles.dutyCommandCard}
          >
            <div style={styles.dutyTopRow}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={styles.dutyBadgeRow}>
                  <span
                    style={{
                      ...styles.dutyStatusDot,
                      backgroundColor: isOnline ? '#16A34A' : '#94A3B8',
                    }}
                  />
                  <span style={styles.dutyStatusText}>
                    {isOnline ? 'ON-DUTY • READY FOR DISPATCH' : 'DUTY PAUSED • OFFLINE'}
                  </span>
                </div>

                <div style={styles.dutyAddressRow}>
                  <MapPin size={13} color="#64748B" style={{ flexShrink: 0 }} />
                  <span style={styles.dutyAddressText}>
                    {isLocating ? 'Acquiring high-accuracy GPS coordinates...' : (currentAddress || 'GPS Coordinates Locked')}
                  </span>
                </div>

                {isOnline && (
                  <div style={styles.dutySubMetaRow}>
                    <Clock size={11} color="#64748B" />
                    <span style={styles.dutyShiftTimeText}>
                      Shift Active: <strong>{formatShiftTime(shiftSeconds)}</strong>
                    </span>
                    <span style={styles.metaDivider}>•</span>
                    <span style={styles.dutyGpsLockText}>GPS Live 🛰️</span>
                  </div>
                )}
              </div>

              {/* Large High-Contrast Duty Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={isOnline}
                disabled={isToggling}
                onClick={handleToggleDuty}
                style={{
                  ...styles.dutySwitchTrack,
                  backgroundColor: isOnline ? '#0F172A' : '#CBD5E1',
                  cursor: isToggling ? 'not-allowed' : 'pointer',
                  opacity: isToggling ? 0.7 : 1,
                }}
                title={isOnline ? 'Go Offline (Pause Dispatches)' : 'Go Online (Receive Dispatches)'}
              >
                <div style={{
                  ...styles.dutySwitchKnob,
                  transform: isOnline ? 'translateX(26px)' : 'translateX(3px)',
                }}>
                  {isOnline ? (
                    <Check size={13} color="#0F172A" strokeWidth={3.5} />
                  ) : (
                    <span style={styles.dutyKnobOffDot} />
                  )}
                </div>
              </button>
            </div>
          </Card>
        )}

        {/* ─── 2. FULL-WIDTH DISCOVERY RADAR HUD ────────────────────────────── */}
        <section
          style={incomingDispatch ? styles.radarCardFull : styles.radarSectionCard}
          aria-label="Discovery Radar HUD"
        >
          {!incomingDispatch && (
            <div style={styles.radarHeaderBar}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Radio size={16} color="#0F172A" />
                <h2 style={styles.radarTitle}>Discovery Radar HUD</h2>
              </div>

              {/* Radar Actions */}
              <div style={styles.radarControlsRow}>
                {/* Satellite toggle button */}
                <button
                  type="button"
                  onClick={() => setIsSatelliteView(!isSatelliteView)}
                  style={{
                    ...styles.satelliteToggleBtn,
                    backgroundColor: isSatelliteView ? '#0F172A' : '#FFFFFF',
                    color: isSatelliteView ? '#FFFFFF' : '#475569',
                  }}
                  title={isSatelliteView ? 'Switch to Street Roadmap' : 'Switch to Satellite View'}
                >
                  <Layers size={13} />
                </button>

                {/* GPS Refresh */}
                <button
                  type="button"
                  onClick={detectLiveLocation}
                  disabled={isLocating}
                  style={styles.reLocateIconBtn}
                  title="Re-sync device coordinates"
                >
                  <RefreshCw
                    size={13}
                    color="#64748B"
                    style={isLocating ? { animation: 'rfSpin 1s linear infinite' } : {}}
                  />
                </button>
              </div>
            </div>
          )}

          {/* Interactive Map Viewport */}
          <div style={incomingDispatch ? styles.mapContainerFull : styles.mapContainer}>
            <div ref={mapContainerRef} style={styles.mapCanvas} />

            {/* Fallback Leaflet / OSM if Google Maps script unavailable */}
            {!window.google?.maps && coords && (
              <iframe
                title="OpenStreetMap Live Radar"
                style={styles.osmIframe}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords.longitude - 0.02}%2C${coords.latitude - 0.015}%2C${coords.longitude + 0.02}%2C${coords.latitude + 0.015}&layer=mapnik&marker=${coords.latitude}%2C${coords.longitude}`}
              />
            )}

            {/* Floating Zoom & Re-Center Controls */}
            <div style={incomingDispatch ? styles.mapZoomControlsFull : styles.mapZoomControls}>
              <button type="button" onClick={handleZoomIn} style={styles.zoomIconBtn} title="Zoom In">
                <Plus size={15} color="#0F172A" />
              </button>
              <button type="button" onClick={handleZoomOut} style={styles.zoomIconBtn} title="Zoom Out">
                <Minus size={15} color="#0F172A" />
              </button>
              <button type="button" onClick={handleRecenter} style={styles.zoomIconBtn} title="Center My Position">
                <Crosshair size={14} color="#0F172A" />
              </button>
            </div>
          </div>

          {!incomingDispatch && (
            <div style={styles.radarStatusRibbon}>
              <Radio size={13} color="#64748B" style={{ flexShrink: 0 }} />
              <span style={styles.radarStatusText}>
                {isOnline
                  ? 'Radar Active • Auto-matching nearest breakdown requests up to 50 km'
                  : 'Radar Standby • Flip duty switch above to receive emergency roadside dispatches'}
              </span>
            </div>
          )}
        </section>

        {/* ─── 3. BALANCED 2-COLUMN SHIFT PERFORMANCE HUB ───────────────────── */}
        {!incomingDispatch && (
          <section style={styles.performanceSection} aria-label="Shift Metrics">
            <div style={styles.sectionHeaderRow}>
              <div>
                <span style={styles.sectionMetaTag}>TODAY'S SHIFT SUMMARY</span>
                <h2 style={styles.sectionHeading}>Performance & Revenue</h2>
              </div>
              <Link to="/mechanic/earnings" style={styles.viewLedgerLink}>
                <span>View Full Ledger</span>
                <ArrowUpRight size={13} color="#0F172A" />
              </Link>
            </div>

            {/* Top 2 Cards: Earnings + Jobs */}
            <div style={styles.statsTwoColGrid}>
              {/* Card 1: Today's Take-Home */}
              <Card variant="default" padding="md" style={styles.metricCard}>
                <div style={styles.metricCardHeader}>
                  <span style={styles.metricLabel}>TODAY'S NET</span>
                  <div style={styles.metricIconCircle}>
                    <IndianRupee size={13} color="#0F172A" />
                  </div>
                </div>
                <div style={styles.metricValueRow}>
                  <span style={styles.metricCurrencyGlyph}>₹</span>
                  <span style={styles.metricMainNumber}>
                    {todayEarnings.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div style={styles.metricSubInfo}>
                  <span>₹{lifetimeEarnings.toLocaleString('en-IN')} lifetime</span>
                </div>
              </Card>

              {/* Card 2: Completed Jobs */}
              <Card variant="default" padding="md" style={styles.metricCard}>
                <div style={styles.metricCardHeader}>
                  <span style={styles.metricLabel}>SERVICES DONE</span>
                  <div style={styles.metricIconCircle}>
                    <Wrench size={13} color="#0F172A" />
                  </div>
                </div>
                <div style={styles.metricValueRow}>
                  <span style={styles.metricMainNumber}>{todayCompletedJobs}</span>
                  <span style={styles.metricUnitLabel}>today</span>
                </div>
                <div style={styles.metricSubInfo}>
                  <span>{lifetimeCompletedJobs} total serviced</span>
                </div>
              </Card>
            </div>

            {/* Bottom Span: Trust Rating & Quality Score */}
            <Card variant="default" padding="md" style={styles.trustScoreCard}>
              <div style={styles.trustScoreRow}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={styles.trustStarCircle}>
                    <Star
                      size={18}
                      fill={hasValidRatings ? '#EAB308' : 'none'}
                      color={hasValidRatings ? '#EAB308' : '#94A3B8'}
                    />
                  </div>
                  <div>
                    <div style={styles.trustTitleRow}>
                      <span style={styles.trustTitleNumber}>{trustScoreDisplay}</span>
                      <Badge variant="neutral" size="sm">
                        {hasValidRatings ? 'Level 2 Roadside Pro' : 'New Onboarding'}
                      </Badge>
                    </div>
                    <span style={styles.trustSubtextLabel}>{trustSubtext}</span>
                  </div>
                </div>

                <div style={styles.verifiedPartnerPill}>
                  <ShieldCheck size={13} color="#0F172A" />
                  <span>Aadhaar Verified</span>
                </div>
              </div>
            </Card>
          </section>
        )}

        {/* ─── 4. ROADSIDE READINESS & GEAR CHECKLIST ───────────────────────── */}
        {!incomingDispatch && (
          <Card variant="default" padding="lg" style={styles.gearCard}>
            <div style={styles.gearHeaderRow}>
              <div>
                <span style={styles.sectionMetaTag}>ON-ROAD INVENTORY</span>
                <h3 style={styles.gearHeading}>Roadside Readiness & Equipment</h3>
              </div>
              <Badge variant="neutral" size="sm">4-Point Check</Badge>
            </div>
            <p style={styles.gearSubtext}>
              Tap each gear item to confirm equipment is packed in your mobile service unit:
            </p>

            <div style={styles.gearChipsGrid}>
              <button
                type="button"
                onClick={() => toggleGearItem('punctureKit')}
                style={{
                  ...styles.gearChip,
                  borderColor: gearChecklist.punctureKit ? '#0F172A' : '#E2E8F0',
                  backgroundColor: gearChecklist.punctureKit ? '#F8FAFC' : '#FFFFFF',
                  color: gearChecklist.punctureKit ? '#0F172A' : '#64748B',
                }}
              >
                {gearChecklist.punctureKit ? <CheckCircle2 size={13} color="#0F172A" /> : <CircleAlert size={13} color="#94A3B8" />}
                <span>Tubeless Puncture Kit</span>
              </button>

              <button
                type="button"
                onClick={() => toggleGearItem('airCompressor')}
                style={{
                  ...styles.gearChip,
                  borderColor: gearChecklist.airCompressor ? '#0F172A' : '#E2E8F0',
                  backgroundColor: gearChecklist.airCompressor ? '#F8FAFC' : '#FFFFFF',
                  color: gearChecklist.airCompressor ? '#0F172A' : '#64748B',
                }}
              >
                {gearChecklist.airCompressor ? <CheckCircle2 size={13} color="#0F172A" /> : <CircleAlert size={13} color="#94A3B8" />}
                <span>12V Air Compressor</span>
              </button>

              <button
                type="button"
                onClick={() => toggleGearItem('jumpStarter')}
                style={{
                  ...styles.gearChip,
                  borderColor: gearChecklist.jumpStarter ? '#0F172A' : '#E2E8F0',
                  backgroundColor: gearChecklist.jumpStarter ? '#F8FAFC' : '#FFFFFF',
                  color: gearChecklist.jumpStarter ? '#0F172A' : '#64748B',
                }}
              >
                {gearChecklist.jumpStarter ? <CheckCircle2 size={13} color="#0F172A" /> : <CircleAlert size={13} color="#94A3B8" />}
                <span>Jump Starter Cables</span>
              </button>

              <button
                type="button"
                onClick={() => toggleGearItem('towStrap')}
                style={{
                  ...styles.gearChip,
                  borderColor: gearChecklist.towStrap ? '#0F172A' : '#E2E8F0',
                  backgroundColor: gearChecklist.towStrap ? '#F8FAFC' : '#FFFFFF',
                  color: gearChecklist.towStrap ? '#0F172A' : '#64748B',
                }}
              >
                {gearChecklist.towStrap ? <CheckCircle2 size={13} color="#0F172A" /> : <CircleAlert size={13} color="#94A3B8" />}
                <span>Tow Strap (3-Ton)</span>
              </button>
            </div>
          </Card>
        )}

        {/* ─── 5. HIGHWAY SUPPORT & OPERATIONS HOTLINE STRIP ────────────────── */}
        {!incomingDispatch && (
          <div style={styles.supportStrip}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <PhoneCall size={14} color="#64748B" />
              <span style={styles.supportLabel}>RapidFix Ops HQ Hotline:</span>
              <a href="tel:1800-RAPID-FIX" style={styles.supportLink}>
                1800-RAPID-FIX
              </a>
            </div>
            <span style={styles.supportSub}>24x7 Emergency Partner Dispatch Desk</span>
          </div>
        )}

      </div>

      {/* ─── STITCH SCREEN 10: EMERGENCY DISPATCH ALERT MODAL (DAY 33) ──────── */}
      {incomingDispatch && (
        <DispatchAlertModal
          dispatch={incomingDispatch}
          mechanicCoords={coords}
          routeDistance={routeTelemetry?.distance}
          routeDuration={routeTelemetry?.duration}
          onClose={() => setIncomingDispatch(null)}
        />
      )}

      {/* CSS Animations */}
      <style>{`
        @keyframes rfSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes rfPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.15); }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES (RAPIDFIX MASTER PWA THEME)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  pageWrapper: {
    minHeight: '100vh',
    backgroundColor: '#F8FAFC',
    padding: '1rem 0.875rem 6.5rem 0.875rem', // 96px+ bottom navigation bar clearance
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  container: {
    maxWidth: '480px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  containerFull: {
    width: '100%',
    height: '100%',
    maxWidth: '480px',
    margin: '0 auto',
    padding: 0,
    overflow: 'hidden',
    position: 'relative',
    touchAction: 'none',
  },

  // Gate Loading
  gateLoadingWrapper: {
    minHeight: 'calc(100vh - 62px)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    padding: '24px',
    textAlign: 'center',
    gap: '12px',
  },
  gateLoadingText: {
    fontSize: '13px',
    fontWeight: '700',
    color: '#0F172A',
  },

  // Location Required Modal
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
    padding: '1.25rem',
  },
  locationModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.5rem',
    maxWidth: '380px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.15)',
  },
  locationModalIconCircle: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    backgroundColor: '#FEF2F2',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem',
  },
  locationModalTitle: {
    margin: '0 0 0.5rem 0',
    fontSize: '1.1rem',
    fontWeight: '800',
    color: '#0F172A',
  },
  locationModalText: {
    margin: '0 0 1.25rem 0',
    fontSize: '0.84rem',
    color: '#64748B',
    lineHeight: 1.5,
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
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)',
  },

  // Error Banner
  errorBanner: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '12px',
    padding: '10px 12px',
  },
  errorTag: {
    display: 'block',
    fontSize: '10px',
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: '0.04em',
    marginBottom: '2px',
  },
  errorText: {
    fontSize: '12px',
    color: '#991B1B',
    margin: 0,
    lineHeight: 1.4,
  },

  reconnectBanner: {
    backgroundColor: 'var(--demo, #FEF3C7)',
    border: '1px solid var(--border, #E2E8F0)',
    borderRadius: '16px',
    padding: '12px 14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    boxShadow: 'var(--shadow-sm, 0 1px 3px rgba(15, 23, 42, 0.04))',
  },
  reconnectLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  reconnectPulse: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: 'var(--demo-foreground, #78350F)',
    animation: 'rfPulse 1.5s infinite',
    flexShrink: 0,
  },
  reconnectTitle: {
    fontSize: '11px',
    fontWeight: '800',
    letterSpacing: '0.06em',
    color: 'var(--demo-foreground, #78350F)',
    textTransform: 'uppercase',
    display: 'block',
  },
  reconnectSubtitle: {
    fontSize: '12px',
    color: '#334155',
    margin: '2px 0 0 0',
    lineHeight: 1.3,
  },
  reconnectRetryBtn: {
    padding: '6px 12px',
    borderRadius: '8px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    color: '#1E293B',
    fontSize: '11px',
    fontWeight: '700',
    cursor: 'pointer',
    flexShrink: 0,
  },

  // Push Notification Prompt Banner (Day 43 - RapidFix Design Language)
  fcmPromptBanner: {
    backgroundColor: '#FFFFFF',
    border: '1.5px solid #E2E8F0',
    borderRadius: '16px',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
    marginBottom: '4px',
  },
  fcmPromptIconCircle: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: '2px',
  },
  fcmPromptHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginBottom: '2px',
  },
  fcmPromptTag: {
    fontSize: '10px',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '0.06em',
  },
  fcmPromptLiveDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#0F172A',
  },
  fcmPromptTitle: {
    margin: '0 0 3px 0',
    fontSize: '13px',
    fontWeight: '800',
    color: '#0F172A',
  },
  fcmPromptText: {
    fontSize: '12px',
    color: '#64748B',
    margin: '0 0 12px 0',
    lineHeight: 1.45,
  },
  fcmPromptActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  fcmEnableBtn: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '10px',
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.12)',
    transition: 'background-color 0.15s ease',
  },
  fcmDismissBtn: {
    backgroundColor: '#F8FAFC',
    color: '#475569',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '8px 14px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },

  // Active Ongoing Job Banner (Day 34)
  activeJobBanner: {
    backgroundColor: '#0F172A',
    borderRadius: '16px',
    padding: '12px 14px',
    border: '1.5px solid #F59E0B',
    boxShadow: '0 6px 18px rgba(15, 23, 42, 0.25)',
  },
  activeJobHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: '8px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    marginBottom: '8px',
  },
  activePulseDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#10B981',
    boxShadow: '0 0 0 3px rgba(16, 185, 129, 0.35)',
    animation: 'rfPulse 2s infinite',
  },
  activeJobTag: {
    fontSize: '11px',
    fontWeight: '800',
    letterSpacing: '0.06em',
    color: '#F59E0B',
  },
  activeJobIdBadge: {
    fontSize: '11px',
    fontFamily: 'monospace',
    fontWeight: '700',
    color: '#94A3B8',
  },
  activeJobBody: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
  },
  activeJobTitle: {
    margin: '0 0 3px 0',
    fontSize: '13px',
    fontWeight: '800',
    color: '#FFFFFF',
    textTransform: 'capitalize',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  activeJobLocationRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  activeJobLocationText: {
    fontSize: '11px',
    color: '#94A3B8',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  resumeNavBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#F59E0B',
    color: '#0F172A',
    fontWeight: '800',
    fontSize: '12px',
    padding: '7px 12px',
    borderRadius: '10px',
    border: 'none',
    cursor: 'pointer',
    flexShrink: 0,
    boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)',
  },

  // 1. Tactical Duty Command Card
  dutyCommandCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1.5px solid #E2E8F0',
    transition: 'all 0.25s ease',
  },
  dutyTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
  },
  dutyBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '4px',
  },
  dutyStatusDot: {
    width: '9px',
    height: '9px',
    borderRadius: '50%',
    transition: 'all 0.3s ease',
  },
  dutyStatusText: {
    fontSize: '13px',
    fontWeight: '800',
    letterSpacing: '0.02em',
  },
  dutyAddressRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '12px',
    color: '#64748B',
  },
  dutyAddressText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  dutySubMetaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: '6px',
    fontSize: '11px',
    color: '#64748B',
  },
  dutyShiftTimeText: {
    fontSize: '11px',
    color: '#475569',
  },
  metaDivider: {
    color: '#94A3B8',
  },
  dutyGpsLockText: {
    fontSize: '11px',
    color: '#475569',
    fontWeight: '600',
  },
  dutySwitchTrack: {
    width: '56px',
    height: '30px',
    borderRadius: '15px',
    border: 'none',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    transition: 'background-color 0.25s ease',
    padding: 0,
    flexShrink: 0,
  },
  dutySwitchKnob: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  dutyKnobOffDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#94A3B8',
  },

  // 2. Full-Width Discovery Radar HUD
  radarSectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '14px',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
  },
  radarCardFull: {
    position: 'fixed',
    top: '62px',
    bottom: '58px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: '100%',
    maxWidth: '480px',
    padding: 0,
    margin: 0,
    backgroundColor: '#FFFFFF',
    border: 'none',
    borderRadius: 0,
    zIndex: 40,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    touchAction: 'none',
  },
  radarHeaderBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  radarTitle: {
    margin: 0,
    fontSize: '14px',
    fontWeight: '800',
    color: '#0F172A',
  },
  radarControlsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  satelliteToggleBtn: {
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  reLocateIconBtn: {
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  mapContainer: {
    position: 'relative',
    height: '250px',
    borderRadius: '12px',
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
  },
  mapContainerFull: {
    position: 'relative',
    width: '100%',
    height: '100%',
    backgroundColor: '#F8FAFC',
  },
  mapCanvas: {
    width: '100%',
    height: '100%',
  },
  osmIframe: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    border: 'none',
  },
  mapZoomControls: {
    position: 'absolute',
    top: '10px',
    right: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    zIndex: 10,
  },
  mapZoomControlsFull: {
    position: 'absolute',
    top: '16px',
    right: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    zIndex: 50,
  },
  zoomIconBtn: {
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
  },
  radarStatusRibbon: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '10px',
    padding: '8px 10px',
    borderRadius: '8px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
  },
  radarStatusText: {
    fontSize: '11px',
    color: '#475569',
    lineHeight: 1.4,
  },

  // 3. Balanced 2-Column Performance Hub
  performanceSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  sectionHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: '2px',
  },
  sectionMetaTag: {
    display: 'block',
    fontSize: '10px',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  sectionHeading: {
    margin: '2px 0 0 0',
    fontSize: '15px',
    fontWeight: '800',
    color: '#0F172A',
  },
  viewLedgerLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '11px',
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    padding: '4px 8px',
    borderRadius: '6px',
    textDecoration: 'none',
    transition: 'all 0.15s ease',
  },
  statsTwoColGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '10px',
  },
  metricCard: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  metricCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '6px',
  },
  metricLabel: {
    fontSize: '10px',
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  metricIconCircle: {
    width: '24px',
    height: '24px',
    borderRadius: '6px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValueRow: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '2px',
    marginBottom: '4px',
  },
  metricCurrencyGlyph: {
    fontSize: '16px',
    fontWeight: '800',
    color: '#0F172A',
  },
  metricMainNumber: {
    fontSize: '22px',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.02em',
    fontVariantNumeric: 'tabular-nums',
  },
  metricUnitLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#64748B',
    marginLeft: '3px',
  },
  metricSubInfo: {
    fontSize: '11px',
    color: '#64748B',
  },

  // Trust Score Card
  trustScoreCard: {
    backgroundColor: '#FFFFFF',
  },
  trustScoreRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '10px',
  },
  trustStarCircle: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: '#FEF9C3',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  trustTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '2px',
  },
  trustTitleNumber: {
    fontSize: '15px',
    fontWeight: '800',
    color: '#0F172A',
  },
  trustSubtextLabel: {
    fontSize: '11px',
    color: '#64748B',
  },
  verifiedPartnerPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '11px',
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    padding: '4px 8px',
    borderRadius: '6px',
  },

  // 4. Roadside Readiness Gear Card
  gearCard: {
    backgroundColor: '#FFFFFF',
  },
  gearHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px',
  },
  gearHeading: {
    margin: '2px 0 0 0',
    fontSize: '14px',
    fontWeight: '800',
    color: '#0F172A',
  },
  gearSubtext: {
    fontSize: '11px',
    color: '#64748B',
    margin: '0 0 10px 0',
  },
  gearChipsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px',
  },
  gearChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 10px',
    borderRadius: '10px',
    border: '1px solid #E2E8F0',
    fontSize: '11px',
    fontWeight: '600',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.15s ease',
  },

  // 5. Hotline Strip
  supportStrip: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
    padding: '12px',
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    textAlign: 'center',
  },
  supportLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#64748B',
  },
  supportLink: {
    fontSize: '12px',
    fontWeight: '800',
    color: '#0F172A',
    textDecoration: 'none',
  },
  supportSub: {
    fontSize: '10px',
    color: '#94A3B8',
  },
};
