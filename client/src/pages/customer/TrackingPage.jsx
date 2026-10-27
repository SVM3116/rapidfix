/**
 * ============================================================================
 * FILE: client/src/pages/customer/TrackingPage.jsx
 * ============================================================================
 *
 * RAPIDFIX DAY 32: CUSTOMER LIVE TRACKING & ZERO-TRUST HANDSHAKE PIN SCREEN
 *
 * STITCH SCREEN 5 SPECIFICATIONS & CORE FEATURES:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Real Google Maps Canvas  → Hardware-accelerated interactive map    │
 * │ 2. Live Moving Marker       → Dynamic vehicle marker via Socket.IO     │
 * │ 3. Real Driving Polyline    → Google Directions road route polyline    │
 * │ 4. Real-Time ETA Badge      → Distance & road duration (>100m refresh) │
 * │ 5. 5-Stage Milestone Bar    → Accepted → En route → Arrived → In prog  │
 * │                               → Completed                              │
 * │ 6. In-App Handshake PIN     → 4-digit code shown ONLY to customer;     │
 * │                               verified physically upon arrival         │
 * │ 7. Verified Mechanic Card   → Name, rating, vehicle, Call & Message    │
 * │ 8. Quick Chat Action Chips  → 1-tap roadside cues with native SMS     │
 * │ 9. Emergency SOS Hotkey     → 1-tap distress modal for highway safety  │
 * └────────────────────────────────────────────────────────────────────────┘
 * ============================================================================
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldAlert,
  Phone,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Wrench,
  Car,
  MessageSquare,
  Loader2,
  Check,
  User,
  Copy,
  X,
} from 'lucide-react';

import { requestAPI } from '../../services/api';
import {
  loadGoogleMaps,
  calculateDistanceKm,
  normalizeCoordinates,
} from '../../services/locationService';
import {
  joinRequestRoom,
  leaveRequestRoom,
  subscribeToLocationUpdates,
  subscribeToStatusUpdates,
} from '../../services/socket';
import EmergencySosModal from '../../components/common/EmergencySosModal';

// 5-Stage Milestone Progress Configuration (Day 32 Requirement - Image 5 Reference)
const MILESTONE_STAGES = [
  { key: 'accepted', label: 'Accepted', dbStatus: 'accepted' },
  { key: 'en_route', label: 'En route', dbStatus: 'en_route' },
  { key: 'arrived', label: 'Arrived', dbStatus: 'arrived' },
  { key: 'in_progress', label: 'In progress', dbStatus: 'in_progress' },
  { key: 'completed', label: 'Completed', dbStatus: 'completed' },
];

/**
 * Maps database status to 0-based milestone index.
 * Returns -1 for 'pending' (pre-assignment) or exceptional states.
 */
const getMilestoneIndex = (status) => {
  switch (status) {
    case 'accepted':
      return 0; // Stage 1: Accepted
    case 'en_route':
      return 1; // Stage 2: En route
    case 'arrived':
      return 2; // Stage 3: Arrived
    case 'in_progress':
      return 3; // Stage 4: In progress
    case 'completed':
      return 4; // Stage 5: Completed
    default:
      return -1;
  }
};

/**
 * Creates a crisp SVG breakdown pin for the customer's vehicle location.
 */
const createCustomerPinIcon = (maps) => ({
  url:
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="44" height="52" viewBox="0 0 44 52" fill="none">
        <path d="M22 0C9.85 0 0 9.85 0 22c0 16.5 22 30 22 30s22-13.5 22-30c0-12.15-9.85-22-22-22z" fill="#0F172A"/>
        <circle cx="22" cy="20" r="14" fill="#DC2626"/>
        <circle cx="22" cy="20" r="12" fill="#FFFFFF"/>
        <path d="M16 18h12l1.5 3h-15l1.5-3zM15 21h14v3h-14v-3zM17 25a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM27 25a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" fill="#DC2626"/>
      </svg>
    `),
  scaledSize: new maps.Size(38, 46),
  anchor: new maps.Point(19, 46),
});

/**
 * Creates an animated, mechanic-themed SVG marker for the moving partner.
 * Replaces the plain triangle with animated crossed mechanic tools (wrench + screwdriver),
 * live telemetry pulse rings, and vehicle heading indicator.
 */
const createMechanicMarkerIcon = (maps, heading = 0, vehicleType = 'bike') => {
  return {
    url:
      'data:image/svg+xml;charset=UTF-8,' +
      encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60" fill="none">
          <defs>
            <filter id="mechGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.35"/>
            </filter>
          </defs>

          <!-- 1. Animated Radar Pulse Wave (Telemetry Ripple 1) -->
          <circle cx="30" cy="30" r="17" fill="none" stroke="#F59E0B" stroke-width="2.5" opacity="0.8">
            <animate attributeName="r" values="17;28;17" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0;0.8" dur="2s" repeatCount="indefinite" />
            <animate attributeName="stroke-width" values="2.5;0.6;2.5" dur="2s" repeatCount="indefinite" />
          </circle>

          <!-- 2. Animated Radar Pulse Wave (Telemetry Ripple 2 - Staggered) -->
          <circle cx="30" cy="30" r="16" fill="#F59E0B" opacity="0.25">
            <animate attributeName="r" values="15;25;15" dur="2s" begin="0.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.25;0;0.25" dur="2s" begin="0.5s" repeatCount="indefinite" />
          </circle>

          <!-- 3. Directional Heading Pip (Rotates with Vehicle Direction) -->
          <g transform="rotate(${heading}, 30, 30)">
            <path d="M30 3 L34 11 L26 11 Z" fill="#0F172A" stroke="#FFFFFF" stroke-width="1.2" stroke-linejoin="round"/>
          </g>

          <!-- 4. Solid Marker Base Disc with Drop Shadow -->
          <circle cx="30" cy="30" r="17" fill="#0F172A" stroke="#FFFFFF" stroke-width="2.2" filter="url(#mechGlow)"/>
          <circle cx="30" cy="30" r="14" fill="#F59E0B"/>

          <!-- 5. Animated Mechanic Tool (Wrench + Service Tool) -->
          <g transform="translate(30, 30)">
            <g>
              <animateTransform attributeName="transform" type="rotate" values="-14;14;-14" dur="1.6s" repeatCount="indefinite" />
              <!-- Screwdriver shaft & handle behind wrench -->
              <line x1="-8" y1="-8" x2="8" y2="8" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round" />
              <circle cx="-7.5" cy="-7.5" r="2.2" fill="#0F172A" />

              <!-- Mechanic Open-End Combination Wrench -->
              <g transform="translate(-10.5, -10.5) scale(0.9)">
                <path
                  d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  stroke-width="1.2"
                  stroke-linejoin="round"
                />
                <circle cx="5.8" cy="18.2" r="1.3" fill="#0F172A" />
              </g>
            </g>
          </g>
        </svg>
      `),
    scaledSize: new maps.Size(56, 56),
    anchor: new maps.Point(28, 28),
  };
};

export default function TrackingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const routerLocation = useLocation();

  // ── Component State ────────────────────────────────────────────────────────
  // Pre-seed activeRequest immediately from router state or localStorage to avoid blank map or loading flash
  const [activeRequest, setActiveRequest] = useState(() => {
    try {
      const cached = localStorage.getItem('rapidfix_active_booking');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && (parsed._id || parsed.requestId)) return parsed;
      }
    } catch {}
    if (routerLocation.state?.requestId) {
      const mechObj = routerLocation.state.mechanic || routerLocation.state.targetMechanic || null;
      return {
        _id: routerLocation.state.requestId,
        status: routerLocation.state.status || 'accepted',
        assignedMechanic: mechObj,
        mechanicId: mechObj,
        targetMechanic: mechObj,
      };
    }
    return null;
  });

  const [isLoadingRequest, setIsLoadingRequest] = useState(() => !activeRequest);
  const [loadError, setLoadError] = useState(null);

  const [liveMechanicCoords, setLiveMechanicCoords] = useState(null);
  const [isLiveStreamConnected, setIsLiveStreamConnected] = useState(false);
  const [lastLiveLocationTime, setLastLiveLocationTime] = useState(null);

  const [mapsLoaded, setMapsLoaded] = useState(() => Boolean(window.google?.maps));
  const [mapError, setMapError] = useState(null);

  const [mapElement, setMapElement] = useState(null);
  const [mapInstance, setMapInstance] = useState(null);

  const [routeEta, setRouteEta] = useState(null);
  const [isCalculatingEta, setIsCalculatingEta] = useState(false);
  const [etaError, setEtaError] = useState(null);

  const [isSosOpen, setIsSosOpen] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // ── Google Maps & Telemetry DOM Refs ───────────────────────────────────────
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const mechanicMarkerRef = useRef(null);
  const directionsRendererRef = useRef(null);
  const fallbackPolylineRef = useRef(null);
  const lastRouteOriginRef = useRef(null); // Used to enforce > 100m recalculation threshold
  const hasFittedBoundsRef = useRef(false);
  const isCalculatingRouteRef = useRef(false);

  // ── Helper: Extract Customer Coordinates ───────────────────────────────────
  const getCustomerCoords = useCallback((req) => {
    if (!req) return null;

    if (req.userLocation) {
      const norm = normalizeCoordinates(req.userLocation);
      if (norm) return norm;
    }
    if (req.location) {
      const norm = normalizeCoordinates(req.location);
      if (norm) return norm;
    }
    if (req.userCoordinates) {
      const norm = normalizeCoordinates(req.userCoordinates);
      if (norm) return norm;
    }
    if (req.latitude !== undefined && req.longitude !== undefined) {
      const norm = normalizeCoordinates({ lat: req.latitude, lng: req.longitude });
      if (norm) return norm;
    }
    return null;
  }, []);

  // ── Helper: Extract Mechanic Coordinates ───────────────────────────────────
  const getMechanicCoords = useCallback((req, liveCoords) => {
    if (liveCoords) {
      const norm = normalizeCoordinates(liveCoords);
      if (norm) return norm;
    }
    if (!req) return null;

    if (req.mechanicCoordinates) {
      const norm = normalizeCoordinates(req.mechanicCoordinates);
      if (norm) return norm;
    }
    if (req.mechanicId?.currentLocation) {
      const norm = normalizeCoordinates(req.mechanicId.currentLocation);
      if (norm) return norm;
    }
    if (req.assignedMechanic?.currentLocation) {
      const norm = normalizeCoordinates(req.assignedMechanic.currentLocation);
      if (norm) return norm;
    }
    if (req.assignedMechanic?.location) {
      const norm = normalizeCoordinates(req.assignedMechanic.location);
      if (norm) return norm;
    }
    if (req.mechanic?.currentLocation) {
      const norm = normalizeCoordinates(req.mechanic.currentLocation);
      if (norm) return norm;
    }
    if (req.targetMechanic?.currentLocation) {
      const norm = normalizeCoordinates(req.targetMechanic.currentLocation);
      if (norm) return norm;
    }
    if (req.targetMechanic?.location) {
      const norm = normalizeCoordinates(req.targetMechanic.location);
      if (norm) return norm;
    }
    if (req.mechanicLocationAtAccept) {
      const norm = normalizeCoordinates(req.mechanicLocationAtAccept);
      if (norm) return norm;
    }
    return null;
  }, []);

  // ── Step 1: Authoritative Request Fetching ───────────────────────────────────
  useEffect(() => {
    let isMounted = true;
    if (!activeRequest) {
      setIsLoadingRequest(true);
    }
    setLoadError(null);

    const loadRequest = async () => {
      try {
        let reqData = null;

        if (id && id !== 'test-req-1') {
          const res = await requestAPI.getRequestById(id);
          reqData = res.request || res.data?.request || res.data || res;
        } else {
          const activeRes = await requestAPI.getActiveRequest();
          reqData = activeRes.request || activeRes.data?.request || activeRes.data || null;
        }

        if (!isMounted) return;

        if (reqData && (reqData._id || reqData.id)) {
          // If status is completed or cancelled, it is no longer an active in-flight booking
          if (['completed', 'cancelled'].includes(reqData.status)) {
            localStorage.removeItem('rapidfix_active_booking');
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
            }
          }
          setActiveRequest(reqData);
          setLoadError(null);
        } else {
          // No active request in database - purge stale localStorage cache permanently
          localStorage.removeItem('rapidfix_active_booking');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
          }
          setActiveRequest(null);
          setLoadError('No active service request found in the system.');
        }
      } catch (err) {
        if (!isMounted) return;
        console.warn('[TrackingPage] Fetch request warning:', err.message);
        if (err.response?.status === 404) {
          localStorage.removeItem('rapidfix_active_booking');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('rapidfix-active-booking-cleared'));
          }
          setActiveRequest(null);
          setLoadError('This service request no longer exists or was removed from the database.');
        } else {
          setLoadError(err.response?.data?.message || err.message || 'Could not load request.');
        }
      } finally {
        if (isMounted) setIsLoadingRequest(false);
      }
    };

    loadRequest();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // ── Step 2: Socket.IO Room Subscription & Live Telemetry ───────────────────
  useEffect(() => {
    const requestId = activeRequest?._id || (id && id !== 'test-req-1' ? id : null);
    if (!requestId) return;

    let isSubscribed = true;

    // Join authorized room
    joinRequestRoom(requestId).then((res) => {
      if (isSubscribed && res?.success) {
        setIsLiveStreamConnected(true);
      }
    });

    // 1. Mechanic GPS telemetry listener
    const unsubscribeLocation = subscribeToLocationUpdates((data) => {
      if (!isSubscribed) return;
      if (data.requestId && String(data.requestId) !== String(requestId)) return;

      const lat = parseFloat(data.latitude);
      const lng = parseFloat(data.longitude);
      if (isNaN(lat) || isNaN(lng)) return;

      setLastLiveLocationTime(Date.now());
      setIsLiveStreamConnected(true);

      const newLiveCoords = {
        lat,
        lng,
        heading: typeof data.heading === 'number' ? data.heading : 0,
      };

      setLiveMechanicCoords(newLiveCoords);

      if (mechanicMarkerRef.current && window.google?.maps) {
        const maps = window.google.maps;
        const newPos = new maps.LatLng(lat, lng);
        mechanicMarkerRef.current.setPosition(newPos);
        const vType = activeRequest?.mechanicId?.ownVehicleType || activeRequest?.assignedMechanic?.ownVehicleType || 'bike';
        mechanicMarkerRef.current.setIcon(
          createMechanicMarkerIcon(maps, newLiveCoords.heading, vType)
        );
      }
    });

    // 2. Authoritative request status transition listener
    const unsubscribeStatus = subscribeToStatusUpdates((data) => {
      if (!isSubscribed) return;
      if (data.requestId && String(data.requestId) !== String(requestId)) return;

      setActiveRequest((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: data.newStatus || prev.status,
          ...(data.mechanic ? { mechanicId: { ...(prev.mechanicId || {}), ...data.mechanic } } : {}),
        };
      });

      if (['accepted', 'en_route', 'arrived', 'in_progress', 'completed'].includes(data.newStatus)) {
        requestAPI
          .getRequestById(requestId)
          .then((res) => {
            if (isSubscribed) {
              const fresh = res.request || res.data?.request || res.data;
              if (fresh) setActiveRequest(fresh);
            }
          })
          .catch((e) => console.warn('[TrackingPage] Status refetch error:', e.message));
      }
    });

    return () => {
      isSubscribed = false;
      unsubscribeLocation();
      unsubscribeStatus();
      leaveRequestRoom(requestId);
    };
  }, [activeRequest?._id, id]);

  // ── Step 3: Initialize Google Maps Canvas ───────────────────────────────────
  useEffect(() => {
    let isMounted = true;

    if (window.google?.maps) {
      setMapsLoaded(true);
      return;
    }

    loadGoogleMaps()
      .then(() => {
        if (!isMounted) return;
        setMapsLoaded(true);
        setMapError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn('[TrackingPage] Google Maps load error:', err.message);
        setMapError('Google Maps preview unavailable. Live tracking telemetry remains active.');
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const custCoords = getCustomerCoords(activeRequest);
  const mechCoords = getMechanicCoords(activeRequest, liveMechanicCoords);
  const custCoordsRef = useRef(custCoords);
  custCoordsRef.current = custCoords;
  const mechCoordsRef = useRef(mechCoords);
  mechCoordsRef.current = mechCoords;

  // Mount Google Map when maps API is ready AND container DOM element is attached
  useEffect(() => {
    if (!mapsLoaded || !mapElement) return;
    if (mapInstanceRef.current) return;
    const maps = window.google?.maps;
    if (!maps) return;

    const initialCenter = custCoords || mechCoords || { lat: 15.83815, lng: 74.50185 };

    const map = new maps.Map(mapElement, {
      center: new maps.LatLng(initialCenter.lat, initialCenter.lng),
      zoom: 14,
      disableDefaultUI: true,
      zoomControl: true,
      gestureHandling: 'greedy',
      styles: [
        { featureType: 'poi', stylers: [{ visibility: 'simplified' }] },
        { featureType: 'transit', stylers: [{ visibility: 'simplified' }] },
      ],
    });

    const directionsRenderer = new maps.DirectionsRenderer({
      map,
      suppressMarkers: true,
      preserveViewport: true,
      polylineOptions: {
        strokeColor: '#2563EB',
        strokeWeight: 5,
        strokeOpacity: 0.9,
      },
    });

    const fallbackPolyline = new maps.Polyline({
      map,
      path: [],
      strokeColor: '#2563EB',
      strokeWeight: 5,
      strokeOpacity: 0.85,
    });

    mapInstanceRef.current = map;
    directionsRendererRef.current = directionsRenderer;
    fallbackPolylineRef.current = fallbackPolyline;
    setMapInstance(map);

    // Trigger map resize after a short tick to guarantee tiles render smoothly without grey gaps
    const resizeTimer = setTimeout(() => {
      if (window.google?.maps?.event && map) {
        window.google.maps.event.trigger(map, 'resize');
        if (custCoordsRef.current) {
          map.setCenter(new maps.LatLng(custCoordsRef.current.lat, custCoordsRef.current.lng));
        }
      }
    }, 120);

    return () => {
      clearTimeout(resizeTimer);
      if (customerMarkerRef.current) {
        customerMarkerRef.current.setMap(null);
        customerMarkerRef.current = null;
      }
      if (mechanicMarkerRef.current) {
        mechanicMarkerRef.current.setMap(null);
        mechanicMarkerRef.current = null;
      }
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setMap(null);
        directionsRendererRef.current = null;
      }
      if (fallbackPolylineRef.current) {
        fallbackPolylineRef.current.setMap(null);
        fallbackPolylineRef.current = null;
      }
      mapInstanceRef.current = null;
      setMapInstance(null);
      hasFittedBoundsRef.current = false;
    };
  }, [mapsLoaded, mapElement]);

  // Synchronize Markers and Road Polyline on Map
  useEffect(() => {
    if (!mapsLoaded || !mapInstance) return;
    const maps = window.google.maps;
    const map = mapInstance;

    // 1. Customer Breakdown Pin
    if (custCoords) {
      const pos = new maps.LatLng(custCoords.lat, custCoords.lng);
      if (!customerMarkerRef.current) {
        customerMarkerRef.current = new maps.Marker({
          position: pos,
          map,
          title: 'Breakdown Spot',
          icon: createCustomerPinIcon(maps),
          zIndex: 10,
        });
      } else {
        customerMarkerRef.current.setMap(map);
        customerMarkerRef.current.setPosition(pos);
      }
    }

    // 2. Mechanic Moving Vehicle Marker
    if (mechCoords) {
      const pos = new maps.LatLng(mechCoords.lat, mechCoords.lng);
      const heading = liveMechanicCoords?.heading || 0;
      const vType = activeRequest?.mechanicId?.ownVehicleType || activeRequest?.assignedMechanic?.ownVehicleType || 'bike';
      if (!mechanicMarkerRef.current) {
        mechanicMarkerRef.current = new maps.Marker({
          position: pos,
          map,
          title: activeRequest?.mechanicId?.name || activeRequest?.assignedMechanic?.name || 'Assigned Mechanic',
          icon: createMechanicMarkerIcon(maps, heading, vType),
          zIndex: 20,
        });
      } else {
        mechanicMarkerRef.current.setMap(map);
        mechanicMarkerRef.current.setPosition(pos);
        mechanicMarkerRef.current.setIcon(createMechanicMarkerIcon(maps, heading, vType));
      }
    }

    // 3. Fallback Polyline & Bounds Auto-Fitting
    if (custCoords && mechCoords) {
      const path = [
        new maps.LatLng(mechCoords.lat, mechCoords.lng),
        new maps.LatLng(custCoords.lat, custCoords.lng),
      ];

      if (fallbackPolylineRef.current && !directionsRendererRef.current?.getDirections()) {
        fallbackPolylineRef.current.setPath(path);
        fallbackPolylineRef.current.setMap(map);
      }

      if (!hasFittedBoundsRef.current) {
        const bounds = new maps.LatLngBounds();
        bounds.extend(new maps.LatLng(custCoords.lat, custCoords.lng));
        bounds.extend(new maps.LatLng(mechCoords.lat, mechCoords.lng));
        map.fitBounds(bounds, { top: 50, bottom: 50, left: 40, right: 40 });
        hasFittedBoundsRef.current = true;
      }
    }
  }, [
    mapsLoaded,
    mapInstance,
    custCoords,
    mechCoords,
    liveMechanicCoords?.heading,
    activeRequest?.mechanicId,
    activeRequest?.assignedMechanic,
  ]);

  // ── Step 4: Driving Route & Real-Time ETA Calculation (>100m Threshold) ─────
  const calculateRouteAndEta = useCallback(
    async (maps, origin, destination) => {
      if (!maps || !origin || !destination) return;
      if (isCalculatingRouteRef.current) return;

      isCalculatingRouteRef.current = true;
      setIsCalculatingEta(true);

      try {
        const directionsService = new maps.DirectionsService();
        const result = await new Promise((resolve, reject) => {
          directionsService.route(
            {
              origin: new maps.LatLng(origin.lat, origin.lng),
              destination: new maps.LatLng(destination.lat, destination.lng),
              travelMode: maps.TravelMode.DRIVING,
            },
            (res, status) => {
              if (status === maps.DirectionsStatus.OK && res) {
                resolve(res);
              } else {
                reject(new Error(`Directions status: ${status}`));
              }
            }
          );
        });

        if (directionsRendererRef.current) {
          directionsRendererRef.current.setDirections(result);
        }
        if (fallbackPolylineRef.current) {
          fallbackPolylineRef.current.setMap(null);
        }

        const leg = result.routes[0]?.legs?.[0];
        if (leg) {
          const durationMinutes = Math.max(1, Math.round((leg.duration?.value || 60) / 60));
          const distanceKm = Math.round(((leg.distance?.value || 100) / 1000) * 10) / 10;

          setRouteEta({
            durationMinutes,
            durationText: leg.duration?.text || `${durationMinutes} mins`,
            distanceKm,
            distanceText: leg.distance?.text || `${distanceKm} km`,
            summary: result.routes[0]?.summary || 'Fastest road route',
            isFallback: false,
          });
          setEtaError(null);
        }
      } catch (err) {
        console.warn('[TrackingPage] Driving route calculation note:', err.message);

        // Fallback straight-line polyline so customer still sees the route connecting mechanic to vehicle
        if (fallbackPolylineRef.current && mapInstanceRef.current && origin && destination) {
          fallbackPolylineRef.current.setPath([
            new maps.LatLng(origin.lat, origin.lng),
            new maps.LatLng(destination.lat, destination.lng),
          ]);
          fallbackPolylineRef.current.setMap(mapInstanceRef.current);
        }

        const distKm = calculateDistanceKm(origin.lat, origin.lng, destination.lat, destination.lng);
        if (distKm != null) {
          const approxMin = Math.max(1, Math.round((distKm / 30) * 60));
          setRouteEta({
            durationMinutes: approxMin,
            durationText: `~${approxMin} mins`,
            distanceKm: distKm,
            distanceText: `${distKm} km`,
            summary: 'Straight-line estimate',
            isFallback: true,
          });
          setEtaError(null);
        } else {
          setEtaError('Route calculation unavailable');
        }
      } finally {
        isCalculatingRouteRef.current = false;
        setIsCalculatingEta(false);
      }
    },
    []
  );

  // Recalculate route whenever mechanic moves > 100m (0.1 km)
  useEffect(() => {
    if (!mapsLoaded || !mapInstance || !custCoords || !mechCoords) return;

    if (activeRequest?.status === 'completed' || activeRequest?.status === 'cancelled') {
      return;
    }

    const lastOrigin = lastRouteOriginRef.current;
    const distanceMoved = lastOrigin
      ? calculateDistanceKm(lastOrigin.lat, lastOrigin.lng, mechCoords.lat, mechCoords.lng)
      : 999;

    if (!lastOrigin || distanceMoved >= 0.1) {
      lastRouteOriginRef.current = mechCoords;
      calculateRouteAndEta(window.google.maps, mechCoords, custCoords);
    }
  }, [
    mapsLoaded,
    mapInstance,
    custCoords,
    mechCoords,
    activeRequest?.status,
    calculateRouteAndEta,
  ]);

  // ── Quick Message Action ───────────────────────────────────────────────────
  const handleQuickMessage = (messageText) => {
    const phone = activeRequest?.mechanicId?.phone;
    if (phone) {
      window.location.href = `sms:${phone}?body=${encodeURIComponent(messageText)}`;
      setToastMessage('Opening messaging app…');
    } else {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(messageText);
        setToastMessage(`Copied: "${messageText}"`);
      } else {
        setToastMessage(messageText);
      }
    }
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ── Call Mechanic Action (Direct Dial + Copy Modal) ──────────────────────
  const handleCallMechanic = () => {
    if (!mechanicPhone) return;
    const cleanPhone = mechanicPhone.replace(/[^\d+]/g, '');
    try {
      window.location.href = `tel:${cleanPhone}`;
    } catch (e) {
      console.warn('tel: protocol trigger error:', e);
    }
    setShowCallModal(true);
  };

  // ── Dynamic Handshake PIN Data (100% from Database) ────────────────────────
  const rawOtp = activeRequest?.arrivalOtp;
  const pinDigits = rawOtp
    ? String(rawOtp).padStart(4, '0').slice(0, 4).split('')
    : ['•', '•', '•', '•'];

  const currentStageIndex = getMilestoneIndex(activeRequest?.status);

  // Mechanic Profile Details (100% Strict from Database, Zero Hardcoding)
  const mechanicDoc = activeRequest?.mechanicId && typeof activeRequest.mechanicId === 'object'
    ? activeRequest.mechanicId
    : activeRequest?.assignedMechanic && typeof activeRequest.assignedMechanic === 'object'
    ? activeRequest.assignedMechanic
    : activeRequest?.targetMechanic && typeof activeRequest.targetMechanic === 'object'
    ? activeRequest.targetMechanic
    : activeRequest?.mechanic && typeof activeRequest.mechanic === 'object'
    ? activeRequest.mechanic
    : {};
  const mechanicName = mechanicDoc.name || 'Assigned Partner';
  const workshopName = mechanicDoc.shopName || mechanicDoc.workshopName || '';
  const mechanicPhone = mechanicDoc.phone || '';
  const mechanicPhoto = mechanicDoc.profilePhoto || '';
  const isVerified = Boolean(mechanicDoc.isVerified);

  let trustScore = null;
  if (typeof mechanicDoc.trustScore === 'object' && mechanicDoc.trustScore?.overall) {
    trustScore = Number(mechanicDoc.trustScore.overall).toFixed(1);
  } else if (typeof mechanicDoc.trustScore === 'number' && !isNaN(mechanicDoc.trustScore)) {
    trustScore = Number(mechanicDoc.trustScore).toFixed(1);
  }

  const totalJobsDone = typeof mechanicDoc.totalJobsDone === 'number' ? mechanicDoc.totalJobsDone : null;
  const vehicleType = mechanicDoc.ownVehicleType ? String(mechanicDoc.ownVehicleType).toUpperCase() : '';
  const vehiclePlate = mechanicDoc.ownVehicleNumber ? String(mechanicDoc.ownVehicleNumber).toUpperCase() : '';

  // Breakdown Details
  const breakdownAddress = activeRequest?.userLocation?.address || activeRequest?.address || '';
  const landmark = activeRequest?.userLocation?.landmark || activeRequest?.landmark || '';
  const vehicleModel = activeRequest?.vehicleSnapshot
    ? `${activeRequest.vehicleSnapshot.make || ''} ${activeRequest.vehicleSnapshot.model || ''} (${activeRequest.vehicleSnapshot.registrationNo || activeRequest.vehicleSnapshot.plateNumber || ''})`.trim()
    : activeRequest?.vehicle?.model || '';

  // ── Render Truthful ETA Status Text ────────────────────────────────────────
  const renderEtaText = () => {
    if (activeRequest?.status === 'pending') return 'Assigning Partner…';
    if (activeRequest?.status === 'arrived') return 'Partner Arrived at Spot';
    if (activeRequest?.status === 'in_progress') return 'Repair In Progress';
    if (activeRequest?.status === 'completed') return 'Service Completed';
    if (activeRequest?.status === 'cancelled') return 'Job Cancelled';
    if (isCalculatingEta) return 'Calculating route…';
    if (routeEta?.durationText && routeEta?.distanceText) {
      return `Mechanic arriving in ${routeEta.durationText} • ${routeEta.distanceText}`;
    }
    if (!mechCoords) return 'Awaiting partner GPS';
    if (etaError) return etaError;
    return 'Connecting route…';
  };

  // ── Loading Screen ─────────────────────────────────────────────────────────
  if (isLoadingRequest && !activeRequest) {
    return (
      <div style={styles.loadingWrapper}>
        <div style={styles.loadingSpinnerCircle}>
          <Loader2 size={32} color="var(--slate-800)" className="animate-spin" />
        </div>
        <h3 style={styles.loadingTitle}>Loading Live Assistance…</h3>
        <p style={styles.loadingSubtitle}>
          Fetching authoritative service request and real-time tracking details.
        </p>
      </div>
    );
  }

  // ── Not Found / Error Screen ───────────────────────────────────────────────
  if (loadError && !activeRequest) {
    return (
      <div style={styles.pageWrapper}>
        <div style={styles.errorCard}>
          <div style={styles.errorIconCircle}>
            <AlertTriangle size={24} color="#DC2626" />
          </div>
          <h3 style={styles.errorTitle}>Tracking Session Unavailable</h3>
          <p style={styles.errorSubtitle}>{loadError}</p>
          <button
            onClick={() => navigate('/services')}
            style={styles.errorBackBtn}
          >
            Back to Services
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.pageWrapper}>
      <div style={styles.container}>
        {/* ── Top Navigation & Emergency Action Bar ─────────────────────────────── */}
        <div style={styles.topBar}>
          <button
            onClick={() => navigate('/services')}
            style={styles.backBtn}
            title="Go to Services"
          >
            <ArrowLeft size={16} color="var(--slate-700)" />
          </button>

          <div style={styles.topRightActions}>
            {isLiveStreamConnected && (
              <span style={styles.telemetryBadge}>
                <span style={styles.pulseDot} />
                Live Telemetry
              </span>
            )}

            <button
              onClick={() => setIsSosOpen(true)}
              style={styles.sosBtn}
              title="Roadside SOS Helplines"
            >
              <ShieldAlert size={14} color="#FFFFFF" />
              <span>SOS</span>
            </button>
          </div>
        </div>

        {/* ── Google Maps Canvas with Floating ETA Pill ─────────────────────────── */}
        <div style={styles.mapCard}>
          <div
            ref={(node) => {
              mapRef.current = node;
              if (node && node !== mapElement) {
                setMapElement(node);
              }
            }}
            style={{ width: '100%', height: '100%' }}
          />

          {/* Floating ETA Pill (Image 5 Reference: Dark Sleek Center Pill) */}
          <div style={styles.floatingEtaPill}>
            <span style={styles.amberPulse} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {renderEtaText()}
            </span>
          </div>

          {/* Live GPS Age Badge */}
          {lastLiveLocationTime && (
            <div style={styles.gpsAgeBadge}>
              GPS {Math.max(0, Math.round((Date.now() - lastLiveLocationTime) / 1000))}s ago
            </div>
          )}

          {/* Fallback Notice if Map Script Blocked */}
          {mapError && (
            <div style={styles.mapErrorOverlay}>
              <AlertTriangle size={32} color="#F59E0B" style={{ marginBottom: '8px' }} />
              <p style={{ fontSize: '0.75rem', fontWeight: 600, maxWidth: '280px', marginBottom: '8px' }}>{mapError}</p>
              <div style={styles.mapCoordinatesBox}>
                <p>Breakdown: {custCoords ? `${custCoords.lat.toFixed(4)}, ${custCoords.lng.toFixed(4)}` : 'Locating…'}</p>
                <p>Mechanic: {mechCoords ? `${mechCoords.lat.toFixed(4)}, ${mechCoords.lng.toFixed(4)}` : 'Waiting for GPS…'}</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Status Header (Clean, No Hardcoded Badge) ───────────────────────── */}
        <div style={styles.card}>
          <div style={styles.statusRow}>
            <span style={styles.statusBadge}>
              {activeRequest?.status === 'accepted' ? 'Assigned' : activeRequest?.status?.replace('_', ' ') || 'Assigned'}
            </span>
          </div>

          {/* Large Prominent Headline */}
          <h1 style={styles.headline}>
            {activeRequest?.status === 'arrived'
              ? 'Your mechanic is here'
              : activeRequest?.status === 'in_progress'
              ? 'Repair in progress'
              : activeRequest?.status === 'completed'
              ? 'Your repair is completed'
              : 'Your mechanic is on the way'}
          </h1>

          {/* ── 5-Stage Milestone Progress Stepper (Image 5 Reference) ────────── */}
          <div style={styles.stepperContainer}>
            {/* Background Connecting Bar */}
            <div style={styles.stepperBackTrack} />
            {/* Active Progress Bar */}
            <div
              style={{
                ...styles.stepperActiveTrack,
                width:
                  currentStageIndex >= 0
                    ? `calc(${((currentStageIndex) / (MILESTONE_STAGES.length - 1)) * 100}% - 30px)`
                    : '0%',
              }}
            />

            {MILESTONE_STAGES.map((stage, idx) => {
              const isCompleted = currentStageIndex > idx || activeRequest?.status === 'completed';
              const isActive = currentStageIndex === idx && activeRequest?.status !== 'completed';

              return (
                <div key={stage.key} style={styles.stepItem}>
                  <div
                    style={
                      isCompleted
                        ? styles.stepCircleCompleted
                        : isActive
                        ? styles.stepCircleActive
                        : styles.stepCircleUpcoming
                    }
                  >
                    {isCompleted ? <Check size={14} strokeWidth={3} /> : idx + 1}
                  </div>
                  <span
                    style={
                      isActive
                        ? styles.stepLabelActive
                        : isCompleted
                        ? styles.stepLabelCompleted
                        : styles.stepLabelUpcoming
                    }
                  >
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Mechanic Profile Card (100% Strict Database Data) ─────── */}
        <div style={styles.card}>
          <div style={styles.profileRow}>
            <div style={styles.avatarBox}>
              {mechanicPhoto ? (
                <img src={mechanicPhoto} alt={mechanicName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <User size={24} color="var(--slate-500)" />
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <h3 style={styles.mechanicName}>{mechanicName}</h3>
                {isVerified && (
                  <CheckCircle2 size={16} color="#16A34A" style={{ flexShrink: 0 }} />
                )}
              </div>
              <p style={styles.ratingLine}>
                {trustScore && (
                  <span style={{ color: 'var(--slate-900)', fontWeight: 700, marginRight: '6px' }}>
                    ★ {trustScore}
                  </span>
                )}
                {totalJobsDone !== null && (
                  <span style={{ color: 'var(--slate-600)', marginRight: '6px' }}>
                    ({totalJobsDone > 0 ? `${totalJobsDone} ${totalJobsDone === 1 ? 'job' : 'jobs'}` : 'New Partner'})
                  </span>
                )}
                {isVerified && (
                  <span style={{ color: '#16A34A', fontWeight: 600 }}>
                    • Verified
                  </span>
                )}
              </p>
              {(workshopName || vehicleType || vehiclePlate) && (
                <p style={styles.vehiclePlateLine}>
                  {[workshopName, vehicleType, vehiclePlate].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
          </div>

          {/* 2 Full-Width Side-by-Side Action Buttons */}
          <div style={styles.buttonGrid}>
            <button
              onClick={handleCallMechanic}
              disabled={!mechanicPhone}
              style={mechanicPhone ? styles.callBtn : styles.callBtnDisabled}
              title={mechanicPhone ? `Call ${mechanicPhone}` : 'No phone number available'}
            >
              <Phone size={15} />
              <span>Call mechanic</span>
            </button>

            <button
              onClick={() => {
                if (mechanicPhone) {
                  window.location.href = `sms:${mechanicPhone}?body=${encodeURIComponent("Hi, I'm waiting for you at the breakdown location.")}`;
                } else {
                  handleQuickMessage("Hi, I'm waiting for you at the breakdown location.");
                }
              }}
              style={styles.messageBtn}
            >
              <MessageSquare size={15} color="var(--slate-600)" />
              <span>Message</span>
            </button>
          </div>
        </div>

        {/* ── Arrival Handshake PIN Card (Image 5 Reference: Warm Amber Box) ────── */}
        <div style={styles.pinCard}>
          <div style={styles.pinHeader}>
            <div style={styles.pinIconCircle}>
              <MapPin size={15} color="#D97706" />
            </div>
            <div>
              <h4 style={styles.pinTitle}>
                {activeRequest?.arrivalOtpVerified
                  ? 'PIN Verified ✓'
                  : activeRequest?.status === 'arrived'
                  ? 'Mechanic has arrived!'
                  : 'Your arrival PIN'}
              </h4>
              <p style={styles.pinSubtitle}>
                {activeRequest?.arrivalOtpVerified
                  ? 'Identity handshake completed. Repair is underway.'
                  : 'Share this PIN only when the mechanic is physically present.'}
              </p>
            </div>
          </div>

          {/* 4 Large Rounded White Digit Tiles */}
          <div style={styles.pinTilesRow}>
            {pinDigits.map((digit, idx) => (
              <div key={idx} style={styles.pinTile}>
                {digit}
              </div>
            ))}
          </div>

          {/* Security Warning Line */}
          <div style={styles.pinDisclaimer}>
            <ShieldAlert size={14} color="#D97706" style={{ flexShrink: 0 }} />
            <span>Never share this PIN over a phone call or message.</span>
          </div>
        </div>

        {/* ── One-Tap Quick Chat Chips (Roadside Cues) ──────────────────────────── */}
        <div style={styles.quickChatCard}>
          <div style={styles.quickChatHeader}>
            <span style={styles.quickChatTitle}>
              <MessageSquare size={14} color="var(--slate-500)" /> Quick Messages to Partner
            </span>
            <span style={styles.quickChatSubtitle}>Tap to Send</span>
          </div>

          <div style={styles.chipsWrapper}>
            {[
              "I'm parked near the toll booth",
              'Hazard lights are blinking ON',
              'Tyre punctured on left rear',
              'Standing beside vehicle with triangle',
            ].map((chipText, idx) => (
              <button
                key={idx}
                onClick={() => handleQuickMessage(chipText)}
                style={styles.chatChip}
              >
                <span>"{chipText}"</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Breakdown Request Details Card ───────────────────────────────────── */}
        <div style={styles.breakdownCard}>
          <h3 style={styles.breakdownTitle}>
            Breakdown Spot & Vehicle
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.75rem' }}>
            <div style={styles.breakdownItem}>
              <MapPin size={15} color="#DC2626" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <p style={{ fontWeight: 700, color: 'var(--slate-900)', margin: 0 }}>
                  {breakdownAddress || 'Pinned breakdown spot'}
                </p>
                {landmark && <p style={{ color: 'var(--slate-500)', fontSize: '0.6875rem', margin: '2px 0 0 0' }}>Landmark: {landmark}</p>}
              </div>
            </div>
            {vehicleModel && (
              <div style={{ ...styles.breakdownItem, paddingTop: '6px', borderTop: '1px solid var(--border)' }}>
                <Car size={15} color="var(--slate-400)" style={{ flexShrink: 0 }} />
                <span style={{ color: 'var(--slate-700)' }}>{vehicleModel}</span>
              </div>
            )}
            {activeRequest?.issueType && (
              <div style={{ ...styles.breakdownItem, paddingTop: '2px' }}>
                <Wrench size={15} color="var(--slate-400)" style={{ flexShrink: 0 }} />
                <span style={{ color: 'var(--slate-700)' }}>
                  Service: <strong style={{ color: 'var(--slate-900)', textTransform: 'capitalize' }}>{activeRequest.issueType.replace('_', ' ')}</strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ── Toast Feedback Notification ───────────────────────────────────────── */}
        {toastMessage && (
          <div style={styles.toast}>
            <Check size={14} color="#4ADE80" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* ── Direct Call Partner Modal ─────────────────────────────────────── */}
        {showCallModal && (
          <div style={styles.modalOverlay} onClick={() => setShowCallModal(false)}>
            <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <h3 style={styles.modalTitle}>Contact Mechanic</h3>
                <button
                  onClick={() => setShowCallModal(false)}
                  style={styles.modalCloseBtn}
                  aria-label="Close"
                >
                  <X size={18} color="var(--slate-600)" />
                </button>
              </div>

              <div style={styles.modalBody}>
                <div style={styles.modalAvatarCircle}>
                  {mechanicPhoto ? (
                    <img src={mechanicPhoto} alt={mechanicName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <User size={30} color="var(--slate-600)" />
                  )}
                </div>
                <h4 style={styles.modalPartnerName}>{mechanicName}</h4>
                <p style={styles.modalPartnerSub}>
                  {workshopName || 'RapidFix Certified Partner'}
                </p>

                <div style={styles.phoneDisplayBox}>
                  <Phone size={18} color="#16A34A" />
                  <span style={styles.phoneNumberText}>{mechanicPhone || 'Number unavailable'}</span>
                </div>

                <div style={styles.modalActions}>
                  <a
                    href={`tel:${(mechanicPhone || '').replace(/[^\d+]/g, '')}`}
                    style={styles.modalDialBtn}
                    onClick={() => setShowCallModal(false)}
                  >
                    <Phone size={16} />
                    <span>Dial Direct</span>
                  </a>

                  <button
                    onClick={() => {
                      if (navigator.clipboard && mechanicPhone) {
                        navigator.clipboard.writeText(mechanicPhone);
                        setToastMessage('Phone number copied to clipboard!');
                        setTimeout(() => setToastMessage(null), 3000);
                      }
                    }}
                    style={styles.modalCopyBtn}
                  >
                    <Copy size={16} />
                    <span>Copy Number</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Emergency SOS Hotline Modal ───────────────────────────────────────── */}
        <EmergencySosModal isOpen={isSosOpen} onClose={() => setIsSosOpen(false)} />
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: {
    minHeight: 'calc(100vh - 65px)',
    backgroundColor: 'var(--canvas)',
    padding: 'clamp(0.75rem, 2vw, 1.5rem) 0.75rem 3rem',
    display: 'flex',
    justifyContent: 'center',
    boxSizing: 'border-box',
    fontFamily: 'var(--font-body)',
  },
  container: {
    width: '100%',
    maxWidth: '520px',
    boxSizing: 'border-box',
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.75rem',
  },
  backBtn: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: 'var(--shadow-xs)',
    transition: 'transform 0.15s ease',
  },
  topRightActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  telemetryBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '0.6875rem',
    fontWeight: '700',
    color: '#15803D',
    backgroundColor: '#DCFCE7',
    padding: '4px 10px',
    borderRadius: '9999px',
    border: '1px solid #BBF7D0',
  },
  pulseDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#16A34A',
    boxShadow: '0 0 0 2px rgba(22, 163, 74, 0.3)',
  },
  sosBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '5px 12px',
    borderRadius: '9999px',
    backgroundColor: 'var(--sos)',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.75rem',
    border: 'none',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(220, 38, 38, 0.25)',
  },
  mapCard: {
    position: 'relative',
    width: '100%',
    height: '270px',
    borderRadius: 'var(--radius-xl)',
    overflow: 'hidden',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
    marginBottom: '0.75rem',
    backgroundColor: '#F1F5F9',
  },
  floatingEtaPill: {
    position: 'absolute',
    bottom: '12px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    color: '#FFFFFF',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    padding: '8px 16px',
    borderRadius: '9999px',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.25)',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '0.75rem',
    fontWeight: '700',
    whiteSpace: 'nowrap',
    zIndex: 10,
    maxWidth: '90%',
  },
  amberPulse: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#F59E0B',
    boxShadow: '0 0 0 2px rgba(245, 158, 11, 0.4)',
    flexShrink: 0,
  },
  gpsAgeBadge: {
    position: 'absolute',
    top: '10px',
    right: '10px',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    color: '#FFFFFF',
    fontSize: '0.625rem',
    fontFamily: 'monospace',
    padding: '2px 8px',
    borderRadius: '6px',
    zIndex: 10,
  },
  mapErrorOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    color: '#FFFFFF',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  mapCoordinatesBox: {
    fontSize: '0.6875rem',
    color: '#CBD5E1',
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: '1.25rem',
    marginBottom: '0.75rem',
    boxShadow: 'var(--shadow-soft)',
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.5rem',
  },
  statusBadge: {
    padding: '3px 10px',
    borderRadius: '6px',
    fontSize: '0.6875rem',
    fontWeight: '700',
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    textTransform: 'capitalize',
  },
  rfCodeBadge: {
    fontSize: '0.6875rem',
    fontWeight: '800',
    color: '#475569',
    fontFamily: 'monospace',
    backgroundColor: '#F1F5F9',
    padding: '3px 8px',
    borderRadius: '6px',
    border: '1px solid var(--border)',
  },
  headline: {
    fontSize: '1.3rem',
    fontWeight: '800',
    color: 'var(--slate-900)',
    margin: '0.5rem 0 1.25rem',
    lineHeight: '1.2',
  },
  stepperContainer: {
    position: 'relative',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: '0 4px',
    marginTop: '0.75rem',
    marginBottom: '0.25rem',
  },
  stepperBackTrack: {
    position: 'absolute',
    left: '20px',
    right: '20px',
    top: '14px',
    height: '2px',
    backgroundColor: '#E2E8F0',
    zIndex: 1,
  },
  stepperActiveTrack: {
    position: 'absolute',
    left: '20px',
    top: '14px',
    height: '2px',
    backgroundColor: '#16A34A',
    zIndex: 2,
    transition: 'width 0.4s ease',
  },
  stepItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    position: 'relative',
    zIndex: 3,
    flex: 1,
  },
  stepCircleCompleted: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    backgroundColor: '#16A34A',
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 4px rgba(22, 163, 74, 0.3)',
  },
  stepCircleActive: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    backgroundColor: '#F59E0B',
    color: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 0 4px #FEF3C7',
    fontWeight: '800',
    fontSize: '0.8125rem',
  },
  stepCircleUpcoming: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    border: '2px solid #CBD5E1',
    color: '#94A3B8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    fontWeight: '700',
  },
  stepLabelActive: {
    fontSize: '0.625rem',
    fontWeight: '700',
    color: 'var(--slate-900)',
    marginTop: '6px',
    textAlign: 'center',
  },
  stepLabelCompleted: {
    fontSize: '0.625rem',
    fontWeight: '600',
    color: '#15803D',
    marginTop: '6px',
    textAlign: 'center',
  },
  stepLabelUpcoming: {
    fontSize: '0.625rem',
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: '6px',
    textAlign: 'center',
  },
  profileRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '1rem',
  },
  avatarBox: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    backgroundColor: 'var(--muted)',
    border: '1px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
  mechanicName: {
    fontSize: '1rem',
    fontWeight: '800',
    color: 'var(--slate-900)',
    lineHeight: '1.2',
    margin: 0,
  },
  ratingLine: {
    fontSize: '0.75rem',
    color: 'var(--slate-500)',
    marginTop: '2px',
    fontWeight: '500',
    margin: '2px 0 0 0',
  },
  vehiclePlateLine: {
    fontSize: '0.75rem',
    color: 'var(--slate-500)',
    fontFamily: 'monospace',
    marginTop: '2px',
    margin: '2px 0 0 0',
  },
  buttonGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
  },
  callBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '11px 14px',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: '#16A34A',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.8125rem',
    border: 'none',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
  },
  callBtnDisabled: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '11px 14px',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: 'var(--muted)',
    color: 'var(--slate-400)',
    fontWeight: '700',
    fontSize: '0.8125rem',
    border: 'none',
    cursor: 'not-allowed',
  },
  messageBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '11px 14px',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: '#FFFFFF',
    color: 'var(--slate-900)',
    fontWeight: '700',
    fontSize: '0.8125rem',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-xs)',
    cursor: 'pointer',
  },
  pinCard: {
    backgroundColor: '#FFF8F0',
    borderRadius: 'var(--radius-xl)',
    border: '2px solid #FCD34D',
    padding: '1.25rem',
    marginBottom: '0.75rem',
    boxShadow: 'var(--shadow-soft)',
  },
  pinHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    marginBottom: '0.5rem',
  },
  pinIconCircle: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: '2px',
  },
  pinTitle: {
    fontSize: '0.875rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  pinSubtitle: {
    fontSize: '0.75rem',
    color: '#475569',
    margin: '2px 0 0 0',
  },
  pinTilesRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    margin: '0.875rem 0',
  },
  pinTile: {
    width: '54px',
    height: '64px',
    borderRadius: '12px',
    backgroundColor: '#FFFFFF',
    color: '#D97706',
    border: '2px solid #FDE68A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.875rem',
    fontWeight: '900',
    fontFamily: 'monospace',
    boxShadow: '0 3px 8px rgba(217, 119, 6, 0.15)',
  },
  pinDisclaimer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    fontSize: '0.6875rem',
    color: '#92400E',
    fontWeight: '600',
    textAlign: 'center',
  },
  quickChatCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: '1rem',
    marginBottom: '0.75rem',
    boxShadow: 'var(--shadow-soft)',
  },
  quickChatHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.625rem',
  },
  quickChatTitle: {
    fontSize: '0.6875rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    color: 'var(--slate-600)',
    letterSpacing: '0.04em',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  quickChatSubtitle: {
    fontSize: '0.625rem',
    color: 'var(--slate-400)',
  },
  chipsWrapper: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  chatChip: {
    padding: '6px 10px',
    borderRadius: '8px',
    backgroundColor: 'var(--canvas)',
    border: '1px solid var(--border)',
    fontSize: '0.75rem',
    fontWeight: '500',
    color: 'var(--slate-700)',
    cursor: 'pointer',
    textAlign: 'left',
  },
  breakdownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: '1rem',
    marginBottom: '0.75rem',
    boxShadow: 'var(--shadow-soft)',
  },
  breakdownTitle: {
    fontSize: '0.6875rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    color: 'var(--slate-500)',
    letterSpacing: '0.04em',
    marginBottom: '0.625rem',
  },
  breakdownItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    backdropFilter: 'blur(4px)',
    WebkitBackdropFilter: 'blur(4px)',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    maxWidth: '380px',
    width: '100%',
    padding: '1.25rem',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    border: '1px solid var(--border)',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '1rem',
  },
  modalTitle: {
    fontSize: '1rem',
    fontWeight: '800',
    color: 'var(--slate-900)',
    margin: 0,
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  modalAvatarCircle: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: 'var(--muted)',
    border: '2px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: '0.75rem',
  },
  modalPartnerName: {
    fontSize: '1.05rem',
    fontWeight: '800',
    color: 'var(--slate-900)',
    margin: '0 0 2px 0',
  },
  modalPartnerSub: {
    fontSize: '0.75rem',
    color: 'var(--slate-500)',
    margin: '0 0 1rem 0',
  },
  phoneDisplayBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    padding: '10px 18px',
    backgroundColor: '#F8FAFC',
    borderRadius: 'var(--radius-lg)',
    border: '1px solid #E2E8F0',
    marginBottom: '1.25rem',
    width: '100%',
    boxSizing: 'border-box',
  },
  phoneNumberText: {
    fontSize: '1.1rem',
    fontWeight: '800',
    fontFamily: 'monospace',
    color: 'var(--slate-900)',
    letterSpacing: '0.02em',
  },
  modalActions: {
    display: 'flex',
    gap: '10px',
    width: '100%',
  },
  modalDialBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '11px',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: '#16A34A',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.8125rem',
    textDecoration: 'none',
    boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
  },
  modalCopyBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '11px',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: '#FFFFFF',
    color: 'var(--slate-800)',
    fontWeight: '700',
    fontSize: '0.8125rem',
    border: '1px solid var(--border)',
    cursor: 'pointer',
  },
  toast: {
    position: 'fixed',
    bottom: '4rem',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 50,
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: '0.75rem',
    padding: '8px 16px',
    borderRadius: '9999px',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.3)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  loadingWrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    padding: '1.5rem',
    textAlign: 'center',
    backgroundColor: 'var(--canvas)',
  },
  loadingSpinnerCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem',
    boxShadow: 'var(--shadow-soft)',
  },
  loadingTitle: {
    fontWeight: '800',
    color: 'var(--slate-900)',
    fontSize: '1rem',
    marginBottom: '4px',
  },
  loadingSubtitle: {
    fontSize: '0.75rem',
    color: 'var(--slate-500)',
    maxWidth: '280px',
  },
  errorCard: {
    padding: '1.5rem',
    textAlign: 'center',
    maxWidth: '420px',
    margin: '3rem auto',
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
  },
  errorIconCircle: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    backgroundColor: '#FEE2E2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem',
  },
  errorTitle: {
    fontWeight: '800',
    color: 'var(--slate-900)',
    fontSize: '1rem',
    marginBottom: '4px',
  },
  errorSubtitle: {
    fontSize: '0.75rem',
    color: 'var(--slate-500)',
    marginBottom: '1.25rem',
  },
  errorBackBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '10px 20px',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: 'var(--slate-900)',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.75rem',
    border: 'none',
    cursor: 'pointer',
  },
};

