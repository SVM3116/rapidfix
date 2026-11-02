/**
 * ============================================================================
 * FILE: client/src/components/admin/CitywideDispatchesMap.jsx
 * ============================================================================
 * 
 * RAPIDFIX STITCH SCREEN 16 — LIVE CITYWIDE DISPATCHES INTERACTIVE MAP COCKPIT
 * 
 * ARCHITECTURAL DESIGN:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ Primary: Google Maps JavaScript API with Markers, Infowindows & Route  │
 * │ Fallback: Interactive Precision SVG Canvas Vector Radar                │
 * └────────────────────────────────────────────────────────────────────────┘
 * 
 * STRICT MANDATES:
 * - Real MongoDB coordinates only: Zero manufactured GPS coordinates.
 * - Handles missing, partial, or out-of-order coordinates gracefully.
 * - Real-time ETA and Distance integration via getDrivingRouteEta.
 * - Interactive marker selection synchronizes with Incident Dossier Drawer.
 * ============================================================================
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { loadGoogleMaps, normalizeCoordinates, getDrivingRouteEta } from '../../services/locationService';
import {
  MapPin,
  Navigation,
  Wrench,
  AlertTriangle,
  Radio,
  Layers,
  Compass,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Clock,
  Car,
} from 'lucide-react';

export default function CitywideDispatchesMap({
  dispatches = [],
  mechanics = [],
  selectedIncident = null,
  onSelectIncident,
  onSelectMechanic,
  isRefreshing = false,
}) {
  const mapContainerRef = useRef(null);
  const [mapEngine, setMapEngine] = useState('svg_fallback'); // 'google_maps' | 'svg_fallback'
  const [googleMapInstance, setGoogleMapInstance] = useState(null);
  const [showFleetLayer, setShowFleetLayer] = useState(true);
  const [showIncidentsLayer, setShowIncidentsLayer] = useState(true);
  const [etaInfo, setEtaInfo] = useState(null);
  const [isCalculatingEta, setIsCalculatingEta] = useState(false);

  // SVG Fallback Map Pan & Zoom
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // ── 1. Coordinate Normalization & Filtering ─────────────────────────────────
  const validIncidents = useMemo(() => {
    return dispatches
      .map((d) => {
        const coords = normalizeCoordinates(d.userLocation || d.location?.coordinates || d.location);
        return {
          ...d,
          validCoords: coords,
        };
      })
      .filter((d) => d.validCoords !== null);
  }, [dispatches]);

  const validMechanics = useMemo(() => {
    return mechanics
      .map((m) => {
        const coords = normalizeCoordinates(m.currentLocation?.coordinates || m.location?.coordinates || m.currentLocation);
        return {
          ...m,
          validCoords: coords,
        };
      })
      .filter((m) => m.validCoords !== null);
  }, [mechanics]);

  // City center default: Mangaluru / Surathkal (12.9141, 74.8560)
  const mapCenter = useMemo(() => {
    if (selectedIncident?.location?.coordinates) {
      const selectedCoords = normalizeCoordinates(selectedIncident.location.coordinates);
      if (selectedCoords) return selectedCoords;
    }
    if (validIncidents.length > 0) {
      return validIncidents[0].validCoords;
    }
    if (validMechanics.length > 0) {
      return validMechanics[0].validCoords;
    }
    return { lat: 12.9141, lng: 74.8560 };
  }, [selectedIncident, validIncidents, validMechanics]);

  // ── 2. Real-Time Driving ETA Calculation for Selected Incident ───────────────
  useEffect(() => {
    // Clear previous ETA state immediately when selected incident changes or is deselected
    setEtaInfo(null);

    if (!selectedIncident) {
      return;
    }

    let isCurrent = true;
    const customerCoords = normalizeCoordinates(selectedIncident.location?.coordinates || selectedIncident.userLocation);
    const assignedMechanic = selectedIncident.mechanicId || selectedIncident.mechanic;
    const mechanicCoords = normalizeCoordinates(assignedMechanic?.currentLocation || assignedMechanic?.location);

    if (customerCoords && mechanicCoords) {
      setIsCalculatingEta(true);
      getDrivingRouteEta(mechanicCoords, customerCoords)
        .then((res) => {
          if (!isCurrent) return;
          if (res) {
            setEtaInfo(res);
          } else {
            // Haversine fallback estimate
            const dist = calculateHaversineKm(mechanicCoords.lat, mechanicCoords.lng, customerCoords.lat, customerCoords.lng);
            const estMinutes = Math.max(2, Math.round(dist * 2.5));
            setEtaInfo({
              distanceKm: Math.round(dist * 10) / 10,
              distanceText: `${(Math.round(dist * 10) / 10).toFixed(1)} km`,
              durationMinutes: estMinutes,
              durationText: `${estMinutes} mins`,
              routeSummary: 'Direct line estimate',
              provider: 'haversine_fallback',
              isTrafficAware: false,
            });
          }
        })
        .catch(() => {
          if (isCurrent) setEtaInfo(null);
        })
        .finally(() => {
          if (isCurrent) setIsCalculatingEta(false);
        });
    } else {
      setEtaInfo(null);
    }

    return () => {
      isCurrent = false;
    };
  }, [selectedIncident]);

  // ── 3. Google Maps Initialization Attempt ──────────────────────────────────
  useEffect(() => {
    let isMounted = true;

    loadGoogleMaps()
      .then((maps) => {
        if (!isMounted || !mapContainerRef.current) return;
        try {
          const map = new maps.Map(mapContainerRef.current, {
            center: { lat: mapCenter.lat, lng: mapCenter.lng },
            zoom: 13,
            disableDefaultUI: false,
            zoomControl: true,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            styles: [
              { featureType: 'poi', stylers: [{ visibility: 'off' }] },
              { featureType: 'transit', stylers: [{ visibility: 'simplified' }] },
            ],
          });

          setGoogleMapInstance(map);
          setMapEngine('google_maps');
        } catch (initErr) {
          console.warn('[CitywideMap] Google Map init error:', initErr.message);
          setMapEngine('svg_fallback');
        }
      })
      .catch(() => {
        // Safe graceful fallback to precision SVG Radar
        if (isMounted) setMapEngine('svg_fallback');
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const activeMarkersRef = useRef([]);
  const activePolylineRef = useRef(null);

  // Recenter map when center coordinate changes
  useEffect(() => {
    if (googleMapInstance && mapCenter) {
      googleMapInstance.panTo({ lat: mapCenter.lat, lng: mapCenter.lng });
    }
  }, [mapCenter, googleMapInstance]);

  // Render Google Maps Markers and Polylines
  useEffect(() => {
    if (!googleMapInstance || !window.google || !window.google.maps) return;

    // Clear existing markers
    activeMarkersRef.current.forEach((m) => {
      try { m.setMap(null); } catch (e) {}
    });
    activeMarkersRef.current = [];

    // Clear existing polyline
    if (activePolylineRef.current) {
      try { activePolylineRef.current.setMap(null); } catch (e) {}
      activePolylineRef.current = null;
    }

    const bounds = new window.google.maps.LatLngBounds();
    let pointCount = 0;

    // 1. Draw Incidents
    if (showIncidentsLayer) {
      validIncidents.forEach((inc) => {
        const isSelected = selectedIncident?._id === inc._id;
        const isCompleted = inc.status === 'completed';
        const isEnRoute = inc.status === 'en_route' || inc.status === 'arrived';
        const pinColor = isCompleted ? '#16A34A' : isEnRoute ? '#2563EB' : '#DC2626';

        const marker = new window.google.maps.Marker({
          position: { lat: inc.validCoords.lat, lng: inc.validCoords.lng },
          map: googleMapInstance,
          title: `Incident #${inc.serviceNumber || inc._id?.slice(-6).toUpperCase()} (${inc.issueType || 'Breakdown'})`,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: isSelected ? 10 : 7,
            fillColor: pinColor,
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2,
          },
        });

        marker.addListener('click', () => {
          if (onSelectIncident) onSelectIncident(inc);
        });

        activeMarkersRef.current.push(marker);
        bounds.extend(marker.getPosition());
        pointCount++;
      });
    }

    // 2. Draw Mechanics Fleet
    if (showFleetLayer) {
      validMechanics.forEach((mech) => {
        const marker = new window.google.maps.Marker({
          position: { lat: mech.validCoords.lat, lng: mech.validCoords.lng },
          map: googleMapInstance,
          title: `${mech.name || 'Mechanic'} (${mech.workshopName || 'On Shift'})`,
          icon: {
            path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
            scale: 6,
            fillColor: mech.isOnline ? '#16A34A' : '#64748B',
            fillOpacity: 0.9,
            strokeColor: '#FFFFFF',
            strokeWeight: 1.5,
          },
        });

        marker.addListener('click', () => {
          if (onSelectMechanic) onSelectMechanic(mech);
        });

        activeMarkersRef.current.push(marker);
        bounds.extend(marker.getPosition());
        pointCount++;
      });
    }

    // 3. Draw Active Route Polyline for Selected Incident
    if (selectedIncident) {
      const customerCoords = normalizeCoordinates(selectedIncident.userLocation || selectedIncident.location);
      const assignedMech = selectedIncident.mechanicId || selectedIncident.mechanic;
      const mechCoords = normalizeCoordinates(assignedMech?.currentLocation || assignedMech?.location);

      if (customerCoords && mechCoords) {
        const polyline = new window.google.maps.Polyline({
          path: [
            { lat: mechCoords.lat, lng: mechCoords.lng },
            { lat: customerCoords.lat, lng: customerCoords.lng },
          ],
          geodesic: true,
          strokeColor: '#2563EB',
          strokeOpacity: 0.9,
          strokeWeight: 4,
          map: googleMapInstance,
        });
        activePolylineRef.current = polyline;
      }
    }

    // 4. Auto-fit bounds if we have points and user hasn't explicitly selected one
    if (pointCount > 0 && !selectedIncident && googleMapInstance) {
      try {
        googleMapInstance.fitBounds(bounds, { top: 40, bottom: 40, left: 40, right: 40 });
      } catch (fitErr) {}
    }
  }, [
    googleMapInstance,
    validIncidents,
    validMechanics,
    showIncidentsLayer,
    showFleetLayer,
    selectedIncident,
    onSelectIncident,
    onSelectMechanic,
  ]);

  // ── 4. Haversine Helper for Straight-Line Distance ──────────────────────────
  function calculateHaversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // ── 5. SVG Radar Canvas Projection Helper ───────────────────────────────────
  // Projects genuine lat/lng into 1000x800 coordinate box
  const bounds = useMemo(() => {
    const all = [
      ...validIncidents.map((i) => i.validCoords),
      ...validMechanics.map((m) => m.validCoords),
      mapCenter,
    ];

    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    all.forEach((pt) => {
      if (pt.lat < minLat) minLat = pt.lat;
      if (pt.lat > maxLat) maxLat = pt.lat;
      if (pt.lng < minLng) minLng = pt.lng;
      if (pt.lng > maxLng) maxLng = pt.lng;
    });

    // Add padding margin (0.05 deg ~ 5.5 km)
    const pad = 0.04;
    return {
      minLat: minLat - pad,
      maxLat: maxLat + pad,
      minLng: minLng - pad,
      maxLng: maxLng + pad,
    };
  }, [validIncidents, validMechanics, mapCenter]);

  const projectToCanvas = (lat, lng) => {
    const latSpan = bounds.maxLat - bounds.minLat || 0.08;
    const lngSpan = bounds.maxLng - bounds.minLng || 0.08;

    // Invert lat because SVG y runs top-to-bottom
    const x = ((lng - bounds.minLng) / lngSpan) * 900 + 50;
    const y = ((bounds.maxLat - lat) / latSpan) * 550 + 40;

    return { x, y };
  };

  return (
    <div style={styles.cockpitWrapper}>
      {/* ── TOP MAP CONTROLS & HUD ─────────────────────────────────────────── */}
      <div style={styles.cockpitHudHeader}>
        <div style={styles.hudLeft}>
          <div style={styles.radarBadge}>
            <Compass size={14} color="#0F172A" />
            <span style={styles.radarText}>
              {mapEngine === 'google_maps' ? 'Google Maps Live' : 'Precision Telemetry Radar'}
            </span>
          </div>

          <div style={styles.layerPills}>
            <button
              type="button"
              onClick={() => setShowIncidentsLayer(!showIncidentsLayer)}
              style={{
                ...styles.layerBtn,
                ...(showIncidentsLayer ? styles.layerBtnActive : {}),
              }}
              title="Toggle customer incident markers"
            >
              <span style={styles.incidentDot} />
              <span>Incidents ({validIncidents.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFleetLayer(!showFleetLayer)}
              style={{
                ...styles.layerBtn,
                ...(showFleetLayer ? styles.layerBtnActive : {}),
              }}
              title="Toggle mechanic partner markers"
            >
              <span style={styles.mechanicDot} />
              <span>Fleet ({validMechanics.length})</span>
            </button>
          </div>
        </div>

        {/* Dynamic Road Route & Driving ETA Floating Pill with Origin Truth Provenance */}
        {selectedIncident && etaInfo && (
          <div
            style={{
              ...styles.etaPill,
              backgroundColor:
                etaInfo.provider === 'direct'
                  ? '#F8FAFC'
                  : etaInfo.provider === 'haversine_fallback'
                  ? '#FFFBEB'
                  : '#F0FDF4',
              borderColor:
                etaInfo.provider === 'direct'
                  ? '#E2E8F0'
                  : etaInfo.provider === 'haversine_fallback'
                  ? '#FDE68A'
                  : '#BBF7D0',
            }}
          >
            <Clock
              size={13}
              color={
                etaInfo.provider === 'direct'
                  ? '#475569'
                  : etaInfo.provider === 'haversine_fallback'
                  ? '#D97706'
                  : '#16A34A'
              }
            />
            <span
              style={{
                fontWeight: '800',
                color:
                  etaInfo.provider === 'direct'
                    ? '#0F172A'
                    : etaInfo.provider === 'haversine_fallback'
                    ? '#B45309'
                    : '#16A34A',
              }}
            >
              {etaInfo.durationText}
            </span>
            <span style={{ color: '#64748B' }}>({etaInfo.distanceText})</span>
            <span
              style={{
                fontSize: '0.65rem',
                fontWeight: '700',
                padding: '0.1rem 0.4rem',
                borderRadius: '9999px',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                backgroundColor:
                  etaInfo.provider === 'direct'
                    ? '#E2E8F0'
                    : etaInfo.provider === 'haversine_fallback'
                    ? '#FEF3C7'
                    : '#DCFCE7',
                color:
                  etaInfo.provider === 'direct'
                    ? '#0F172A'
                    : etaInfo.provider === 'haversine_fallback'
                    ? '#92400E'
                    : '#166534',
              }}
            >
              {etaInfo.provider === 'direct'
                ? 'On-Site / Direct'
                : etaInfo.provider === 'haversine_fallback'
                ? 'Haversine Est'
                : (etaInfo.isTrafficAware ? 'Live Traffic' : 'Google Route')}
            </span>
          </div>
        )}
      </div>

      {/* ── MAP CONTAINER (Google Maps or Precision Canvas Radar) ──────────── */}
      <div style={styles.mapViewport}>
        {/* Google Maps Real DOM Element */}
        <div
          ref={mapContainerRef}
          style={{
            ...styles.googleMapsContainer,
            display: mapEngine === 'google_maps' ? 'block' : 'none',
          }}
        />

        {/* High-Fidelity Precision SVG Radar Viewport */}
        {mapEngine === 'svg_fallback' && (
          <div style={styles.svgContainer}>
            <svg
              viewBox="0 0 1000 650"
              style={styles.svgCanvas}
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                {/* Radar Grid Pattern */}
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" strokeWidth="0.75" />
                </pattern>
                {/* Radial Glow */}
                <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Backdrop Grid & City Area */}
              <rect width="1000" height="650" fill="#F8FAFC" />
              <rect width="1000" height="650" fill="url(#grid)" />
              <circle cx="500" cy="325" r="300" fill="url(#radarGlow)" />

              {/* Arterial Road Geometry Emulation */}
              <path
                d="M 120 580 Q 420 380 500 325 T 880 120"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="4"
                strokeDasharray="4 4"
              />
              <path
                d="M 200 120 Q 480 250 500 325 T 780 580"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="3"
              />

              {/* ── Active Route Polyline for Selected Incident ───────────────── */}
              {selectedIncident && (() => {
                const customerCoords = normalizeCoordinates(selectedIncident.location?.coordinates || selectedIncident.userLocation);
                const assignedMechanic = selectedIncident.mechanicId || selectedIncident.mechanic;
                const mechanicCoords = normalizeCoordinates(assignedMechanic?.currentLocation || assignedMechanic?.location);

                if (customerCoords && mechanicCoords) {
                  const pCust = projectToCanvas(customerCoords.lat, customerCoords.lng);
                  const pMech = projectToCanvas(mechanicCoords.lat, mechanicCoords.lng);

                  return (
                    <g className="route-polyline-group">
                      {/* Glowing Route Backing */}
                      <line
                        x1={pMech.x}
                        y1={pMech.y}
                        x2={pCust.x}
                        y2={pCust.y}
                        stroke="#16A34A"
                        strokeWidth="5"
                        strokeOpacity="0.25"
                      />
                      {/* Primary Route Line */}
                      <line
                        x1={pMech.x}
                        y1={pMech.y}
                        x2={pCust.x}
                        y2={pCust.y}
                        stroke="#16A34A"
                        strokeWidth="2.5"
                        strokeDasharray="6 4"
                      />
                    </g>
                  );
                }
                return null;
              })()}

              {/* ── Active Mechanic Fleet Layer ───────────────────────────────── */}
              {showFleetLayer && validMechanics.map((m) => {
                const pt = projectToCanvas(m.validCoords.lat, m.validCoords.lng);
                const isAssigned = selectedIncident && (selectedIncident.mechanicId?._id === m._id || selectedIncident.mechanic?._id === m._id);

                return (
                  <g
                    key={m._id}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    onClick={() => onSelectMechanic && onSelectMechanic(m)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      r={isAssigned ? 16 : 11}
                      fill={isAssigned ? '#16A34A' : '#0F172A'}
                      fillOpacity={isAssigned ? 0.2 : 0.15}
                    />
                    <circle
                      r="8"
                      fill={isAssigned ? '#16A34A' : '#0F172A'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      y="-12"
                      textAnchor="middle"
                      fill="#0F172A"
                      fontSize="9"
                      fontWeight="700"
                    >
                      {m.name?.split(' ')[0] || 'Mechanic'}
                    </text>
                  </g>
                );
              })}

              {/* ── Customer Incident Distress Pins Layer ────────────────────── */}
              {showIncidentsLayer && validIncidents.map((incident) => {
                const pt = projectToCanvas(incident.validCoords.lat, incident.validCoords.lng);
                const isSelected = selectedIncident?._id === incident._id;
                const isSOS = incident.isCriticalSos || incident.status === 'pending';
                const isEnRoute = incident.status === 'en_route' || incident.status === 'accepted';
                const isInProgress = incident.status === 'in_progress';

                const pinColor = isSOS ? '#DC2626' : isInProgress ? '#D97706' : isEnRoute ? '#2563EB' : '#16A34A';

                return (
                  <g
                    key={incident._id}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    onClick={() => onSelectIncident && onSelectIncident(incident)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Pulsing Target Ring */}
                    {(isSelected || isSOS) && (
                      <circle
                        r={isSelected ? 22 : 18}
                        fill={pinColor}
                        fillOpacity="0.2"
                      >
                        <animate
                          attributeName="r"
                          values="14;24;14"
                          dur="2s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}

                    <circle
                      r="10"
                      fill={pinColor}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />

                    <text
                      y="19"
                      textAnchor="middle"
                      fill="#0F172A"
                      fontSize="9.5"
                      fontWeight="800"
                    >
                      #{incident.serviceNumber || incident._id.slice(-6).toUpperCase()}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Empty Coordinates Notification Banner */}
        {validIncidents.length === 0 && (
          <div style={styles.emptyMapOverlay}>
            <AlertTriangle size={24} color="#D97706" />
            <div style={styles.emptyMapTitle}>No Active Breakdown GPS Signals</div>
            <div style={styles.emptyMapSubtitle}>
              New customer dispatches with verified coordinates will plot dynamically on this radar.
            </div>
          </div>
        )}
      </div>

      {/* ── COCKPIT FOOTER LEGEND ─────────────────────────────────────────── */}
      <div style={styles.cockpitLegend}>
        <div style={styles.legendItem}>
          <span style={{ ...styles.legendDot, backgroundColor: '#DC2626' }} />
          <span>Critical / SOS</span>
        </div>
        <div style={styles.legendItem}>
          <span style={{ ...styles.legendDot, backgroundColor: '#2563EB' }} />
          <span>En Route</span>
        </div>
        <div style={styles.legendItem}>
          <span style={{ ...styles.legendDot, backgroundColor: '#D97706' }} />
          <span>In Progress</span>
        </div>
        <div style={styles.legendItem}>
          <span style={{ ...styles.legendDot, backgroundColor: '#16A34A' }} />
          <span>Completed</span>
        </div>
        <div style={styles.legendItem}>
          <span style={{ ...styles.legendDot, backgroundColor: '#0F172A' }} />
          <span>Partner Fleet</span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  cockpitWrapper: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: '440px',
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
  },
  cockpitHudHeader: {
    padding: '0.75rem 1rem',
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: '52px',
    boxSizing: 'border-box',
    gap: '0.5rem',
  },
  hudLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    flexWrap: 'nowrap',
    overflowX: 'auto',
  },
  radarBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#0F172A',
    padding: '0.25rem 0.55rem',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },
  radarText: {
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    fontSize: '0.70rem',
  },
  layerPills: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    flexShrink: 0,
  },
  layerBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.25rem 0.55rem',
    borderRadius: '6px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    color: '#64748B',
    fontSize: '0.72rem',
    fontWeight: '600',
    cursor: 'pointer',
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },
  layerBtnActive: {
    borderColor: '#0F172A',
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    fontWeight: '700',
  },
  incidentDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#DC2626',
  },
  mechanicDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#0F172A',
  },
  etaPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.25rem 0.65rem',
    borderRadius: '9999px',
    backgroundColor: '#F0FDF4',
    border: '1px solid #BBF7D0',
    fontSize: '0.75rem',
  },
  mapViewport: {
    flex: 1,
    position: 'relative',
    minHeight: '460px',
    backgroundColor: '#F8FAFC',
  },
  googleMapsContainer: {
    width: '100%',
    height: '100%',
    minHeight: '460px',
  },
  svgContainer: {
    width: '100%',
    height: '100%',
    minHeight: '460px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgCanvas: {
    width: '100%',
    height: '100%',
    maxHeight: '520px',
  },
  emptyMapOverlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(248, 250, 252, 0.85)',
    padding: '1.5rem',
    textAlign: 'center',
  },
  emptyMapTitle: {
    fontSize: '0.88rem',
    fontWeight: '700',
    color: '#0F172A',
    marginTop: '0.5rem',
  },
  emptyMapSubtitle: {
    fontSize: '0.74rem',
    color: '#64748B',
    maxWidth: '280px',
    marginTop: '0.25rem',
  },
  cockpitLegend: {
    padding: '0.6rem 1rem',
    backgroundColor: '#FAFAFA',
    borderTop: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    gap: '1.25rem',
    flexWrap: 'wrap',
    fontSize: '0.72rem',
    color: '#475569',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  legendDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
  },
};

