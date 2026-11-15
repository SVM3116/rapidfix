/**
 * ============================================================================
 * FILE: client/src/components/mechanic/DispatchAlertModal.jsx
 * ============================================================================
 *
 * RAPIDFIX EMERGENCY DISPATCH ALERT MODAL (STITCH SCREEN 10 • DAY 33)
 *
 * PWA Mobile-First Zero-Scroll Ergonomic Dispatch Alert Sheet:
 * - 100% Responsive for ALL mobile screen viewports (360px to 480px)
 * - Docked strictly above Partner Bottom Nav (58px) and below Top Bar (62px)
 * - Backdrop constrained to mobile container (never bleeds over desktop frame)
 * - Zero-Scroll Design: Every piece of information is 100% visible at a single glance
 * - 100% Database-Driven:
 *   • Issue Type, Vehicle & Registration Plate
 *   • Address & Landmark
 *   • Haversine Distance (km)
 *   • Spotting Photo (compact thumbnail)
 *   • Partner Net Labor Payout (₹)
 *   • Transparent Customer Total, GST, and Platform Fee
 *   • 30-Second Circular Countdown with Web Audio Urgent Chime
 *   • Concurrency-Safe Accept Job & Decline Auto-Reassignment
 * ============================================================================
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  AlertCircle, 
  Check, 
  X, 
  MapPin, 
  IndianRupee, 
  Navigation,
  Loader2,
  Maximize2,
  Car,
  AlertTriangle
} from 'lucide-react';
import { requestAPI } from '../../services/api';
import { joinRequestRoom } from '../../services/socket';
import { formatVehicleName } from '../../utils/vehicleUtils';
import { useAuthenticatedBlob } from '../../hooks/useAuthenticatedBlob';

/**
 * Calculates straight-line distance in kilometers using the Haversine formula.
 */
function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (R * c).toFixed(1);
}

/**
 * Normalizes issue types into readable labels.
 */
function formatIssueType(type) {
  if (!type) return 'Emergency Assistance';
  const map = {
    puncture_repair: 'Flat Tyre / Puncture Repair',
    battery_jumpstart: 'Battery Jumpstart',
    battery_replacement: 'Battery Replacement',
    fuel_delivery: 'Emergency Fuel Delivery',
    engine_repair: 'Engine Diagnostics & Repair',
    towing: 'Flatbed Towing Service',
    overheating: 'Coolant & Engine Overheating',
    key_unlock: 'Vehicle Key Lockout Service',
    electrical_repair: 'Auto Electrical Repair',
    general: 'General Breakdown Inspection',
    other: 'Custom Breakdown Assistance',
  };
  return map[type] || type.replace(/_/g, ' ').toUpperCase();
}

export default function DispatchAlertModal({ 
  dispatch, 
  onClose, 
  mechanicCoords,
  routeDistance,
  routeDuration 
}) {
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [isConflict, setIsConflict] = useState(false);
  const audioIntervalRef = useRef(null);
  const timeoutTriggeredRef = useRef(false);

  /**
   * Format seconds as mm:ss
   */
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  // Optional chaining while evaluating dispatch fields
  const requestId = dispatch?.requestId || dispatch?._id;
  const vehicle = dispatch?.vehicleSnapshot || {};
  const vehicleModel = formatVehicleName(vehicle, 'Customer Vehicle');
  const vehiclePlate = vehicle.registrationNo || 'Plate Not Provided';
  const vehicleCategory = vehicle.vehicleCategory || vehicle.category || 'Vehicle';
  const vehiclePlatePhoto = dispatch?.vehiclePlatePhoto || vehicle.vehiclePlatePhoto || null;
  const { blobUrl: vehiclePhotoBlob, loading: isVehiclePhotoLoading, error: vehiclePhotoError } = useAuthenticatedBlob(vehiclePlatePhoto);
  const address = dispatch?.address || 'Breakdown Location';
  const landmark = dispatch?.landmark || '';

  // 100% Database-derived financial telemetry
  const partnerLaborPayout = Number(dispatch?.minimumPayout ?? dispatch?.laborCharge ?? 0);
  const customerTotalBill = Number(dispatch?.estimatedFare ?? 0);
  const platformFee = Number(dispatch?.platformFee ?? 0);
  const statutoryGst = Number(dispatch?.gst ?? 0);

  // 100% Database-derived issues list (Strictly zero hardcoding)
  const parsedIssues = React.useMemo(() => {
    if (!dispatch) return [];
    const rawDesc = dispatch.issueDescription;
    if (rawDesc && typeof rawDesc === 'string' && rawDesc.trim().length > 0) {
      const items = rawDesc
        .split(/,|\n/)
        .map((s) => s.replace(/^(\d+[\.\)]|\-|\*|•)\s*/, '').trim())
        .filter((s) => s.length > 0);
      if (items.length > 0) {
        return items;
      }
    }
    return [formatIssueType(dispatch.issueType)];
  }, [dispatch]);

  // Calculate real distance if coordinates available
  let distanceKm = null;
  if (mechanicCoords?.latitude && mechanicCoords?.longitude && dispatch?.userCoordinates) {
    const custLng = dispatch.userCoordinates[0];
    const custLat = dispatch.userCoordinates[1];
    distanceKm = calculateHaversineKm(mechanicCoords.latitude, mechanicCoords.longitude, custLat, custLng);
  }

  // ── 1. Synthesize Urgent Audio Chime (Web Audio API) ────────────────────────
  useEffect(() => {
    if (!dispatch) return;
    const playChime = () => {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;

        // Tone 1: 659.25 Hz (E5)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(659.25, now);
        gain1.gain.setValueAtTime(0.2, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.3);

        // Tone 2: 880 Hz (A5)
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(880, now + 0.12);
        gain2.gain.setValueAtTime(0.25, now + 0.12);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.12);
        osc2.stop(now + 0.5);
      } catch (err) {
        // Autoplay policy handled gracefully
      }
    };

    // Play chime immediately on alert trigger
    playChime();

    // Dynamically adjust chime frequency: every 10s initially, every 2.5s when urgent (< 20s)
    const chimeFrequency = secondsLeft > 20 ? 10000 : 2500;
    audioIntervalRef.current = setInterval(playChime, chimeFrequency);

    return () => {
      if (audioIntervalRef.current) {
        clearInterval(audioIntervalRef.current);
      }
    };
  }, [dispatch, secondsLeft <= 20]);

  // ── 2. 2-Minute (120s) Countdown Timer & Timeout Auto-Reassignment ───────────
  useEffect(() => {
    if (!dispatch) return;
    if (secondsLeft <= 0) {
      if (!timeoutTriggeredRef.current && !isSubmitting) {
        timeoutTriggeredRef.current = true;
        if (requestId) {
          requestAPI.declineRequest(requestId, 'Timeout - Partner did not respond within 2 minutes').catch(() => {});
        }
        if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
        onClose();
      }
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft, isSubmitting, requestId, onClose]);

  // ── 2B. Listen for Escape Key to Close Photo Lightbox ───────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && showPhotoModal) {
        setShowPhotoModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPhotoModal]);

  // Return nothing if no active dispatch payload
  if (!dispatch) return null;

  // ── 3. Accept Job Action Handler ───────────────────────────────────────────
  const handleAccept = async () => {
    if (isSubmitting || !requestId) return;
    setIsSubmitting(true);
    setActionError(null);

    if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);

    try {
      const res = await requestAPI.acceptRequest(requestId);
      if (res && res.success) {
        await joinRequestRoom(requestId);
        onClose();
        navigate(`/mechanic/nav/${requestId}`);
      } else {
        setActionError(res?.message || 'Failed to accept dispatch.');
        setIsSubmitting(false);
      }
    } catch (err) {
      console.warn('[DispatchAlertModal] Accept failed:', err);
      const is409 = err.response?.status === 409;
      if (is409) {
        setIsConflict(true);
        setActionError('This job was already claimed by another partner or cancelled.');
        setTimeout(() => {
          onClose();
        }, 2500);
      } else {
        setActionError(err.response?.data?.message || err.message || 'Unable to accept dispatch.');
        setIsSubmitting(false);
      }
    }
  };

  // ── 4. Decline Job Action Handler ──────────────────────────────────────────
  const handleDecline = async () => {
    if (isSubmitting || !requestId) return;
    setIsSubmitting(true);

    if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);

    try {
      await requestAPI.declineRequest(requestId, 'Declined by partner');
    } catch (err) {
      console.warn('[DispatchAlertModal] Decline error:', err);
    } finally {
      onClose();
    }
  };

  // SVG Circular progress dimensions (Compact 44px circle, 120-second scale)
  const circleRadius = 18;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeOffset = circumference - (secondsLeft / 120) * circumference;

  // Progressive color stages: Green > 60s, Amber 20-60s, Red <= 20s
  const timerColor =
    secondsLeft > 60 ? '#16A34A' : secondsLeft > 20 ? '#D97706' : '#DC2626';

  return (
    <>
      <div style={styles.modalBackdrop} onClick={(e) => e.stopPropagation()}>
        <div style={styles.sheetContainer} role="dialog" aria-modal="true" aria-labelledby="dispatch-alert-title">
        
        {/* Drag Pill */}
        <div style={styles.dragPill} />

        {/* ─── 1. HEADER ROW: EMERGENCY BEACON & COUNTDOWN TIMER ───────────── */}
        <div style={styles.headerRow}>
          <div style={styles.headerLeft}>
            <div style={styles.liveBeaconBadge}>
              <span style={styles.livePulseDot} />
              <span>EMERGENCY DISPATCH</span>
            </div>
            <h2 id="dispatch-alert-title" style={styles.issueTitle}>
              {parsedIssues.length > 1
                ? `${parsedIssues.length} Services Requested`
                : parsedIssues[0]}
            </h2>
            <p style={styles.vehicleSubtitle}>
              {vehicleModel} • {vehicleCategory.toUpperCase()} <span style={styles.plateTag}>({vehiclePlate})</span>
            </p>
          </div>

          {/* High-visibility circular countdown timer */}
          <div style={styles.timerWrap}>
            <svg width="44" height="44" style={{ transform: 'rotate(-90deg)' }}>
              <circle
                cx="22"
                cy="22"
                r={circleRadius}
                fill="transparent"
                stroke="#E2E8F0"
                strokeWidth="3.5"
              />
              <circle
                cx="22"
                cy="22"
                r={circleRadius}
                fill="transparent"
                stroke={timerColor}
                strokeWidth="3.5"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.4s ease' }}
              />
            </svg>
            <div style={styles.timerTextWrap}>
              <span style={{ ...styles.timerNumber, color: timerColor, fontSize: '0.64rem' }}>
                {formatTime(secondsLeft)}
              </span>
            </div>
          </div>
        </div>

        {/* Error / Conflict Banner if any */}
        {actionError && (
          <div style={isConflict ? styles.conflictBanner : styles.errorBanner}>
            <AlertCircle size={14} style={{ flexShrink: 0 }} />
            <span>{actionError}</span>
          </div>
        )}

        {/* ─── 1B. REQUESTED BREAKDOWN SERVICES (AUTO-EXPANDING, ZERO SCROLLING) ─ */}
        {parsedIssues.length > 1 && (
          <div style={styles.issuesCard}>
            <div style={styles.issuesCardHeader}>
              <span style={styles.issuesCardLabel}>
                REQUESTED BREAKDOWN SERVICES ({parsedIssues.length})
              </span>
            </div>
            <div style={styles.issuesListScroll}>
              {parsedIssues.map((issue, idx) => (
                <div key={idx} style={styles.issueItemRow}>
                  <span style={styles.issueNumberBadge}>{idx + 1}</span>
                  <span style={styles.issueItemText}>{issue}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── 2. MIDDLE ROW: LOCATION, DISTANCE & THUMBNAIL ──────────────── */}
        <div style={styles.locationCard}>
          <div style={styles.locationInfo}>
            <div style={styles.distanceRow}>
              {routeDistance ? (
                <span style={styles.distanceBadge}>
                  <Navigation size={10} style={{ marginRight: '3px' }} />
                  ~{routeDistance} away {routeDuration ? `• ${routeDuration}` : ''}
                </span>
              ) : distanceKm ? (
                <span style={styles.distanceBadge}>
                  <Navigation size={10} style={{ marginRight: '3px' }} />
                  ~{distanceKm} km away
                </span>
              ) : (
                <span style={styles.distanceBadge}>Nearby</span>
              )}
              {landmark && (
                <span style={styles.landmarkText}>
                  Landmark: <strong>{landmark}</strong>
                </span>
              )}
            </div>

            <div style={styles.addressRow}>
              <MapPin size={12} color="#0F172A" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p style={styles.addressText} title={address}>
                {address}
              </p>
            </div>
          </div>

          {/* Interactive Photo Thumbnail (Taps to open high-res inspection Lightbox) */}
          {vehiclePlatePhoto && (
            <button
              type="button"
              onClick={() => setShowPhotoModal(true)}
              style={styles.thumbnailBtn}
              title="Tap to enlarge vehicle photo"
              aria-label="Enlarge customer vehicle photo"
            >
              {isVehiclePhotoLoading ? (
                <div style={{ ...styles.thumbnailImg, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1E293B' }}>
                  <Loader2 size={16} color="#94A3B8" style={{ animation: 'rfModalSpin 1s linear infinite' }} />
                </div>
              ) : vehiclePhotoBlob && !vehiclePhotoError ? (
                <img
                  src={vehiclePhotoBlob}
                  alt="Vehicle spotting thumbnail"
                  style={styles.thumbnailImg}
                />
              ) : (
                <div style={{ ...styles.thumbnailImg, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1E293B' }}>
                  <Car size={18} color="#94A3B8" />
                </div>
              )}
              <div style={styles.photoIndicatorBadge}>
                <Maximize2 size={8} style={{ marginRight: '2px' }} />
                <span>Zoom</span>
              </div>
            </button>
          )}
        </div>

        {/* ─── 3. GUARANTEED PAYOUT ROW (100% DATABASE DRIVEN) ─────────────── */}
        <div style={styles.payoutCard}>
          <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
            <span style={styles.payoutLabel}>GUARANTEED PARTNER PAYOUT</span>
            <span style={styles.payoutSub}>
              {customerTotalBill > 0 
                ? `Customer Bill: ₹${customerTotalBill} (₹${statutoryGst} GST & ₹${platformFee} fee excluded)`
                : 'Net partner labor take-home'}
            </span>
          </div>
          <div style={styles.payoutAmount}>
            <IndianRupee size={19} strokeWidth={2.5} style={{ verticalAlign: '-1px' }} />
            <span>{partnerLaborPayout}</span>
          </div>
        </div>

        {/* ─── 4. ACTION BUTTONS (ACCEPT VS DECLINE) ───────────────────────── */}
        <div style={styles.actions}>
          <button
            type="button"
            onClick={handleAccept}
            disabled={isSubmitting || isConflict}
            style={{
              ...styles.acceptButton,
              opacity: isSubmitting || isConflict ? 0.65 : 1,
              cursor: isSubmitting || isConflict ? 'not-allowed' : 'pointer',
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} style={{ animation: 'rfModalSpin 1s linear infinite', marginRight: '6px' }} />
                Securing Assignment…
              </>
            ) : (
              <>
                <Check size={18} strokeWidth={2.5} style={{ marginRight: '6px' }} />
                Accept Job & Start Navigation
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDecline}
            disabled={isSubmitting}
            style={{
              ...styles.declineButton,
              opacity: isSubmitting ? 0.5 : 1,
            }}
          >
            <X size={15} style={{ marginRight: '5px' }} />
            Decline (Pass to Next Partner)
          </button>
        </div>

        <style>{`
          @keyframes rfModalSpin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes rfBeaconPulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.4; transform: scale(0.85); }
          }
          @keyframes rfFadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes rfSlideUp {
            from { transform: translateY(60px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `}</style>
      </div>
    </div>

      {/* ─── 5. FULL-RESOLUTION VEHICLE PHOTO INSPECTION LIGHTBOX MODAL (TOP-LEVEL SIBLING) ── */}
      {showPhotoModal && vehiclePlatePhoto && (
        <div 
          style={styles.lightboxBackdrop} 
          onClick={(e) => {
            e.stopPropagation();
            setShowPhotoModal(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged customer vehicle inspection"
        >
          <div 
            style={styles.lightboxContent}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={styles.lightboxHeader}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={styles.lightboxCategoryBadge}>
                  {vehicleCategory.toUpperCase()} • {vehiclePlate}
                </span>
                <h3 style={styles.lightboxTitle}>{vehicleModel}</h3>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPhotoModal(false);
                }}
                style={styles.lightboxCloseBtn}
                title="Close photo inspection"
                aria-label="Close"
              >
                <X size={18} color="#FFFFFF" />
              </button>
            </div>

            {/* High-Resolution Uncropped Image Display */}
            <div style={styles.lightboxImageWrap}>
              {isVehiclePhotoLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '180px', color: '#94A3B8', gap: '8px' }}>
                  <Loader2 size={20} color="#94A3B8" style={{ animation: 'rfModalSpin 1s linear infinite' }} />
                  <span style={{ fontSize: '0.85rem' }}>Loading full photo...</span>
                </div>
              ) : vehiclePhotoBlob && !vehiclePhotoError ? (
                <img
                  src={vehiclePhotoBlob}
                  alt={`Customer vehicle: ${vehicleModel} (${vehiclePlate})`}
                  style={styles.lightboxImage}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px', color: '#94A3B8', gap: '6px' }}>
                  <AlertTriangle size={24} color="#F59E0B" />
                  <span style={{ fontSize: '0.85rem' }}>Vehicle photo preview unavailable</span>
                </div>
              )}
            </div>

            {/* Decision Status Bar & Return Button */}
            <div style={styles.lightboxFooter}>
              <div style={styles.lightboxTimerRow}>
                <span 
                  style={{ 
                    ...styles.lightboxTimerDot, 
                    backgroundColor: timerColor 
                  }} 
                />
                <span style={styles.lightboxTimerText}>
                  <strong>{formatTime(secondsLeft)}</strong> remaining to decide
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPhotoModal(false);
                }}
                style={styles.lightboxReturnBtn}
              >
                Return to Dispatch
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const styles = {
  // Modal backdrop: transparent overlay above crystal-clear Google Map (zero blur, zero dark tint)
  modalBackdrop: {
    position: 'fixed',
    top: '62px',
    bottom: '58px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: '100%',
    maxWidth: '480px',
    backgroundColor: 'transparent',
    backdropFilter: 'none',
    pointerEvents: 'none', // Allows map panning, zooming, and tapping in the upper half
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    zIndex: 998,
    boxSizing: 'border-box',
    animation: 'rfFadeIn 0.18s ease-out',
  },
  // The sheet itself: touches bottom cleanly, rounded top corners only (PWA mobile standard)
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: '18px 18px 0 0',
    borderTop: '1px solid #E2E8F0',
    borderLeft: '1px solid #E2E8F0',
    borderRight: '1px solid #E2E8F0',
    boxShadow: '0 -10px 35px rgba(15, 23, 42, 0.22)',
    width: '100%',
    boxSizing: 'border-box',
    padding: '8px 14px 12px 14px',
    pointerEvents: 'auto', // Re-enable clicks and touches for all sheet buttons and controls
    animation: 'rfSlideUp 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
  },
  dragPill: {
    width: '36px',
    height: '4px',
    backgroundColor: '#CBD5E1',
    borderRadius: '2px',
    margin: '0 auto 8px auto',
  },
  headerRow: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '10px',
    marginBottom: '8px',
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    textAlign: 'left',
  },
  liveBeaconBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: '#FEE2E2',
    color: '#DC2626',
    fontSize: '0.62rem',
    fontWeight: '800',
    letterSpacing: '0.04em',
    padding: '2px 8px',
    borderRadius: '999px',
    marginBottom: '3px',
  },
  livePulseDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#DC2626',
    display: 'inline-block',
    animation: 'rfBeaconPulse 1.2s infinite ease-in-out',
  },
  issueTitle: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 2px 0',
    lineHeight: 1.25,
  },
  // Suggestion A: Itemized point-wise breakdown services card
  issuesCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: '10px',
    border: '1px solid #E2E8F0',
    padding: '6px 10px',
    marginBottom: '8px',
    boxSizing: 'border-box',
  },
  issuesCardHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '5px',
  },
  issuesCardLabel: {
    fontSize: '0.66rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  issuesListScroll: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    width: '100%',
  },
  issueItemRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '2px 0',
  },
  issueNumberBadge: {
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: '0.68rem',
    fontWeight: '800',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  issueItemText: {
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 1.25,
    wordBreak: 'break-word',
    flex: 1,
    minWidth: 0,
  },
  vehicleSubtitle: {
    fontSize: '0.74rem',
    color: '#64748B',
    fontWeight: '600',
    margin: 0,
  },
  plateTag: {
    color: '#0F172A',
    fontWeight: '700',
  },
  timerWrap: {
    position: 'relative',
    width: '44px',
    height: '44px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  timerTextWrap: {
    position: 'absolute',
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  timerNumber: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '0.95rem',
    fontWeight: '800',
    lineHeight: 1,
  },
  timerSec: {
    fontSize: '0.6rem',
    fontWeight: '700',
    color: '#64748B',
    marginLeft: '1px',
  },
  locationCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '7px 10px',
    marginBottom: '8px',
    textAlign: 'left',
  },
  locationInfo: {
    flex: 1,
    minWidth: 0,
  },
  distanceRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '3px',
    flexWrap: 'wrap',
  },
  distanceBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#E2E8F0',
    color: '#0F172A',
    padding: '2px 6px',
    borderRadius: '4px',
    fontSize: '0.68rem',
    fontWeight: '700',
  },
  landmarkText: {
    fontSize: '0.7rem',
    color: '#475569',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '180px',
  },
  addressRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '4px',
  },
  addressText: {
    margin: 0,
    fontSize: '0.73rem',
    color: '#0F172A',
    lineHeight: 1.3,
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    wordBreak: 'break-word',
  },
  thumbnailBtn: {
    position: 'relative',
    width: '52px',
    height: '52px',
    borderRadius: '7px',
    overflow: 'hidden',
    border: '1.5px solid #CBD5E1',
    flexShrink: 0,
    padding: 0,
    backgroundColor: '#0F172A',
    cursor: 'pointer',
    outline: 'none',
    transition: 'transform 0.15s ease, border-color 0.15s ease',
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  photoIndicatorBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    color: '#FFFFFF',
    fontSize: '8px',
    fontWeight: '700',
    textAlign: 'center',
    padding: '1px 0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Full-resolution vehicle photo inspection lightbox (independent overlay)
  lightboxBackdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999, // Above everything including Google Map & Navbars
    padding: '16px',
    boxSizing: 'border-box',
    pointerEvents: 'auto', // Explicitly captures all mouse and touch events
    animation: 'rfFadeIn 0.18s ease-out',
  },
  lightboxContent: {
    width: '100%',
    maxWidth: '460px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    maxHeight: '92vh',
    pointerEvents: 'auto', // Ensures buttons inside receive all clicks
    animation: 'rfSlideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
  },
  lightboxHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: '12px',
    padding: '10px 14px',
  },
  lightboxCategoryBadge: {
    display: 'inline-block',
    backgroundColor: '#334155',
    color: '#94A3B8',
    fontSize: '0.64rem',
    fontWeight: '800',
    padding: '2px 7px',
    borderRadius: '4px',
    marginBottom: '2px',
    letterSpacing: '0.04em',
  },
  lightboxTitle: {
    margin: 0,
    fontSize: '0.92rem',
    fontWeight: '700',
    color: '#F8FAFC',
    lineHeight: 1.25,
  },
  lightboxCloseBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    border: 'none',
    borderRadius: '50%',
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
  lightboxImageWrap: {
    width: '100%',
    borderRadius: '14px',
    overflow: 'hidden',
    backgroundColor: '#000000',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    maxHeight: '58vh',
    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)',
  },
  lightboxImage: {
    width: '100%',
    maxHeight: '56vh',
    objectFit: 'contain',
    display: 'block',
  },
  lightboxFooter: {
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    borderRadius: '12px',
    padding: '10px 14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
  },
  lightboxTimerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  lightboxTimerDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    flexShrink: 0,
  },
  lightboxTimerText: {
    fontSize: '0.75rem',
    color: '#CBD5E1',
  },
  lightboxReturnBtn: {
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    padding: '7px 12px',
    fontSize: '0.76rem',
    fontWeight: '700',
    cursor: 'pointer',
    flexShrink: 0,
  },
  payoutCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    border: '1px solid #DCFCE7',
    borderRadius: '10px',
    padding: '6px 10px',
    marginBottom: '8px',
  },
  payoutLabel: {
    fontSize: '0.68rem',
    fontWeight: '800',
    color: '#166534',
    display: 'block',
    letterSpacing: '0.03em',
  },
  payoutSub: {
    fontSize: '0.64rem',
    color: '#15803D',
    display: 'block',
    lineHeight: 1.25,
    marginTop: '1px',
  },
  payoutAmount: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#16A34A',
    display: 'flex',
    alignItems: 'center',
    marginLeft: '0.5rem',
    flexShrink: 0,
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  acceptButton: {
    width: '100%',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '10px',
    padding: '0.75rem',
    fontSize: '0.88rem',
    fontWeight: '700',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.18)',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  declineButton: {
    width: '100%',
    backgroundColor: 'transparent',
    color: '#64748B',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    padding: '0.45rem',
    fontSize: '0.78rem',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '5px 8px',
    backgroundColor: '#FEE2E2',
    color: '#B91C1C',
    borderRadius: '6px',
    fontSize: '0.72rem',
    fontWeight: '600',
    marginBottom: '6px',
    textAlign: 'left',
  },
  conflictBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '5px 8px',
    backgroundColor: '#FEF3C7',
    color: '#B45309',
    borderRadius: '6px',
    fontSize: '0.72rem',
    fontWeight: '600',
    marginBottom: '6px',
    textAlign: 'left',
  },
};
