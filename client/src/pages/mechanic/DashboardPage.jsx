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
import { Link, useNavigate } from 'react-router-dom';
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
  LayoutDashboard
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mechanicAPI, requestAPI } from '../../services/api';
import { 
  getDeviceCoordinates, 
  reverseGeocode, 
  loadGoogleMaps 
} from '../../services/locationService';
import DispatchAlertModal from '../../components/mechanic/DispatchAlertModal';
import {
  subscribeToIncomingDispatches,
  subscribeToDispatchClaimed
} from '../../services/socket';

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
 * Creates an animated SVG Breakdown Pin for the Customer's emergency location:
 * - Concentric emergency red pulse halo waves
 * - Solid dark slate (#0F172A) badge with emergency red (#DC2626) core
 * - Warning hazard exclamation triangle
 * - Label pill beneath with "Breakdown Spot"
 */
const createBreakdownPinIcon = (maps) => {
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="108" height="74" viewBox="0 0 108 74">
  <defs>
    <filter id="bdShadow" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.35"/>
    </filter>
  </defs>

  <!-- 1. Concentric Animated Distress Radar Waves (Red Highway Alert) -->
  <circle cx="54" cy="24" r="16" fill="none" stroke="#DC2626" stroke-width="2.5" opacity="0.8">
    <animate attributeName="r" values="16;28;16" dur="1.8s" repeatCount="indefinite" />
    <animate attributeName="opacity" values="0.8;0;0.8" dur="1.8s" repeatCount="indefinite" />
  </circle>
  <circle cx="54" cy="24" r="15" fill="#DC2626" opacity="0.2">
    <animate attributeName="r" values="14;24;14" dur="1.8s" begin="0.4s" repeatCount="indefinite" />
    <animate attributeName="opacity" values="0.25;0;0.25" dur="1.8s" begin="0.4s" repeatCount="indefinite" />
  </circle>

  <!-- 2. Solid Outer Border & Base Disc -->
  <circle cx="54" cy="24" r="16" fill="#0F172A" stroke="#FFFFFF" stroke-width="2.2" filter="url(#bdShadow)"/>
  <circle cx="54" cy="24" r="13" fill="#DC2626"/>

  <!-- 3. Roadside Warning Hazard Triangle -->
  <path d="M54 15.5 L62.5 29.5 H45.5 Z" fill="#FFFFFF"/>
  <rect x="53.1" y="20" width="1.8" height="5" rx="0.9" fill="#DC2626"/>
  <circle cx="54" cy="27.2" r="1" fill="#DC2626"/>

  <!-- 4. Label Pill Underneath -->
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
  // 1B. INCOMING DISPATCH ALERT STATE (DAY 33 - STITCH SCREEN 10)
  // ───────────────────────────────────────────────────────────────────────────
  const [incomingDispatch, setIncomingDispatch] = useState(null);

  // ───────────────────────────────────────────────────────────────────────────
  // 1C. ACTIVE ONGOING JOB STATE (DAY 34 - LIVE RESUME NAVIGATION / REPAIR)
  // ───────────────────────────────────────────────────────────────────────────
  const [activeJob, setActiveJob] = useState(null);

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

  // Driving Route Telemetry & Directions Renderer (Screen 10 Google Maps route)
  const [routeTelemetry, setRouteTelemetry] = useState(null); // { distance: '...', duration: '...' }
  const directionsRendererRef = useRef(null);
  const customerMarkerRef = useRef(null);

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

      // Check for any active ongoing breakdown assignment (Day 34)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ───────────────────────────────────────────────────────────────────────────
  // Real-Time Incoming Dispatch Listener (Day 33)
  // Listens for 'new_service_request' / 'job_assigned' and 'dispatch_claimed'
  // ───────────────────────────────────────────────────────────────────────────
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
          return null; // Dismiss alert modal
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

  /**
   * PWA Viewport Scroll Lock:
   * When an emergency dispatch alert arrives, lock window scroll to (0,0) and disable
   * touchAction and overflow on document and body so swiping on the screen/map never
   * pushes the sticky navbar away or exposes a blank white gap above the map.
   */
  useEffect(() => {
    if (incomingDispatch) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      const origBodyOverflow = document.body.style.overflow;
      const origBodyTouchAction = document.body.style.touchAction;
      const origDocOverflow = document.documentElement.style.overflow;
      const origDocTouchAction = document.documentElement.style.touchAction;

      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
      document.documentElement.style.overflow = 'hidden';
      document.documentElement.style.touchAction = 'none';

      return () => {
        document.body.style.overflow = origBodyOverflow || '';
        document.body.style.touchAction = origBodyTouchAction || '';
        document.documentElement.style.overflow = origDocOverflow || '';
        document.documentElement.style.touchAction = origDocTouchAction || '';
      };
    }
  }, [Boolean(incomingDispatch)]);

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
          // Initialize Clean Google Map (Strictly Normal Colors, ZERO Green Tints)
          mapInstanceRef.current = new maps.Map(mapRef.current, {
            center,
            zoom: 15,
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

          // 2. Hardware-accelerated Marker (Native Google Maps Marker pinned to GPS coordinates)
          markerInstanceRef.current = new maps.Marker({
            position: center,
            map: mapInstanceRef.current,
            icon: createMechanicMarkerIcon(maps, isOnline),
            zIndex: 100,
            optimized: false,
          });
        } else {
          // Re-center smoothly and sync marker & circle
          mapInstanceRef.current.panTo(center);
          markerInstanceRef.current?.setPosition(center);
          markerInstanceRef.current?.setIcon(createMechanicMarkerIcon(maps, isOnline));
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
   * Real-Time Google Maps Driving Directions Route (Screen 10)
   * Connects Mechanic Location to Customer Breakdown Location with:
   * - Native turn-by-turn driving route polyline
   * - Fitted map bounds displaying both points cleanly above the bottom sheet
   * - Real Google directions driving distance and duration telemetry
   */
  useEffect(() => {
    let isCancelled = false;

    // If dispatch is dismissed or inactive, clean up route and re-center on mechanic
    if (!incomingDispatch || !coords || !mapInstanceRef.current) {
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setMap(null);
        directionsRendererRef.current = null;
      }
      if (customerMarkerRef.current) {
        customerMarkerRef.current.setMap(null);
        customerMarkerRef.current = null;
      }
      setRouteTelemetry(null);

      // Re-center on mechanic's location smoothly
      if (coords && mapInstanceRef.current && window.google?.maps) {
        mapInstanceRef.current.panTo(new window.google.maps.LatLng(coords.latitude, coords.longitude));
        mapInstanceRef.current.setZoom(15);
      }
      return;
    }

    const custCoords = incomingDispatch.userCoordinates;
    if (!custCoords || custCoords.length < 2) return;

    // GeoJSON format: [longitude, latitude]
    const [custLng, custLat] = custCoords;
    if (typeof custLat !== 'number' || typeof custLng !== 'number') return;

    const computeAndRenderRoute = async () => {
      try {
        const maps = await loadGoogleMaps();
        if (isCancelled || !mapInstanceRef.current) return;

        const origin = new maps.LatLng(coords.latitude, coords.longitude);
        const destination = new maps.LatLng(custLat, custLng);

        // 1. Initialize Directions Renderer if not yet created (suppress default A & B markers)
        if (!directionsRendererRef.current) {
          directionsRendererRef.current = new maps.DirectionsRenderer({
            map: mapInstanceRef.current,
            suppressMarkers: true, // Eliminates ugly default red "A" and "B" letter circles
            preserveViewport: true,
            polylineOptions: {
              strokeColor: '#2563EB', // Google Maps navigation blue
              strokeWeight: 5,
              strokeOpacity: 0.9,
            },
          });
        } else {
          directionsRendererRef.current.setMap(mapInstanceRef.current);
          directionsRendererRef.current.setOptions({ suppressMarkers: true });
        }

        // 2. Request driving directions from Google Maps DirectionsService
        const directionsService = new maps.DirectionsService();
        directionsService.route(
          {
            origin,
            destination,
            travelMode: maps.TravelMode.DRIVING,
          },
          (result, status) => {
            if (isCancelled || !mapInstanceRef.current) return;

            if (status === maps.DirectionsStatus.OK && result) {
              directionsRendererRef.current.setDirections(result);

              // Render custom animated Breakdown Spot marker at destination (replaces red "B" pin)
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

              // Extract route distance and ETA duration
              const leg = result.routes?.[0]?.legs?.[0];
              if (leg) {
                setRouteTelemetry({
                  distance: leg.distance?.text,
                  duration: leg.duration?.text,
                });
              }

              // Fit bounds with padding so route is visible in upper half of screen above sheet
              if (result.routes?.[0]?.bounds) {
                mapInstanceRef.current.fitBounds(result.routes[0].bounds, {
                  top: 70,
                  bottom: 340,
                  left: 24,
                  right: 24,
                });
              }
            } else {
              console.warn('[DashboardPage] Directions service failed or fallback:', status);
              // Fallback: draw straight-line bounds and place customer marker
              const bounds = new maps.LatLngBounds();
              bounds.extend(origin);
              bounds.extend(destination);
              mapInstanceRef.current.fitBounds(bounds, {
                top: 70,
                bottom: 340,
                left: 24,
                right: 24,
              });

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
            }
          }
        );
      } catch (err) {
        console.warn('[DashboardPage] Route computation error:', err);
      }
    };

    computeAndRenderRoute();

    return () => {
      isCancelled = true;
    };
  }, [incomingDispatch, coords]);

  /**
   * Smoothly trigger Google Maps viewport resize when switching between standard radar and full-screen dispatch route
   */
  useEffect(() => {
    if (mapInstanceRef.current && window.google?.maps) {
      const resizeTimer = setTimeout(() => {
        window.google.maps.event.trigger(mapInstanceRef.current, 'resize');
      }, 50);
      return () => clearTimeout(resizeTimer);
    }
  }, [Boolean(incomingDispatch)]);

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
    const currentVerification = dashboardData?.mechanic?.verificationStatus || user?.verificationStatus || 'pending';
    const isApprovedMechanic = 
      dashboardData?.mechanic?.verificationStatus === 'approved' ||
      dashboardData?.mechanic?.isVerified === true ||
      user?.verificationStatus === 'approved' ||
      user?.isVerified === true;

    if (targetOnline && !isApprovedMechanic) {
      setToggleError(`Cannot go online. Profile verification status is '${currentVerification}'. Administrator KYC approval is required before accepting dispatches.`);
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

  const isMechanicApproved = 
    dashboardData?.mechanic?.verificationStatus === 'approved' ||
    dashboardData?.mechanic?.isVerified === true ||
    user?.verificationStatus === 'approved' ||
    user?.isVerified === true;

  // ───────────────────────────────────────────────────────────────────────────
  // STRICT COMPLIANCE GATE: Unapproved or pending partners never leak dashboard
  // ───────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoading && !isMechanicApproved) {
      navigate('/mechanic/kyc', { replace: true });
    }
  }, [isLoading, isMechanicApproved, navigate]);

  if (isLoading || !isMechanicApproved) {
    return (
      <div style={styles.gateLoadingWrapper}>
        <Loader2 size={36} color="var(--primary)" style={{ animation: 'rfSpin 1s linear infinite' }} />
        <p style={styles.gateLoadingText}>
          {!isMechanicApproved
            ? 'Access Restricted: Routing to Partner KYC Verification...'
            : 'Connecting to Live Shift Telemetry...'}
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

        {/* Executive Duty Error Toast Card */}
        {toggleError && (
          <div style={styles.executiveErrorCard}>
            <div style={styles.executiveErrorIconWrap}>
              <AlertCircle size={18} color="#DC2626" />
            </div>
            <div style={{ flex: 1 }}>
              <span style={styles.executiveErrorTag}>DUTY ACCESS NOTICE</span>
              <p style={styles.executiveErrorText}>{toggleError}</p>
            </div>
          </div>
        )}

        {/* ─── 0. ACTIVE ONGOING JOB ALERT BANNER (Day 34) ────────────────────── */}
        {activeJob && ['accepted', 'en_route', 'arrived', 'in_progress'].includes(activeJob.status) && (
          <section style={styles.activeJobBanner}>
            <div style={styles.activeJobBannerHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={styles.activeJobPulseDot} />
                <span style={styles.activeJobBannerTag}>
                  {activeJob.status === 'in_progress' ? 'REPAIR IN PROGRESS' :
                   activeJob.status === 'arrived' ? 'ARRIVED • AWAITING PIN' :
                   'ACTIVE ASSIGNED DISPATCH'}
                </span>
              </div>
              <span style={styles.activeJobIdBadge}>
                #{String(activeJob._id).slice(-6).toUpperCase()}
              </span>
            </div>

            <div style={styles.activeJobBannerBody}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={styles.activeJobIssueTitle}>
                  {activeJob.serviceTitle || (typeof activeJob.issueType === 'string' ? activeJob.issueType.replace(/_/g, ' ').toUpperCase() : 'Breakdown Assistance')}
                </h3>
                <div style={styles.activeJobAddressRow}>
                  <MapPin size={13} color="#94A3B8" style={{ flexShrink: 0 }} />
                  <span style={styles.activeJobAddressText}>
                    {activeJob.address || activeJob.location?.address || 'Customer Location'}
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
                style={styles.resumeJobBtn}
              >
                {['accepted', 'en_route'].includes(activeJob.status) ? (
                  <>
                    <Navigation size={15} color="#FFFFFF" />
                    <span>Resume Nav</span>
                  </>
                ) : (
                  <>
                    <Wrench size={15} color="#FFFFFF" />
                    <span>Resume Job</span>
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* ─── 1. DUTY STATUS & SLIDING TOGGLE CARD (Hidden during active dispatch) ─ */}
        {!incomingDispatch && (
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
        )}

        {/* ─── 2. LIVE MAP DISCOVERY RADAR / EMERGENCY DISPATCH ROUTE ──────── */}
        <section style={incomingDispatch ? styles.radarCardFull : styles.radarCard}>
          {!incomingDispatch && (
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
          )}

          {/* Clean Map Viewport (Full-screen during dispatch, compact radar in standby) */}
          <div style={incomingDispatch ? styles.mapContainerFull : styles.mapContainer}>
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
            <div style={incomingDispatch ? styles.mapZoomControlsFull : styles.mapZoomControls}>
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

          {!incomingDispatch && (
            <div style={styles.radarFooterStrip}>
              <Radio size={14} color="#64748B" />
              <span style={styles.radarFooterText}>
                {isOnline 
                  ? 'Radar Active • Listening for nearby roadside breakdown requests' 
                  : 'Standby • Switch duty online to receive emergency dispatches'}
              </span>
            </div>
          )}
        </section>

        {/* ─── 3. TODAY'S SHIFT METRICS (Hidden during active dispatch) ─────── */}
        {!incomingDispatch && (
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

  gateLoadingWrapper: {
    minHeight: 'calc(100vh - 62px)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    fontFamily: 'var(--font-body)',
    padding: '24px',
    textAlign: 'center',
  },
  gateLoadingText: {
    marginTop: '14px',
    fontSize: '13px',
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: 'var(--font-heading)',
  },

  // Executive Alerts & Badges
  executiveErrorCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    backgroundColor: '#FFFFFF',
    border: '1.5px solid #FECACA',
    borderRadius: '14px',
    padding: '12px 14px',
    marginBottom: '1rem',
    boxShadow: '0 4px 14px rgba(220, 38, 38, 0.06)',
  },
  executiveErrorIconWrap: {
    width: '32px',
    height: '32px',
    borderRadius: '10px',
    backgroundColor: '#FEE2E2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  executiveErrorTag: {
    fontSize: '10px',
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    display: 'block',
    marginBottom: '2px',
  },
  executiveErrorText: {
    fontSize: '12px',
    color: '#475569',
    margin: 0,
    lineHeight: 1.4,
    fontWeight: '500',
  },

  // Active Job Banner (Day 34)
  activeJobBanner: {
    backgroundColor: '#0F172A',
    borderRadius: '16px',
    padding: '1rem',
    border: '1.5px solid #F59E0B',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.25)',
    marginBottom: '1rem',
  },
  activeJobBannerHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.6rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    paddingBottom: '0.45rem',
  },
  activeJobPulseDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#10B981',
    boxShadow: '0 0 0 3px rgba(16, 185, 129, 0.35)',
    animation: 'rfPulse 2s infinite',
  },
  activeJobBannerTag: {
    fontSize: '0.68rem',
    fontWeight: '800',
    letterSpacing: '0.08em',
    color: '#F59E0B',
    textTransform: 'uppercase',
  },
  activeJobIdBadge: {
    fontSize: '0.72rem',
    fontFamily: 'monospace',
    fontWeight: '700',
    color: '#94A3B8',
  },
  activeJobBannerBody: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
  },
  activeJobIssueTitle: {
    margin: '0 0 0.25rem 0',
    fontSize: '0.92rem',
    fontWeight: '800',
    color: '#FFFFFF',
    textTransform: 'capitalize',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  activeJobAddressRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  activeJobAddressText: {
    fontSize: '0.75rem',
    color: '#94A3B8',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  resumeJobBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#F59E0B',
    color: '#0F172A',
    fontWeight: '800',
    fontSize: '0.8rem',
    padding: '0.55rem 0.85rem',
    borderRadius: '10px',
    border: 'none',
    cursor: 'pointer',
    flexShrink: 0,
    boxShadow: '0 2px 8px rgba(245, 158, 11, 0.35)',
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

  // 2. Radar Card (Normal compact radar)
  radarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.15rem',
    marginBottom: '1rem',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
  },
  // 2B. Full-Screen Route Map on Emergency Dispatch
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
    boxShadow: 'none',
    zIndex: 40,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    touchAction: 'none',
  },
  mapContainerFull: {
    position: 'relative',
    width: '100%',
    height: '100%',
    borderRadius: 0,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    border: 'none',
    margin: 0,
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
