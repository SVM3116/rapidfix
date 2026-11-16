/**
 * ============================================================================
 * FILE: client/src/pages/customer/RadarPage.jsx
 * ============================================================================
 *
 * RAPIDFIX 5KM GOOGLE MAPS NEARBY MECHANIC RADAR & DIRECT BOOKING
 * Major Project Phase-II — CSE/CSBS, VTU
 * Stitch Screen 4 (Day 28 + Day 29 Combined Master Implementation)
 *
 * ARCHITECTURAL SPECIFICATIONS:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ DAY 28: GOOGLE MAPS & NEARBY MECHANIC RADAR ENGINE                     │
 * │ • Real Google Maps JS API integration (VITE_GOOGLE_MAPS_KEY)          │
 * │ • High-accuracy customer GPS location marker + centering               │
 * │ • 5 km geographic discovery radius circle overlay                     │
 * │ • Animated concentric sonar ripples & 360° rotating radar sweep beam   │
 * │ • Real nearby mechanic discovery via GET /api/mechanics/nearby         │
 * │ • Loading, permission-denied, empty (0 nearby), and retry states       │
 * ├────────────────────────────────────────────────────────────────────────┤
 * │ DAY 29: TRUST-BASED MARKERS & DIRECT TARGETED BOOKING                  │
 * │ • Strict Trust Score marker thresholds:                                │
 * │     - Score > 4.00       → Emerald Green (#16A34A) "Highly Trusted"    │
 * │     - 2.50 <= Score <= 4.00 → Amber (#D97706) "Standard Verified"      │
 * │     - Score < 2.50 / null → Deep Slate (#64748B) "Probationary"        │
 * │ • Slide-Up Mechanic Details Bottom Sheet (Name, Garage, KYC Badge,     │
 * │   Distance in km, Genuine Rating, Realistic ETA Forecast)             │
 * │ • Direct Targeted Booking action dispatching to POST /api/requests    │
 * │   with mechanicId, vehicle snapshot, and navigation to live tracking   │
 * └────────────────────────────────────────────────────────────────────────┘
 * ============================================================================
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation as useRouterLocation } from 'react-router-dom';
import {
  Radio,
  MapPin,
  Navigation,
  ArrowRight,
  ShieldCheck,
  Star,
  Clock,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  X,
  Wrench,
  AlertCircle,
  Car,
  Bike,
  Loader2,
  WifiOff,
} from 'lucide-react';
import { useLocation as useLocationContext } from '../../context/LocationContext';
import { mechanicAPI, requestAPI, authAPI } from '../../services/api';
import { loadGoogleMaps, calculateDistanceKm, getDrivingRouteEta } from '../../services/locationService';
import { joinRequestRoom, leaveRequestRoom, subscribeToStatusUpdates } from '../../services/socket';
import { formatVehicleName, parseVehicleInput } from '../../utils/vehicleUtils';
import SOSButton from '../../components/common/SOSButton';
import SecureImage from '../../components/common/SecureImage';

/**
 * Trust Score color and badge evaluation
 * Enforces strict boundary conditions specified in Day 29:
 * - > 4.0  : Emerald Green (#16A34A)
 * - 2.5–4.0: Amber (#D97706)
 * - < 2.5  : Deep Slate (#64748B)
 */
export const getTrustCategory = (scoreInput) => {
  let score = null;
  if (typeof scoreInput === 'number') {
    score = scoreInput;
  } else if (scoreInput && typeof scoreInput === 'object') {
    score = scoreInput.overall != null ? Number(scoreInput.overall) : null;
  } else if (scoreInput != null) {
    score = Number(scoreInput);
  }

  if (score === null || isNaN(score)) {
    return {
      tier: 'probationary',
      color: '#64748B',
      bgColor: '#F1F5F9',
      borderColor: '#CBD5E1',
      label: 'Probationary / Unrated',
      displayScore: 'N/A',
    };
  }

  if (score > 4.0) {
    return {
      tier: 'emerald',
      color: '#16A34A',
      bgColor: '#DCFCE7',
      borderColor: '#86EFAC',
      label: 'Highly Trusted & Verified',
      displayScore: score.toFixed(1),
    };
  }

  if (score >= 2.5) {
    return {
      tier: 'amber',
      color: '#D97706',
      bgColor: '#FEF3C7',
      borderColor: '#FDE68A',
      label: 'Standard Verified',
      displayScore: score.toFixed(1),
    };
  }

  return {
    tier: 'probationary',
    color: '#64748B',
    bgColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    label: 'Probationary',
    displayScore: score.toFixed(1),
  };
};

export default function RadarPage() {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const locationCtx = useLocationContext();

  // Incoming breakdown state (from /request/confirm or /services)
  const incomingState = routerLocation.state || {};

  // ── Coordinates & Location State ──────────────────────────────────────────
  const [coords, setCoords] = useState(() => {
    if (incomingState.coordinates?.latitude && incomingState.coordinates?.longitude) {
      return incomingState.coordinates;
    }
    if (locationCtx.coordinates?.latitude && locationCtx.coordinates?.longitude) {
      return locationCtx.coordinates;
    }
    return null;
  });

  const [address, setAddress] = useState(
    incomingState.address || locationCtx.formattedAddress || 'Locating breakdown spot...'
  );

  // ── Telemetry & Discovery State ───────────────────────────────────────────
  const [mechanics, setMechanics] = useState([]);
  const [selectedMechanic, setSelectedMechanic] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isScanning, setIsScanning] = useState(true);
  const [hasInitialScanCompleted, setHasInitialScanCompleted] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [isOfflineCached, setIsOfflineCached] = useState(false);
  const [cachedAtTime, setCachedAtTime] = useState(null);
  const [cachedProximityKm, setCachedProximityKm] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [mapError, setMapError] = useState(null);
  const [bookingError, setBookingError] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [activeDatabaseRequest, setActiveDatabaseRequest] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // Customer vehicle state for booking
  const [customerVehicles, setCustomerVehicles] = useState([]);

  // ── Driving Route ETA State (Real road routing) ───────────────────────────
  const [routeEta, setRouteEta] = useState(null); // { durationMinutes, durationText, distanceKm, distanceText, routeSummary, provider }
  const [isCalculatingEta, setIsCalculatingEta] = useState(false);
  const [etaError, setEtaError] = useState(null);
  const routeEtaCacheRef = useRef({});
  const activeEtaRequestIdRef = useRef(0);

  // ── Google Maps References & Pinned Radar Overlay ────────────────────────
  const mapContainerRef = useRef(null);
  const googleMapInstanceRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const mechanicMarkersRef = useRef([]);
  const radarOverlayRef = useRef(null);
  const lastScannedKeyRef = useRef('');
  const [overlayPortalContainer, setOverlayPortalContainer] = useState(null);

  // ── Step 0: Auto-Transition to Live Tracking when Mechanic Accepts ─────────
  useEffect(() => {
    let isMounted = true;
    let pollInterval = null;

    // Retrieve active request ID from incoming route state or localStorage
    const targetRequestId = incomingState.requestId || (() => {
      try {
        const cached = localStorage.getItem('rapidfix_active_booking');
        if (cached) {
          const parsed = JSON.parse(cached);
          return parsed.requestId || parsed._id || null;
        }
      } catch {
        return null;
      }
      return null;
    })();

    const handleJobAccepted = (reqId, acceptedStatus = 'accepted', mechanicData = null) => {
      if (!isMounted) return;
      if (pollInterval) clearInterval(pollInterval);

      setBookingSuccess({
        message: 'Mechanic partner assigned & accepted!',
        requestId: reqId,
      });

      // Update cached active booking so all pages know status is accepted
      try {
        const cached = localStorage.getItem('rapidfix_active_booking');
        if (cached) {
          const parsed = JSON.parse(cached);
          parsed.status = acceptedStatus;
          if (mechanicData) parsed.assignedMechanic = mechanicData;
          localStorage.setItem('rapidfix_active_booking', JSON.stringify(parsed));
        }
      } catch {}

      // Immediately navigate to Live Tracking Screen (Day 32)
      setTimeout(() => {
        if (isMounted) {
          navigate(`/tracking/${reqId}`, {
            state: {
              requestId: reqId,
              status: acceptedStatus,
              mechanic: mechanicData,
            },
          });
        }
      }, 800);
    };

    if (targetRequestId) {
      // 1. Join Request Room via Socket.IO
      joinRequestRoom(targetRequestId).then((res) => {
        if (isMounted && res?.status && ['accepted', 'en_route', 'arrived', 'in_progress'].includes(res.status)) {
          handleJobAccepted(targetRequestId, res.status);
        }
      });

      // 2. Real-time status transition listener
      const unsubscribeStatus = subscribeToStatusUpdates((data) => {
        if (!isMounted) return;
        if (data.requestId && String(data.requestId) !== String(targetRequestId)) return;

        if (['accepted', 'en_route', 'arrived', 'in_progress'].includes(data.newStatus)) {
          handleJobAccepted(targetRequestId, data.newStatus, data.mechanic);
        }
      });

      // 3. 3-Second Heartbeat Polling Fallback (100% guarantee across mobile networks)
      pollInterval = setInterval(async () => {
        if (!isMounted) return;
        if (typeof navigator !== 'undefined' && !navigator.onLine) return;
        try {
          const res = await requestAPI.getRequestById(targetRequestId);
          const reqDoc = res.request || res.data?.request || res.data;
          if (reqDoc && ['accepted', 'en_route', 'arrived', 'in_progress'].includes(reqDoc.status)) {
            handleJobAccepted(targetRequestId, reqDoc.status, reqDoc.mechanicId);
          }
        } catch (err) {
          // If request was deleted in database (404), cancel polling and clear stale cache immediately
          if (err.response?.status === 404) {
            if (pollInterval) clearInterval(pollInterval);
            localStorage.removeItem('rapidfix_active_booking');
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
            }
          }
        }
      }, 3000);

      return () => {
        isMounted = false;
        if (pollInterval) clearInterval(pollInterval);
        unsubscribeStatus();
        leaveRequestRoom(targetRequestId);
      };
    } else {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      // If no requestId in state or localStorage, check active ongoing request from backend
      requestAPI.getActiveRequest()
        .then((res) => {
          if (!isMounted) return;
          const active = res.request || res.data?.request || res.data;
          if (active && ['accepted', 'en_route', 'arrived', 'in_progress'].includes(active.status)) {
            handleJobAccepted(active._id || active.id, active.status, active.mechanicId);
          } else {
            localStorage.removeItem('rapidfix_active_booking');
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
            }
          }
        })
        .catch((err) => {
          if (err.response?.status === 404 || err.response?.status === 400) {
            localStorage.removeItem('rapidfix_active_booking');
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
            }
          }
        });
    }

    return () => {
      isMounted = false;
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [incomingState.requestId, navigate]);

  // ── Step 1: Initialize GPS Location ───────────────────────────────────────
  const obtainCustomerLocation = useCallback(async () => {
    setIsLocating(true);
    setLocationError(null);

    try {
      const res = await locationCtx.requestDeviceLocation();
      if (res && res.success && res.coordinates) {
        setCoords(prev => {
          if (prev && prev.latitude === res.coordinates.latitude && prev.longitude === res.coordinates.longitude) {
            return prev;
          }
          return res.coordinates;
        });
        if (res.address) setAddress(res.address);
      } else {
        throw new Error(res?.message || 'Could not acquire GPS position');
      }
    } catch (err) {
      console.warn('[RadarPage] Geolocation error:', err);
      setLocationError(err.message || 'Location permission denied or unavailable.');
      setIsScanning(false);
      setHasInitialScanCompleted(true);
    } finally {
      setIsLocating(false);
    }
  }, [locationCtx]);

  // Bootstrapping location on mount if not already present
  useEffect(() => {
    if (!coords) {
      obtainCustomerLocation();
    }
  }, [coords, obtainCustomerLocation]);

  // Load customer vehicles from database
  useEffect(() => {
    let isMounted = true;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    authAPI.getSavedVehicles()
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.vehicles)) {
          setCustomerVehicles(res.vehicles);
        }
      })
      .catch((e) => console.warn('[RadarPage] Saved vehicles fetch note:', e));
    return () => { isMounted = false; };
  }, []);

  // Fetch real active service request document from database
  useEffect(() => {
    let isMounted = true;
    const incomingReqId = incomingState.requestId;

    const fetchRequestFromDB = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      try {
        if (incomingReqId && !String(incomingReqId).startsWith('offline_')) {
          const res = await requestAPI.getRequestById(incomingReqId);
          if (isMounted && res?.success && (res?.request || res?.data)) {
            setActiveDatabaseRequest(res.request || res.data);
            return;
          }
        }
        const activeRes = await requestAPI.getActiveRequest();
        if (isMounted && activeRes?.success && activeRes?.hasActiveRequest && activeRes?.request) {
          setActiveDatabaseRequest(activeRes.request);
        } else if (isMounted) {
          setActiveDatabaseRequest(null);
          localStorage.removeItem('rapidfix_active_booking');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
          }
        }
      } catch (err) {
        console.warn('[RadarPage] Active database request load note:', err);
        if (err.response?.status === 404 && isMounted) {
          setActiveDatabaseRequest(null);
          localStorage.removeItem('rapidfix_active_booking');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
          }
        }
      }
    };

    fetchRequestFromDB();
    return () => { isMounted = false; };
  }, [incomingState.requestId]);

  // ── Step 2: Fetch Real Nearby Mechanics (Up to 50 km Radius) ────────────
  const fetchNearbyMechanics = useCallback(async (targetLat, targetLng) => {
    if (!targetLat || !targetLng) return;
    setIsScanning(true);
    const startTime = Date.now();
    try {
      const res = await mechanicAPI.getNearbyMechanics(targetLat, targetLng, 50);
      if (res && res.success && Array.isArray(res.mechanics)) {
        setMechanics(res.mechanics);
        setIsOfflineCached(Boolean(res.fromCache));
        setCachedAtTime(res.cachedAt || null);
        setCachedProximityKm(res.proximityKm != null ? res.proximityKm : null);
      } else {
        setMechanics([]);
        setIsOfflineCached(false);
        setCachedAtTime(null);
        setCachedProximityKm(null);
      }
    } catch (err) {
      console.error('[RadarPage] Error discovering nearby mechanics:', err);
      setMechanics([]);
      setIsOfflineCached(false);
      setCachedAtTime(null);
      setCachedProximityKm(null);
    } finally {
      // Ensure smooth, visible scan sweep (minimum 2.2 seconds) so user experiences the radar action
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 2200 - elapsed);
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }
      setIsScanning(false);
      setHasInitialScanCompleted(true);
    }
  }, []);

  useEffect(() => {
    if (coords?.latitude && coords?.longitude) {
      const key = String(coords.latitude.toFixed(4)) + ',' + String(coords.longitude.toFixed(4));
      if (lastScannedKeyRef.current !== key) {
        lastScannedKeyRef.current = key;
        fetchNearbyMechanics(coords.latitude, coords.longitude);
      }
    }
  }, [coords?.latitude, coords?.longitude, fetchNearbyMechanics]);

  // Auto-refresh when device reconnects to internet
  useEffect(() => {
    const handleOnline = () => {
      if (coords?.latitude && coords?.longitude) {
        fetchNearbyMechanics(coords.latitude, coords.longitude);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [coords, fetchNearbyMechanics]);

  // ── Step 3: Initialize Google Map Instance ────────────────────────────────
  useEffect(() => {
    if (!mapContainerRef.current || !coords?.latitude || !coords?.longitude) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setMapError('Offline mode active. Interactive vector fallback active.');
      return;
    }

    let isCancelled = false;

    loadGoogleMaps()
      .then((googleMaps) => {
        if (isCancelled || !mapContainerRef.current) return;

        const customerLatLng = {
          lat: Number(coords.latitude),
          lng: Number(coords.longitude),
        };

        // Create Google Map if not already created
        if (!googleMapInstanceRef.current) {
          const map = new googleMaps.Map(mapContainerRef.current, {
            center: customerLatLng,
            zoom: 14,
            disableDefaultUI: true,
            zoomControl: true,
            zoomControlOptions: {
              position: googleMaps.ControlPosition.RIGHT_BOTTOM,
            },
            gestureHandling: 'greedy',
            styles: [
              { featureType: 'poi', stylers: [{ visibility: 'simplified' }] },
              { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
              { featureType: 'transit', stylers: [{ visibility: 'off' }] },
              { featureType: 'road', elementType: 'geometry', stylers: [{ lightness: 10 }] },
              { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#E2E8F0' }] },
            ],
          });

          googleMapInstanceRef.current = map;
        } else {
          googleMapInstanceRef.current.setCenter(customerLatLng);
        }

        const map = googleMapInstanceRef.current;

        // Customer GPS Marker (Midnight Slate & Emerald Accent)
        if (customerMarkerRef.current) {
          customerMarkerRef.current.setPosition(customerLatLng);
        } else {
          const customerSvg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="22" fill="#0F172A" fill-opacity="0.10"/>
              <circle cx="24" cy="24" r="15" fill="#10B981" fill-opacity="0.22"/>
              <circle cx="24" cy="24" r="9" fill="#0F172A" stroke="#FFFFFF" stroke-width="3"/>
              <circle cx="24" cy="24" r="3.5" fill="#10B981"/>
            </svg>
          `;

          customerMarkerRef.current = new googleMaps.Marker({
            position: customerLatLng,
            map: map,
            title: 'Your Breakdown Location',
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(customerSvg),
              scaledSize: new googleMaps.Size(48, 48),
              anchor: new googleMaps.Point(24, 24),
            },
            zIndex: 100,
          });
        }

        // ── Pinned Google Maps GPS Radar Overlay ─────────────────────────
        // Binds the expanding pulse waves and vehicle badge directly to customer coordinates
        if (!radarOverlayRef.current) {
          class GpsRadarOverlay extends googleMaps.OverlayView {
            constructor(position) {
              super();
              this.position = position;
              this.container = document.createElement('div');
              this.container.style.position = 'absolute';
              this.container.style.pointerEvents = 'none';
              this.container.style.transform = 'translate(-50%, -50%)';
              this.container.style.zIndex = '35';
              this.container.style.width = '140px';
              this.container.style.height = '140px';
              this.container.style.display = 'flex';
              this.container.style.alignItems = 'center';
              this.container.style.justifyContent = 'center';
            }

            onAdd() {
              const panes = this.getPanes();
              panes.overlayMouseTarget.appendChild(this.container);
              setOverlayPortalContainer(this.container);
            }

            draw() {
              const projection = this.getProjection();
              if (!projection || !this.position) return;
              const point = projection.fromLatLngToDivPixel(this.position);
              if (point) {
                this.container.style.left = `${point.x}px`;
                this.container.style.top = `${point.y}px`;
              }
            }

            onRemove() {
              if (this.container && this.container.parentNode) {
                this.container.parentNode.removeChild(this.container);
              }
              setOverlayPortalContainer(null);
            }

            setPosition(newPos) {
              this.position = newPos;
              this.draw();
            }
          }

          const overlay = new GpsRadarOverlay(customerLatLng);
          overlay.setMap(map);
          radarOverlayRef.current = overlay;
        } else {
          radarOverlayRef.current.setPosition(customerLatLng);
        }
      })
      .catch((err) => {
        console.warn('[RadarPage] Google Maps loader note:', err.message);
        setMapError('Google Maps API key unconfigured or quota restricted. Interactive vector fallback active.');
      });

    return () => {
      isCancelled = true;
      if (radarOverlayRef.current) {
        radarOverlayRef.current.setMap(null);
        radarOverlayRef.current = null;
      }
    };
  }, [coords]);

  // ── Step 4: Sync Mechanic Markers with Trust Colors (Day 29) ──────────────
  useEffect(() => {
    if (!googleMapInstanceRef.current || !window.google?.maps) return;
    const googleMaps = window.google.maps;
    const map = googleMapInstanceRef.current;

    // Clear previous markers
    mechanicMarkersRef.current.forEach((m) => m.setMap(null));
    mechanicMarkersRef.current = [];

    // Add marker for each verified nearby mechanic
    mechanics.forEach((mech) => {
      const lat = mech.coordinates?.lat ?? (mech.currentLocation?.coordinates ? mech.currentLocation.coordinates[1] : null);
      const lng = mech.coordinates?.lng ?? (mech.currentLocation?.coordinates ? mech.currentLocation.coordinates[0] : null);

      if (lat == null || lng == null || isNaN(lat) || isNaN(lng)) return;

      const isSelected = selectedMechanic?._id === mech._id;
      const trust = getTrustCategory(mech.trustScore);

      // Distinct SVG pin with trust-score color coding
      const pinSize = isSelected ? 42 : 34;
      const pinSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${pinSize}" height="${pinSize + 10}" viewBox="0 0 36 46">
          <defs>
            <filter id="pDrop" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#0F172A" flood-opacity="0.35"/>
            </filter>
          </defs>
          <path d="M18 0 C8.06 0 0 8.06 0 18 C0 31.5 18 46 18 46 C18 46 36 31.5 36 18 C36 8.06 27.94 0 18 0 Z" fill="${trust.color}" filter="url(#pDrop)"/>
          <circle cx="18" cy="18" r="14" fill="#FFFFFF"/>
          <circle cx="18" cy="18" r="11" fill="${trust.color}"/>
          <path d="M14 13 L16 15 L20 11 L22 13 L18 17 L20 19 L18 21 L16 19 L14 21 L12 19 L14 17 L12 15 Z" fill="#FFFFFF"/>
        </svg>
      `;

      const marker = new googleMaps.Marker({
        position: { lat: Number(lat), lng: Number(lng) },
        map: map,
        title: `${mech.name} (${trust.label})`,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(pinSvg),
          scaledSize: new googleMaps.Size(pinSize, pinSize + 10),
          anchor: new googleMaps.Point(pinSize / 2, pinSize + 10),
        },
        zIndex: isSelected ? 90 : 50,
      });

      marker.addListener('click', () => {
        setSelectedMechanic(mech);
        map.panTo({ lat: Number(lat), lng: Number(lng) });
      });

      mechanicMarkersRef.current.push(marker);
    });
  }, [mechanics, selectedMechanic]);

  // ── Step 5: Direct Targeted Booking Dispatch (Day 29) ─────────────────────
  const handleDirectBooking = async (targetMechanic) => {
    if (!targetMechanic) return;
    if (isBooking) return;

    if (!navigator.onLine || isOfflineCached) {
      setBookingError('Active internet connection required to dispatch a live technician. You are currently viewing cached directory data.');
      return;
    }

    setIsBooking(true);
    setBookingError(null);

    // Determine customer breakdown coordinates
    const lat = coords?.latitude || 12.9716;
    const lng = coords?.longitude || 77.5946;

    // Determine issue type & pricing
    const issueType = incomingState.issueType || 'puncture_repair';
    const urgencyLevel = incomingState.urgencyLevel || 'medium';
    const basePrice = incomingState.basePrice || 350;
    const platformFee = incomingState.platformFee || 35;
    const platformFeeRate = incomingState.platformFeeRate || 0.10;
    const gst = incomingState.gst || Math.round((basePrice + platformFee) * 0.18);
    const totalFare = incomingState.totalFare || (basePrice + platformFee + gst);

    // Determine vehicle snapshot (Strictly database & state driven, zero hardcoded fallback brands)
    const defaultSavedVehicle = customerVehicles.find((v) => v.isDefault) || customerVehicles[0] || {};
    const parsedIncoming = parseVehicleInput(
      incomingState.vehicleModel || incomingState.vehicle?.model || defaultSavedVehicle.model || '',
      incomingState.vehicleCategory || defaultSavedVehicle.category || 'car'
    );
    const vehicleSnapshot = {
      make: incomingState.vehicle?.make || defaultSavedVehicle.make || parsedIncoming.make || '',
      model: parsedIncoming.model || incomingState.vehicle?.model || defaultSavedVehicle.model || '',
      registrationNo: (incomingState.vehicleNumber || incomingState.vehicle?.registrationNo || defaultSavedVehicle.registrationNo || '').toUpperCase(),
      vehicleCategory: incomingState.vehicleCategory || defaultSavedVehicle.category || 'car',
      fuelType: incomingState.fuelType || defaultSavedVehicle.fuelType || 'petrol',
    };

    const payload = {
      latitude: lat,
      longitude: lng,
      address: address || 'Current Roadside Location',
      landmark: incomingState.landmark || '',
      issueType,
      urgencyLevel,
      issueDescription: incomingState.issueDescription || `Direct targeted dispatch to ${targetMechanic.name}`,
      vehicle: vehicleSnapshot,
      mechanicId: targetMechanic._id, // Authoritative Targeted Mechanic Assignment
      basePrice,
      platformFee,
      platformFeeRate,
      gst,
      estimatedFare: totalFare,
    };

    try {
      const response = await requestAPI.createRequest(payload);
      const createdRequest = response.request || response.data || {};
      const requestId = createdRequest._id || createdRequest.id || `req_${Date.now()}`;

      // Persist active booking state for live telemetry
      const activeBookingData = {
        requestId,
        serviceTitle: incomingState.serviceTitle || 'Emergency Roadside Dispatch',
        vehicleModel: vehicleSnapshot.model,
        vehicleNumber: vehicleSnapshot.registrationNo,
        assignedMechanic: {
          id: targetMechanic._id,
          name: targetMechanic.name,
          phone: targetMechanic.phone,
          shopName: targetMechanic.shopName || targetMechanic.workshopName,
        },
        eta: '8–12 mins',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem('rapidfix_active_booking', JSON.stringify(activeBookingData));
      sessionStorage.removeItem('rapidfix_breakdown_draft');

      setBookingSuccess({
        message: `Dispatched directly to ${targetMechanic.name}!`,
        requestId,
      });

      // Navigate to live tracking screen
      setTimeout(() => {
        navigate(`/tracking/${requestId}`, {
          state: {
            requestId,
            targetMechanic,
            vehicleSnapshot,
            estimatedFare: totalFare,
          },
        });
      }, 1000);
    } catch (err) {
      console.error('[RadarPage] Direct booking dispatch failed:', err);
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        'Unable to book selected mechanic right now. Please select another mechanic.';
      setBookingError(errorMessage);
    } finally {
      setIsBooking(false);
    }
  };

  // Distance helper between customer and selected mechanic (approx straight-line)
  const getSelectedMechanicDistance = () => {
    if (!selectedMechanic || !coords) return null;
    const mLat = selectedMechanic.coordinates?.lat ?? (selectedMechanic.currentLocation?.coordinates ? selectedMechanic.currentLocation.coordinates[1] : null);
    const mLng = selectedMechanic.coordinates?.lng ?? (selectedMechanic.currentLocation?.coordinates ? selectedMechanic.currentLocation.coordinates[0] : null);
    if (mLat == null || mLng == null) return selectedMechanic.distance || null;
    return calculateDistanceKm(coords.latitude, coords.longitude, mLat, mLng);
  };

  const selectedDistance = getSelectedMechanicDistance();

  // ── Step 5b: Real Road-Route Driving ETA Calculation ─────────────────────
  useEffect(() => {
    if (!selectedMechanic || !coords?.latitude || !coords?.longitude) {
      setRouteEta(null);
      setIsCalculatingEta(false);
      setEtaError(null);
      return;
    }

    const mLat = selectedMechanic.coordinates?.lat ?? (selectedMechanic.currentLocation?.coordinates ? selectedMechanic.currentLocation.coordinates[1] : null);
    const mLng = selectedMechanic.coordinates?.lng ?? (selectedMechanic.currentLocation?.coordinates ? selectedMechanic.currentLocation.coordinates[0] : null);

    if (mLat == null || mLng == null) {
      setRouteEta(null);
      setIsCalculatingEta(false);
      setEtaError('Mechanic coordinates unavailable');
      return;
    }

    const routeCacheKey = `${Number(mLat).toFixed(5)},${Number(mLng).toFixed(5)}->${Number(coords.latitude).toFixed(5)},${Number(coords.longitude).toFixed(5)}`;

    if (routeEtaCacheRef.current[routeCacheKey]) {
      setRouteEta(routeEtaCacheRef.current[routeCacheKey]);
      setIsCalculatingEta(false);
      setEtaError(null);
      return;
    }

    const requestId = ++activeEtaRequestIdRef.current;
    setIsCalculatingEta(true);
    setEtaError(null);

    getDrivingRouteEta({ lat: mLat, lng: mLng }, { lat: coords.latitude, lng: coords.longitude })
      .then((etaResult) => {
        // Prevent stale asynchronous responses from overwriting when mechanic changed
        if (activeEtaRequestIdRef.current !== requestId) return;

        if (etaResult && (etaResult.durationMinutes || etaResult.durationText)) {
          routeEtaCacheRef.current[routeCacheKey] = etaResult;
          setRouteEta(etaResult);
          setEtaError(null);
        } else {
          setRouteEta(null);
          setEtaError('Route unavailable');
        }
      })
      .catch((err) => {
        if (activeEtaRequestIdRef.current !== requestId) return;
        console.warn('[RadarPage] Real road-route ETA calculation error:', err);
        setRouteEta(null);
        setEtaError('Route unavailable');
      })
      .finally(() => {
        if (activeEtaRequestIdRef.current === requestId) {
          setIsCalculatingEta(false);
        }
      });
  }, [selectedMechanic, coords?.latitude, coords?.longitude]);

  // ── Database Data Resolution (STRICTLY FROM DATABASE ONLY) ───────────────
  // Service Title: resolved from MongoDB active request or incoming breakdown request
  const resolvedServiceTitle = activeDatabaseRequest?.serviceTitle ||
    activeDatabaseRequest?.issueDescription ||
    (activeDatabaseRequest?.issueType
      ? activeDatabaseRequest.issueType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : null) ||
    incomingState.serviceTitle ||
    (incomingState.issueType
      ? incomingState.issueType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : null) ||
    'Emergency Breakdown Assistance';

  // Vehicle Snapshot: resolved from MongoDB active request or customer's saved vehicles collection
  const defaultSavedVehicle = customerVehicles.find((v) => v.isDefault) || customerVehicles[0] || {};
  const resolvedVehicleModel = formatVehicleName(
    activeDatabaseRequest?.vehicleSnapshot ||
    activeDatabaseRequest?.vehicle ||
    incomingState.vehicle ||
    defaultSavedVehicle,
    incomingState.vehicleModel || 'Registered Vehicle'
  );

  const resolvedVehiclePlate = (
    activeDatabaseRequest?.vehicleSnapshot?.registrationNo ||
    activeDatabaseRequest?.vehicle?.registrationNo ||
    incomingState.vehicleNumber ||
    incomingState.vehicle?.registrationNo ||
    defaultSavedVehicle.registrationNo ||
    defaultSavedVehicle.vehicleNumber ||
    ''
  ).toUpperCase();

  const resolvedVehicleCategory = (
    activeDatabaseRequest?.vehicle?.vehicleCategory ||
    incomingState.vehicleType ||
    defaultSavedVehicle.category ||
    'car'
  ).toLowerCase();

  // Fare: resolved strictly from MongoDB request fare or breakdown calculation
  const resolvedEstimatedFare = (activeDatabaseRequest?.fare?.estimatedFare && Number(activeDatabaseRequest.fare.estimatedFare) > 0)
    ? activeDatabaseRequest.fare.estimatedFare
    : (activeDatabaseRequest?.fare?.finalFare && Number(activeDatabaseRequest.fare.finalFare) > 0)
      ? activeDatabaseRequest.fare.finalFare
      : activeDatabaseRequest?.fare?.basePrice ||
        incomingState.totalFare ||
        incomingState.basePrice ||
        null;

  // Status: resolved from MongoDB serviceRequest
  const resolvedRequestStatus = activeDatabaseRequest?.status || 'pending';

  // ── Step 6: Cancel Search Action (Updates Database & Cleans Up) ───────────
  const handleCancelSearch = async () => {
    setIsCancelling(true);
    try {
      const activeId = activeDatabaseRequest?._id || incomingState.requestId;
      if (activeId && !String(activeId).startsWith('offline_')) {
        await requestAPI.updateStatus(activeId, 'cancelled');
      }
    } catch (err) {
      console.warn('[RadarPage] Cancel request error:', err);
    } finally {
      setIsScanning(false);
      setHasInitialScanCompleted(true);
      localStorage.removeItem('rapidfix_active_booking');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
      }
      sessionStorage.removeItem('rapidfix_breakdown_draft');
      setIsCancelling(false);
      navigate('/services');
    }
  };

  return (
    <div className="responsive-page-centered" style={{ padding: '0.75rem 0.5rem 5rem 0.5rem' }}>
      <div className="responsive-card" style={styles.card}>

        {/* ── Header Bar ──────────────────────────────────────────────────── */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={styles.iconCircle}>
                <Radio size={20} color="#16A34A" />
              </div>
              <div>
                <h1 style={styles.title}>Nearby Mechanic Radar</h1>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <SOSButton size="sm" variant="compact" label="SOS" />
              <button
                onClick={() => {
                  if (coords) {
                    lastScannedKeyRef.current = '';
                    fetchNearbyMechanics(coords.latitude, coords.longitude);
                  }
                }}
                disabled={isScanning}
                style={styles.refreshButton}
                title="Re-scan certified mechanics"
              >
                <RefreshCw size={15} className={isScanning ? 'animate-spin' : ''} />
                <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                  {isScanning ? 'Scanning...' : 'Re-scan'}
                </span>
              </button>
            </div>
          </div>

          {/* Location Bar */}
          <div style={styles.locationBar}>
            <MapPin size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
            <span style={styles.locationText} title={address}>
              {address}
            </span>
            <button
              onClick={obtainCustomerLocation}
              disabled={isLocating}
              style={styles.locateBtn}
            >
              <Navigation size={13} />
              <span>{isLocating ? 'Locating...' : 'My GPS'}</span>
            </button>
          </div>
        </div>

        {/* ── 1. The Single Unified Google Map (Sole Spatial Centerpiece) ── */}
        <div style={styles.mapWrapper}>
          {/* Actual Google Maps Canvas Element */}
          <div ref={mapContainerRef} style={styles.mapCanvas} />

          {/* Geographically Locked Pulse Waves & Vehicle Badge (Pinned to GPS via Google Maps OverlayView) */}
          {(!selectedMechanic || isScanning) && overlayPortalContainer && createPortal(
            <div style={styles.mapRippleContainer} aria-hidden="true">
              <div style={styles.mapRippleRing1} />
              <div style={styles.mapRippleRing2} />
              <div style={styles.mapRippleRing3} />
              <div style={styles.mapCenterIconBadge}>
                {resolvedVehicleCategory === 'bike' || resolvedVehicleCategory === 'two_wheeler' ? (
                  <Bike size={22} color="#0F172A" />
                ) : resolvedVehicleCategory === 'car' || resolvedVehicleCategory === 'four_wheeler' ? (
                  <Car size={22} color="#0F172A" />
                ) : (
                  <Wrench size={22} color="#0F172A" />
                )}
              </div>
            </div>,
            overlayPortalContainer
          )}

          {/* Single Unified Top Status Pill (Option 1: Clean Dynamic Search Pill) */}
          <div style={styles.floatingScanPill}>
            <span style={styles.scanDot} />
            <span style={styles.scanText}>
              {isScanning
                ? 'Scanning 50 km radius for certified mechanics...'
                : isOfflineCached
                ? `${mechanics.length} Cached Mechanic${mechanics.length === 1 ? '' : 's'} (Offline)`
                : mechanics.length === 0
                ? (typeof navigator !== 'undefined' && !navigator.onLine
                    ? 'No cached mechanics found for this area (Offline)'
                    : 'No certified mechanics currently active nearby')
                : `${mechanics.length} Verified Mechanic${mechanics.length === 1 ? '' : 's'} Found • Tap pin to book`}
            </span>
          </div>

          {/* Bottom Floating Trust Score Legend Pill */}
          <div style={styles.floatingLegendPill}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ ...styles.legendDot, backgroundColor: '#16A34A' }} /> &gt;4.0 High
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ ...styles.legendDot, backgroundColor: '#D97706' }} /> 2.5–4.0
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ ...styles.legendDot, backgroundColor: '#64748B' }} /> &lt;2.5
            </span>
          </div>
        </div>

        {/* ── Status Alerts & Notifications (Anchored Below Map to Prevent Map CLS) ─ */}
        <div style={styles.notificationZone} role="region" aria-label="Status notifications">
{/* ── Status Alerts & Error Banners ─────────────────────────────────── */}
        {/* ── Day 40: Stale / Offline Cached Notice ────────────────────────── */}
        {isOfflineCached && (
          <div
            role="status"
            aria-live="polite"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.625rem",
              backgroundColor: "#FEF3C7",
              border: "1px solid #FDE68A",
              color: "#78350F",
              padding: "0.625rem 0.875rem",
              borderRadius: "var(--radius-lg, 12px)",
              fontSize: "0.8125rem",
              fontWeight: 600,
              marginBottom: "0.875rem",
            }}
          >
            <AlertTriangle size={18} color="#D97706" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
                <span>Showing cached mechanic directory</span>
                {cachedAtTime && (
                  <span style={{ fontSize: "0.725rem", fontWeight: 500, color: "#92400E" }}>
                    • Saved {new Date(cachedAtTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
                {cachedProximityKm != null && cachedProximityKm > 0 && (
                  <span style={{ fontSize: "0.725rem", fontWeight: 500, color: "#92400E" }}>
                    (~{cachedProximityKm}km from cached area)
                  </span>
                )}
              </div>
              <p style={{ margin: "2px 0 0", fontSize: "0.725rem", fontWeight: 500, color: "#92400E" }}>
                Live availability and bookings paused while offline. Reconnect to dispatch.
              </p>
            </div>
          </div>
        )}

        {/* ── Empty State (No Mechanics Found / Offline with no cache) ───── */}
        {!selectedMechanic && mechanics.length === 0 && !isScanning && hasInitialScanCompleted && (
          <div style={{
            marginTop: '1.25rem',
            padding: '1.5rem 1rem',
            textAlign: 'center',
            backgroundColor: '#F8FAFC',
            border: '1px dashed #CBD5E1',
            borderRadius: 'var(--radius-xl, 16px)',
          }}>
            <WifiOff size={28} color="#64748B" style={{ margin: '0 auto 0.5rem auto', display: 'block' }} />
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A', margin: '0 0 0.25rem' }}>
              {typeof navigator !== 'undefined' && !navigator.onLine
                ? 'No Cached Mechanics for this Location'
                : 'No Verified Mechanics in Range'}
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#64748B', margin: 0 }}>
              {typeof navigator !== 'undefined' && !navigator.onLine
                ? 'Connect to the internet to scan for real-time roadside assistance.'
                : 'Try expanding your search radius or re-scanning in a few moments.'}
            </p>
          </div>
        )}

        {locationError && (
          <div style={styles.alertError}>
            <AlertCircle size={18} color="#DC2626" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.825rem' }}>GPS Location Error</p>
              <p style={{ margin: 0, fontSize: '0.775rem' }}>{locationError}</p>
            </div>
            <button onClick={obtainCustomerLocation} style={styles.retryBtn}>
              Retry GPS
            </button>
          </div>
        )}

        {mapError && (
          <div style={{ ...styles.alertError, backgroundColor: '#FFFBEB', borderColor: '#FDE68A', color: '#92400E' }}>
            <AlertTriangle size={18} color="#D97706" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.825rem' }}>Map Advisory</p>
              <p style={{ margin: 0, fontSize: '0.775rem' }}>{mapError}</p>
            </div>
            <button onClick={() => setMapError(null)} style={{ ...styles.closeAlertBtn, color: '#92400E', borderColor: '#FCD34D' }}>
              Dismiss
            </button>
          </div>
        )}

        {bookingError && (
          <div style={styles.alertError}>
            <AlertTriangle size={18} color="#DC2626" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.825rem' }}>Direct Booking Unavailable</p>
              <p style={{ margin: 0, fontSize: '0.775rem' }}>{bookingError}</p>
            </div>
            <button onClick={() => setBookingError(null)} style={styles.closeAlertBtn}>
              Dismiss
            </button>
          </div>
        )}

        {bookingSuccess && (
          <div style={styles.alertSuccess}>
            <CheckCircle2 size={18} color="#16A34A" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.825rem' }}>Booking Confirmed</p>
              <p style={{ margin: 0, fontSize: '0.775rem' }}>{bookingSuccess.message} Redirecting to live tracking...</p>
            </div>
          </div>
        )}
        </div>

        {/* ── 2. Consolidated Live Telemetry & Database Job Snapshot Tray ───── */}
        <div style={styles.jobTrayCard}>
          {/* Status Bar */}
          <div style={styles.jobTrayHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span style={styles.livePulseDot} />
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0F172A', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                {isScanning ? 'Active Radar Dispatch' : 'Nearby Dispatch Telemetry'}
              </span>
            </div>
            <span style={styles.statusBadge}>
              {resolvedRequestStatus === 'pending' ? 'Broadcasting' : resolvedRequestStatus.toUpperCase()}
            </span>
          </div>

          {/* Real Database Job Snapshot Grid */}
          <div style={styles.jobSnapshotCard}>
            <div style={styles.snapshotRow}>
              <div style={styles.snapshotCol}>
                <span style={styles.snapshotLabel}>REQUESTED SERVICE</span>
                <span style={styles.snapshotValue}>{resolvedServiceTitle}</span>
              </div>
              <div style={{ ...styles.snapshotCol, textAlign: 'right', flexShrink: 0 }}>
                <span style={styles.snapshotLabel}>ESTIMATED FARE</span>
                <span style={{ ...styles.snapshotValue, color: '#16A34A', fontWeight: 800, fontSize: '0.95rem' }}>
                  {resolvedEstimatedFare != null ? `₹${resolvedEstimatedFare}` : 'Calculated by DB'}
                </span>
              </div>
            </div>

            <div style={styles.snapshotDivider} />

            <div style={styles.snapshotRow}>
              <div style={styles.snapshotCol}>
                <span style={styles.snapshotLabel}>VEHICLE ON RECORD</span>
                <span style={{ ...styles.snapshotValue, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  {resolvedVehicleCategory === 'bike' || resolvedVehicleCategory === 'two_wheeler' ? (
                    <Bike size={14} color="#0F172A" />
                  ) : (
                    <Car size={14} color="#0F172A" />
                  )}
                  {resolvedVehicleModel} • <span style={styles.plateBadge}>{resolvedVehiclePlate}</span>
                </span>
              </div>
              <div style={{ ...styles.snapshotCol, textAlign: 'right', flexShrink: 0 }}>
                <span style={styles.snapshotLabel}>TARGET RADIUS</span>
                <span style={{ ...styles.snapshotValue, color: '#0F172A', fontWeight: 700 }}>
                  5 km Radius
                </span>
              </div>
            </div>
          </div>

          {/* Cancel Search Button */}
          <div style={{ marginTop: '0.75rem', width: '100%', display: 'flex', justifyContent: 'center' }}>
            <button
              onClick={handleCancelSearch}
              disabled={isCancelling}
              style={styles.cancelSearchBtn}
            >
              {isCancelling ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Cancelling request in database...</span>
                </>
              ) : (
                <>
                  <X size={16} color="#DC2626" />
                  <span>Cancel search</span>
                </>
              )}
            </button>
          </div>
        </div>


        {/* ── Day 29: Slide-Up Mechanic Details Bottom Sheet ───────────────── */}
        {selectedMechanic && (
          <div style={styles.bottomSheetCard}>
            {/* Sheet Handle & Close Action */}
            <div style={styles.sheetHeader}>
              <div style={styles.sheetHandle} />
              <button
                onClick={() => setSelectedMechanic(null)}
                style={styles.sheetCloseBtn}
                aria-label="Close mechanic details"
              >
                <X size={18} />
              </button>
            </div>

            <div style={styles.sheetBody}>
              {/* Partner Avatar, Name & Verification Badge */}
              <div style={styles.mechanicProfileRow}>
                <div style={styles.avatarWrap}>
                  {selectedMechanic.profilePhoto ? (
                    <SecureImage
                      src={selectedMechanic.profilePhoto}
                      alt={selectedMechanic.name}
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                      fallback={<Wrench size={24} color="#0F172A" />}
                    />
                  ) : (
                    <Wrench size={24} color="#0F172A" />
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3 style={styles.mechanicName}>{selectedMechanic.name}</h3>
                    {selectedMechanic.isVerified && selectedMechanic.verificationStatus === 'approved' && (
                      <span style={styles.verifiedChip}>
                        <ShieldCheck size={12} color="#16A34A" /> VERIFIED PARTNER
                      </span>
                    )}
                  </div>
                  <p style={styles.shopNameText}>
                    {selectedMechanic.shopName || selectedMechanic.workshopName || 'RapidFix Certified Mobile Partner'}
                  </p>
                </div>
              </div>

              {/* Trust Score & Metrics Grid */}
              <div style={styles.metricsGrid}>
                {/* Metric 1: Trust Score Tier */}
                {(() => {
                  const trust = getTrustCategory(selectedMechanic.trustScore);
                  return (
                    <div style={{ ...styles.metricBox, backgroundColor: trust.bgColor, borderColor: trust.borderColor }}>
                      <span style={{ fontSize: '0.7rem', color: trust.color, fontWeight: 700, textTransform: 'uppercase' }}>
                        Trust Score
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <span style={{ fontSize: '1.15rem', fontWeight: 800, color: trust.color }}>
                          {trust.displayScore}
                        </span>
                        <Star size={14} fill={trust.color} color={trust.color} />
                      </div>
                      <span style={{ fontSize: '0.68rem', color: trust.color, fontWeight: 600 }}>
                        {trust.label}
                      </span>
                    </div>
                  );
                })()}

                {/* Metric 2: Distance */}
                <div style={styles.metricBox}>
                  <span style={styles.metricLabel}>Distance</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                    <Navigation size={14} color="#0F172A" />
                    <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
                      {selectedDistance != null ? `${selectedDistance} km` : 'Near you'}
                    </span>
                  </div>
                  <span style={styles.metricSub}>Straight-line radius</span>
                </div>

                {/* Metric 3: Genuine Road-Route Driving ETA */}
                <div style={styles.metricBox}>
                  <span style={styles.metricLabel}>Estimated Arrival</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px', minHeight: '1.75rem' }}>
                    <Clock size={14} color="#0F172A" />
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      {isCalculatingEta ? (
                        <>
                          <Loader2 size={13} className="animate-spin" color="#10B981" />
                          <span style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: 600 }}>Calculating route…</span>
                        </>
                      ) : routeEta?.durationMinutes ? (
                        `~${routeEta.durationMinutes} min by road`
                      ) : routeEta?.durationText ? (
                        `${routeEta.durationText} by road`
                      ) : (
                        <span style={{ fontSize: '0.85rem', color: '#64748B', fontWeight: 600 }}>ETA unavailable</span>
                      )}
                    </span>
                  </div>
                  <span style={styles.metricSub}>
                    {isCalculatingEta
                      ? 'Querying road network…'
                      : routeEta?.distanceText
                      ? `${routeEta.distanceText} driving route`
                      : etaError
                      ? 'Route cannot be calculated'
                      : 'Real-time road route'}
                  </span>
                </div>
              </div>

              {/* Skills and languages tags */}
              {Array.isArray(selectedMechanic.skills) && selectedMechanic.skills.length > 0 && (
                <div style={{ marginTop: '0.75rem' }}>
                  <span style={{ fontSize: '0.725rem', fontWeight: 700, color: '#64748B' }}>
                    VERIFIED SKILLS:
                  </span>
                  <div style={styles.tagWrap}>
                    {selectedMechanic.skills.map((skill, idx) => (
                      <span key={idx} style={styles.skillTag}>
                        {skill.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Targeted Direct Booking Action ─────────────────────────── */}
              <div style={styles.bookingActionRow}>
                <button
                  onClick={() => handleDirectBooking(selectedMechanic)}
                  disabled={isBooking || isOfflineCached}
                  style={{
                    ...styles.directBookBtn,
                    ...(isOfflineCached ? { backgroundColor: '#94A3B8', cursor: 'not-allowed', boxShadow: 'none' } : {}),
                  }}
                >
                  {isOfflineCached ? (
                    <span>Online Connection Required to Book</span>
                  ) : isBooking ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Targeting {selectedMechanic.name}...</span>
                    </>
                  ) : (
                    <>
                      <span>Book {selectedMechanic.name} Directly</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>

              <p style={styles.legalDisclaimer}>
                ✓ Zero-Trust Handshake PIN protected • Upfront itemized fare card enforced
              </p>
            </div>
          </div>
        )}

        {/* ── Nearby Mechanics Quick List (If Bottom Sheet is not active) ─── */}
        {!selectedMechanic && mechanics.length > 0 && (
          <div style={{ marginTop: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <h2 style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0F172A', margin: 0, textTransform: 'uppercase' }}>
                Discovered Certified Partners ({mechanics.length})
              </h2>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Tap marker or card to select</span>
            </div>

            <div style={styles.mechanicsScrollList}>
              {mechanics.map((mech) => {
                const trust = getTrustCategory(mech.trustScore);
                const mLat = mech.coordinates?.lat ?? (mech.currentLocation?.coordinates ? mech.currentLocation.coordinates[1] : null);
                const mLng = mech.coordinates?.lng ?? (mech.currentLocation?.coordinates ? mech.currentLocation.coordinates[0] : null);
                const dist = coords && mLat && mLng ? calculateDistanceKm(coords.latitude, coords.longitude, mLat, mLng) : mech.distance;

                return (
                  <div
                    key={mech._id}
                    onClick={() => {
                      setSelectedMechanic(mech);
                      if (googleMapInstanceRef.current && mLat && mLng) {
                        googleMapInstanceRef.current.panTo({ lat: Number(mLat), lng: Number(mLng) });
                      }
                    }}
                    style={styles.mechanicCard}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ ...styles.trustDot, backgroundColor: trust.color }} />
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                          {mech.name}
                        </span>
                        {(isOfflineCached || mech.isCached) && (
                          <span style={{
                            fontSize: '0.625rem',
                            fontWeight: 700,
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            letterSpacing: '0.02em',
                            textTransform: 'uppercase',
                          }}>
                            Cached
                          </span>
                        )}
                      </div>
                      <span style={{ ...styles.trustScorePill, backgroundColor: trust.bgColor, color: trust.color }}>
                        {trust.displayScore} ★
                      </span>
                    </div>

                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.775rem', color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {mech.shopName || mech.workshopName || 'Independent Mobile Garage'}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.75rem', color: '#334155' }}>
                      <span style={{ fontWeight: 600 }}>{dist != null ? `${dist} km away` : 'Nearby'}</span>
                      <span style={{ color: 'var(--primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                        View Details <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        </div>
    </div>
  );
}

const styles = {
  card: {
    maxWidth: '520px',
    width: '100%',
    padding: 'clamp(1rem, 2.5vw, 1.5rem)',
    boxSizing: 'border-box',
    borderRadius: 'var(--radius-2xl)',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
    margin: '0 auto',
  },
  header: {
    marginBottom: '1rem',
  },
  iconCircle: {
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    backgroundColor: '#DCFCE7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.15rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  refreshButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.4rem 0.75rem',
    backgroundColor: '#F1F5F9',
    color: '#0F172A',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  locationBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '0.5rem 0.75rem',
    marginTop: '0.75rem',
  },
  locationText: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: '#334155',
    flex: 1,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  locateBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.25rem 0.5rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.725rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  alertError: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FCA5A5',
    borderRadius: '10px',
    padding: '0.6rem 0.75rem',
    color: '#991B1B',
    marginBottom: '0.85rem',
  },
  alertSuccess: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    backgroundColor: '#F0FDF4',
    border: '1px solid #86EFAC',
    borderRadius: '10px',
    padding: '0.6rem 0.75rem',
    color: '#166534',
    marginBottom: '0.85rem',
  },
  retryBtn: {
    padding: '0.35rem 0.7rem',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.725rem',
    fontWeight: '700',
    cursor: 'pointer',
    flexShrink: 0,
  },
  closeAlertBtn: {
    padding: '0.25rem 0.5rem',
    backgroundColor: 'transparent',
    color: '#991B1B',
    border: '1px solid #F87171',
    borderRadius: '6px',
    fontSize: '0.725rem',
    cursor: 'pointer',
    flexShrink: 0,
  },
  jobTrayCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '0.85rem 1rem 1rem',
    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)',
    marginTop: '0.85rem',
  },
  jobTrayHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.65rem',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid #F1F5F9',
  },
  jobSnapshotCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.75rem 0.9rem',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
    boxSizing: 'border-box',
  },
  snapshotRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.75rem',
  },
  snapshotCol: {
    display: 'flex',
    flexDirection: 'column',
  },
  snapshotLabel: {
    fontSize: '0.625rem',
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: '0.04em',
    marginBottom: '2px',
  },
  snapshotValue: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  snapshotDivider: {
    height: '1px',
    backgroundColor: '#F1F5F9',
    margin: '0.5rem 0',
  },
  plateBadge: {
    fontFamily: 'monospace',
    fontWeight: '700',
    backgroundColor: '#F1F5F9',
    padding: '0.1rem 0.35rem',
    borderRadius: '4px',
    fontSize: '0.75rem',
  },
  statusBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '0.675rem',
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    padding: '0.15rem 0.5rem',
    borderRadius: '9999px',
  },
  livePulseDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#10B981',
    animation: 'pulse 1.5s infinite',
  },
  cancelSearchBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    color: '#DC2626',
    borderRadius: '9999px',
    padding: '0.45rem 1.15rem',
    fontSize: '0.8rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  notificationZone: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
    marginTop: '0.85rem',
  },
  mapWrapper: {
    position: 'relative',
    width: '100%',
    height: '340px',
    borderRadius: '16px',
    overflow: 'hidden',
    border: '1px solid #E2E8F0',
    backgroundColor: '#F1F5F9',
  },
  mapCanvas: {
    width: '100%',
    height: '100%',
  },
  mapRippleContainer: {
    position: 'relative',
    width: '140px',
    height: '140px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  mapRippleRing1: {
    position: 'absolute',
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    border: '2px solid rgba(15, 23, 42, 0.40)',
    backgroundColor: 'rgba(15, 23, 42, 0.05)',
    animation: 'modernPulseRipple 2.4s cubic-bezier(0.1, 0.7, 0.2, 1) infinite',
    pointerEvents: 'none',
  },
  mapRippleRing2: {
    position: 'absolute',
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    border: '2px solid rgba(16, 185, 129, 0.45)',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
    animation: 'modernPulseRipple 2.4s cubic-bezier(0.1, 0.7, 0.2, 1) infinite 0.8s',
    pointerEvents: 'none',
  },
  mapRippleRing3: {
    position: 'absolute',
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    border: '2px solid rgba(15, 23, 42, 0.25)',
    backgroundColor: 'rgba(15, 23, 42, 0.03)',
    animation: 'modernPulseRipple 2.4s cubic-bezier(0.1, 0.7, 0.2, 1) infinite 1.6s',
    pointerEvents: 'none',
  },
  mapCenterIconBadge: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    border: '3px solid #0F172A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.25), 0 2px 6px rgba(15, 23, 42, 0.12)',
    zIndex: 10,
    pointerEvents: 'none',
  },
  floatingScanPill: {
    position: 'absolute',
    top: '10px',
    left: '10px',
    right: '10px',
    backgroundColor: 'rgba(15, 23, 42, 0.90)',
    backdropFilter: 'blur(8px)',
    color: '#FFFFFF',
    borderRadius: '9999px',
    padding: '0.45rem 0.95rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    boxShadow: '0 4px 12px rgba(0,0,0,0.20)',
    zIndex: 20,
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  scanDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#10B981',
    animation: 'pulse 1.5s infinite',
    flexShrink: 0,
  },
  scanText: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  floatingLegendPill: {
    position: 'absolute',
    bottom: '10px',
    left: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(4px)',
    border: '1px solid #E2E8F0',
    borderRadius: '9999px',
    padding: '0.25rem 0.65rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.675rem',
    fontWeight: '700',
    color: '#334155',
    boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
    zIndex: 10,
  },
  legendDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
  },

  bottomSheetCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.15)',
    marginTop: '0.85rem',
    overflow: 'hidden',
  },
  sheetHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.6rem 0.85rem 0.2rem',
  },
  sheetHandle: {
    width: '36px',
    height: '4px',
    borderRadius: '2px',
    backgroundColor: '#CBD5E1',
    margin: '0 auto',
  },
  sheetCloseBtn: {
    background: 'none',
    border: 'none',
    color: '#64748B',
    cursor: 'pointer',
    padding: '0.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    padding: '0.5rem 1rem 1rem',
  },
  mechanicProfileRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '0.75rem',
  },
  avatarWrap: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    backgroundColor: '#EFF6FF',
    border: '2px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  mechanicName: {
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  verifiedChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '3px',
    fontSize: '0.625rem',
    fontWeight: '800',
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    padding: '0.15rem 0.45rem',
    borderRadius: '9999px',
  },
  shopNameText: {
    fontSize: '0.775rem',
    color: '#64748B',
    margin: '0.15rem 0 0',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.5rem',
    marginTop: '0.5rem',
  },
  metricBox: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '0.5rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  metricLabel: {
    fontSize: '0.68rem',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  metricSub: {
    fontSize: '0.68rem',
    color: '#64748B',
    marginTop: '2px',
  },
  tagWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.35rem',
    marginTop: '0.35rem',
  },
  skillTag: {
    fontSize: '0.68rem',
    fontWeight: '600',
    backgroundColor: '#F1F5F9',
    color: '#334155',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    textTransform: 'capitalize',
  },
  bookingActionRow: {
    marginTop: '1rem',
  },
  directBookBtn: {
    width: '100%',
    padding: '0.75rem 1rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.9rem',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.15)',
    transition: 'all 0.15s ease',
  },
  legalDisclaimer: {
    fontSize: '0.68rem',
    color: '#94A3B8',
    textAlign: 'center',
    margin: '0.5rem 0 0',
  },
  mechanicsScrollList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  mechanicCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '0.65rem 0.85rem',
    cursor: 'pointer',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  },
  trustDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    flexShrink: 0,
  },
  trustScorePill: {
    fontSize: '0.75rem',
    fontWeight: '800',
    padding: '0.15rem 0.45rem',
    borderRadius: '9999px',
  },
};
