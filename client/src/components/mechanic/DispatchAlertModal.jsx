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
 *   • Custom MP3 Ringtone (alerttone.mp3) & Vibration Alert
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
  AlertTriangle,
  VolumeX
} from 'lucide-react';
import alertToneUrl from '../../../../alerttone.mp3';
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
  const [isAudioBlocked, setIsAudioBlocked] = useState(false);
  const audioInstanceRef = useRef(null);
  const vibrationIntervalRef = useRef(null);
  const activeDispatchIdRef = useRef(null);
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

  // ── 1. Custom MP3 Ringtone & Device Vibration Control ────────────────────────
  const stopAlert = React.useCallback(() => {
    if (audioInstanceRef.current) {
      try {
        audioInstanceRef.current.pause();
        audioInstanceRef.current.currentTime = 0;
      } catch {
        // Safe disposal
      }
      audioInstanceRef.current = null;
    }
    if (vibrationIntervalRef.current) {
      clearInterval(vibrationIntervalRef.current);
      vibrationIntervalRef.current = null;
    }
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
        navigator.vibrate(0);
      }
    } catch {
      // Degrade gracefully on unsupported hardware
    }
    setIsAudioBlocked(false);
  }, []);

  const startAlert = React.useCallback((currentId) => {
    // Duplicate event / StrictMode re-render protection: do not recreate if already playing for this requestId
    if (activeDispatchIdRef.current === currentId && audioInstanceRef.current) {
      return;
    }
    stopAlert();
    activeDispatchIdRef.current = currentId;

    // 1. Initialise and loop custom alerttone.mp3
    try {
      const audio = (typeof window !== 'undefined' && window.__rf_primed_audio)
        ? window.__rf_primed_audio
        : new Audio(alertToneUrl);
      audio.loop = true;
      audio.preload = 'auto';
      audio.currentTime = 0;
      audio.volume = 1;
      audioInstanceRef.current = audio;

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsAudioBlocked(false);
          })
          .catch((err) => {
            // Autoplay policy restriction (user interaction required)
            console.warn('[DispatchAlertModal] Audio autoplay deferred until user interaction:', err?.name || err);
            setIsAudioBlocked(true);
          });
      }
    } catch (audioErr) {
      console.warn('[DispatchAlertModal] Audio element creation error:', audioErr);
      setIsAudioBlocked(true);
    }

    // 2. Controlled device vibration pattern ([500ms on, 250ms off, 500ms on, 250ms off, 500ms on])
    const triggerVibration = () => {
      try {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
          navigator.vibrate([500, 250, 500, 250, 500]);
        }
      } catch {
        // Degrade safely on unsupported devices (e.g. iOS Safari)
      }
    };

    triggerVibration();
    vibrationIntervalRef.current = setInterval(triggerVibration, 3000);
  }, [stopAlert]);

  // Master Alert Lifecycle: Start on new valid dispatch, stop on unmount/dispatch cleared
  useEffect(() => {
    if (!requestId) {
      stopAlert();
      activeDispatchIdRef.current = null;
      return;
    }

    startAlert(requestId);

    return () => {
      stopAlert();
      activeDispatchIdRef.current = null;
    };
  }, [requestId, startAlert, stopAlert]);

  // User gesture interaction unlock handler for autoplay-blocked browsers
  const handleUserUnlock = () => {
    if (isAudioBlocked && audioInstanceRef.current) {
      audioInstanceRef.current
        .play()
        .then(() => {
          setIsAudioBlocked(false);
          if (typeof window !== 'undefined') {
            window.__rf_primed_audio = audioInstanceRef.current;
            window.__rf_audio_primed = true;
          }
        })
        .catch(() => {});
    }
  };

  // ── 2. 2-Minute (120s) Countdown Timer & Timeout Auto-Reassignment ───────────
  // Uses authoritative backend assignment timestamp (assignedAt):
  // 1. Authoritative backend ISO timestamp: dispatch.assignedAt
  // 2. Backend reconciliation via getRequestById if assignedAt is missing/invalid
  // 3. Run-scoped sessionStorage continuity cache for tab refresh/reconnect
  // 4. Strict expiry guard: missing/invalid timestamp NEVER grants fresh 120s
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isSubmittingRef = useRef(isSubmitting);
  isSubmittingRef.current = isSubmitting;
  const stopAlertRef = useRef(stopAlert);
  stopAlertRef.current = stopAlert;

  useEffect(() => {
    if (!requestId) return;

    let isEffectActive = true;
    const storageKey = `rf_dispatch_start_${requestId}`;

    const initializeTimerWithTimestamp = (authoritativeTimestamp) => {
      if (!isEffectActive) return null;

      const now = Date.now();
      let safeStartTime = authoritativeTimestamp;

      // Clock skew safety: if timestamp is slightly in future (within 3s), clamp to now
      if (safeStartTime > now && safeStartTime <= now + 3000) {
        safeStartTime = now;
      }

      // Future timestamp beyond 3s is invalid: do not allow it to extend the response window
      if (safeStartTime > now + 3000) {
        setActionError('Invalid dispatch assignment timestamp detected.');
        stopAlertRef.current?.();
        try {
          sessionStorage.removeItem(storageKey);
        } catch {}
        return null;
      }

      // Persist authoritative assignment start time in session storage for tab refresh continuity
      try {
        sessionStorage.setItem(storageKey, String(safeStartTime));
      } catch {}

      const targetEndTime = safeStartTime + 120 * 1000;
      const initialRemaining = Math.max(0, Math.min(120, Math.round((targetEndTime - now) / 1000)));

      setSecondsLeft(initialRemaining);
      timeoutTriggeredRef.current = false;

      // If assignment already reached 120s deadline before mounting, immediately trigger timeout
      if (initialRemaining <= 0) {
        timeoutTriggeredRef.current = true;
        try {
          sessionStorage.removeItem(storageKey);
        } catch {}
        stopAlertRef.current?.();
        activeDispatchIdRef.current = null;
        requestAPI.declineRequest(requestId, 'Timeout - Partner did not respond within 2 minutes').catch(() => {});
        onCloseRef.current?.();
        return null;
      }

      const intervalTimer = setInterval(() => {
        const remaining = Math.max(0, Math.round((targetEndTime - Date.now()) / 1000));
        setSecondsLeft(remaining);

        if (remaining <= 0) {
          clearInterval(intervalTimer);
          try {
            sessionStorage.removeItem(storageKey);
          } catch {}
          if (!timeoutTriggeredRef.current && !isSubmittingRef.current) {
            timeoutTriggeredRef.current = true;
            stopAlertRef.current?.();
            activeDispatchIdRef.current = null;
            requestAPI.declineRequest(requestId, 'Timeout - Partner did not respond within 2 minutes').catch(() => {});
            onCloseRef.current?.();
          }
        }
      }, 250);

      return intervalTimer;
    };

    // 1. Check primary authoritative server assignment timestamp: dispatch.assignedAt
    const rawAssignedAt = dispatch?.assignedAt;
    const parsedAssignedAt = rawAssignedAt ? new Date(rawAssignedAt).getTime() : NaN;

    if (!isNaN(parsedAssignedAt) && parsedAssignedAt > 0) {
      // Valid authoritative assignment timestamp present in dispatch payload
      // Protect against duplicate socket events resetting an active timer:
      // If session storage already recorded the authoritative start time for this active requestId, preserve it!
      let effectiveStartTime = parsedAssignedAt;
      try {
        const stored = sessionStorage.getItem(storageKey);
        if (stored) {
          const parsedStored = Number(stored);
          if (!isNaN(parsedStored) && parsedStored > 0 && parsedStored <= parsedAssignedAt) {
            effectiveStartTime = parsedStored;
          }
        }
      } catch {}

      const activeTimer = initializeTimerWithTimestamp(effectiveStartTime);
      return () => {
        isEffectActive = false;
        if (activeTimer) clearInterval(activeTimer);
      };
    }

    // 2. Continuity check: Did session storage cache a valid assignment timestamp from earlier in this session?
    let cachedTime = NaN;
    try {
      const stored = sessionStorage.getItem(storageKey);
      if (stored) {
        const parsed = Number(stored);
        if (!isNaN(parsed) && parsed > 0 && parsed <= Date.now()) {
          cachedTime = parsed;
        }
      }
    } catch {}

    // 3. If timestamp is missing or invalid: Reconcile with backend via requestAPI.getRequestById
    // Do NOT silently grant a fresh 120s window!
    let activeInterval = null;
    requestAPI.getRequestById(requestId)
      .then((res) => {
        if (!isEffectActive) return;
        const reqData = res.request || res.data || res;
        const serverStatus = reqData?.status;
        const serverAssignedAt = reqData?.assignedAt;
        const parsedServerTime = serverAssignedAt ? new Date(serverAssignedAt).getTime() : NaN;

        if (serverStatus && serverStatus !== 'pending') {
          // Assignment is no longer available
          setActionError(`This request is no longer available (status: '${serverStatus}').`);
          stopAlertRef.current?.();
          try {
            sessionStorage.removeItem(storageKey);
          } catch {}
          setTimeout(() => {
            if (isEffectActive) onCloseRef.current?.();
          }, 2000);
          return;
        }

        if (!isNaN(parsedServerTime) && parsedServerTime > 0) {
          activeInterval = initializeTimerWithTimestamp(parsedServerTime);
        } else if (!isNaN(cachedTime)) {
          activeInterval = initializeTimerWithTimestamp(cachedTime);
        } else {
          // Server could not provide a valid assignment timestamp; do NOT grant unearned 120s
          setActionError('Unable to verify authoritative dispatch assignment timestamp.');
          stopAlertRef.current?.();
          try {
            sessionStorage.removeItem(storageKey);
          } catch {}
        }
      })
      .catch((fetchErr) => {
        if (!isEffectActive) return;
        if (!isNaN(cachedTime)) {
          // If offline or network glitch during reload, use cached session timestamp as continuity aid
          activeInterval = initializeTimerWithTimestamp(cachedTime);
        } else {
          console.warn('[DispatchAlertModal] Server reconciliation failed:', fetchErr);
          setActionError('Unable to verify dispatch assignment status.');
          stopAlertRef.current?.();
        }
      });

    return () => {
      isEffectActive = false;
      if (activeInterval) clearInterval(activeInterval);
    };
  }, [requestId, dispatch?.assignedAt]);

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

    stopAlert();
    activeDispatchIdRef.current = null;
    try {
      sessionStorage.removeItem(`rf_dispatch_start_${requestId}`);
    } catch {}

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
      const is410 = err.response?.status === 410;
      if (is409) {
        setIsConflict(true);
        setActionError('This job was already claimed by another partner or cancelled.');
        setTimeout(() => {
          onClose();
        }, 2500);
      } else if (is410) {
        setIsConflict(true);
        setActionError('This dispatch assignment has expired (2-minute window exceeded).');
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

    stopAlert();
    activeDispatchIdRef.current = null;
    try {
      sessionStorage.removeItem(`rf_dispatch_start_${requestId}`);
    } catch {}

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
        <div
          style={styles.sheetContainer}
          role="dialog"
          aria-modal="true"
          aria-labelledby="dispatch-alert-title"
          onClick={isAudioBlocked ? handleUserUnlock : undefined}
        >
        
        {/* Drag Pill */}
        <div style={styles.dragPill} />

        {/* ─── 1. HEADER ROW: EMERGENCY BEACON & COUNTDOWN TIMER ───────────── */}
        <div style={styles.headerRow}>
          <div style={styles.headerLeft}>
            <div style={styles.liveBeaconBadge}>
              <span style={styles.livePulseDot} />
              <span>EMERGENCY DISPATCH</span>
            </div>
            {isAudioBlocked && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUserUnlock();
                }}
                style={styles.audioUnlockPill}
                aria-label="Tap to unmute emergency dispatch siren"
              >
                <VolumeX size={12} color="#DC2626" style={{ marginRight: '5px', flexShrink: 0 }} />
                <span>Audio paused by browser • Tap to unmute ringtone</span>
              </button>
            )}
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
  audioUnlockPill: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FEE2E2',
    borderRadius: '999px',
    padding: '2px 8px',
    color: '#DC2626',
    fontSize: '0.64rem',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '2px',
    marginBottom: '4px',
    width: 'fit-content',
    boxShadow: '0 1px 3px rgba(220, 38, 38, 0.1)',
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
