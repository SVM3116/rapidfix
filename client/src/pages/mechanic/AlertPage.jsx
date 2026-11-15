/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/AlertPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is Stitch Screen 10 (Day 33 • Day 44) — 30-Second Emergency Breakdown Dispatch Alert.
 * When a stranded customer broadcasts a breakdown request within a 5km radius,
 * our WebSocket gateway and FCM push notification deliver an urgent alert to nearby
 * verified mechanics.
 *
 * DAY 44 NOTIFICATION-CLICK POLISH:
 * - Direct URL & Push Notification support: Reads `requestId` from URL params/query.
 * - Database-Authoritative: Fetches live dispatch details via `requestAPI.getRequestById`.
 * - Robust Status Handling:
 *   • Pending & offered: 30s countdown, vehicle photo, pickup spot, payout, Accept/Decline CTAs.
 *   • Already assigned to current mechanic: "Dispatch Already Assigned to You" + "Continue to Navigation".
 *   • Already claimed by other / completed / cancelled: Clear notification banner + "Return to Dashboard".
 * - Resilient Page Refresh & Deep-Linking: Zero blank screens or broken flows on reload.
 *
 * MULTI-DEVICE RESPONSIVENESS:
 * - Mobile: 48px+ touch targets, high-contrast, zero horizontal overflow.
 * - Tablet & Desktop: Centered elevated card with clear telemetry rows.
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { 
  AlertCircle, 
  MapPin, 
  IndianRupee, 
  Check, 
  X, 
  ShieldAlert, 
  Navigation, 
  ShieldCheck,
  Loader2,
  ArrowRight
} from 'lucide-react';
import { requestAPI } from '../../services/api';
import { joinRequestRoom } from '../../services/socket';
import { formatVehicleName } from '../../utils/vehicleUtils';
import { useAuth } from '../../context/AuthContext';
import SecureImage from '../../components/common/SecureImage';

export default function AlertPage() {
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const state = routerLocation.state || {};
  const queryId = searchParams.get('requestId') || searchParams.get('id');
  const requestId = paramId || queryId || state.requestId || state._id || null;

  const [fetchedRequest, setFetchedRequest] = useState(null);
  const [isLoading, setIsLoading] = useState(!state.vehicleSnapshot && !state.address && !!requestId);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [isClaimedByOther, setIsClaimedByOther] = useState(false);
  const [isAssignedToMe, setIsAssignedToMe] = useState(false);
  const [requestStatus, setRequestStatus] = useState(state.status || 'pending');

  // ── 1. Fetch live dispatch details if not pre-populated in router state ──────
  useEffect(() => {
    let isMounted = true;
    if (!requestId) {
      setIsLoading(false);
      setErrorMessage('No active dispatch identifier found in notification URL.');
      return;
    }

    // If fully pre-populated state is provided via React Router in-memory state, use it
    if (state.vehicleSnapshot || state.vehicle || state.address) {
      setIsLoading(false);
      if (state.status) setRequestStatus(state.status);
      return;
    }

    async function loadRequest() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await requestAPI.getRequestById(requestId);
        if (!isMounted) return;

        const reqData = res.request || res.data || res;
        setFetchedRequest(reqData);
        const status = reqData.status || 'pending';
        setRequestStatus(status);

        const currentUserId = String(user?._id || user?.id || '');
        const assignedMechId = String(reqData.mechanicId?._id || reqData.mechanicId || '');
        const assignedToMe = !!(assignedMechId && currentUserId && assignedMechId === currentUserId);
        setIsAssignedToMe(assignedToMe);

        if (status === 'accepted' && assignedToMe) {
          // Already accepted by this mechanic — route forward
        } else if (status !== 'pending') {
          setIsClaimedByOther(true);
          if (status === 'completed') {
            setErrorMessage('This roadside service request has already been completed.');
          } else if (status === 'cancelled') {
            setErrorMessage('This roadside request was cancelled by the customer or operations dispatch.');
          } else {
            setErrorMessage('This breakdown job was already claimed by another nearby partner or is no longer pending.');
          }
        }
      } catch (err) {
        if (!isMounted) return;
        const status = err.response?.status;
        if (status === 403) {
          setIsClaimedByOther(true);
          setErrorMessage('This breakdown job was already claimed by another partner or is no longer available.');
        } else if (status === 404) {
          setErrorMessage('Service request not found or expired.');
        } else {
          setErrorMessage(err.response?.data?.message || err.message || 'Unable to load dispatch details.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadRequest();

    return () => {
      isMounted = false;
    };
  }, [requestId]);

  // Extract normalized fields from fetched request or router state
  const activeData = fetchedRequest || state;
  const vehicle = activeData.vehicleSnapshot || activeData.vehicle || {};
  const vehicleModel = formatVehicleName(vehicle, activeData.vehicleModel || 'Vehicle in distress');
  const vehicleNumber = activeData.vehicleNumber || vehicle.registrationNo || activeData.registrationNo || 'Plate Not Provided';
  const vehiclePlatePhoto = activeData.vehiclePlatePhoto || vehicle.platePhoto || activeData.vehiclePhoto || null;
  const issueTitle = (activeData.serviceTitle || activeData.issueType || 'Emergency Breakdown').replace(/_/g, ' ').toUpperCase();
  const address = activeData.userLocation?.address || activeData.address || 'Roadside breakdown spot';
  const landmark = activeData.userLocation?.landmark || activeData.landmark || 'Near roadside breakdown point';
  const payoutDisplay = activeData.fare?.fareBreakdown?.laborCharge
    ? `₹${activeData.fare.fareBreakdown.laborCharge}`
    : (activeData.minimumPayout ? `₹${activeData.minimumPayout}` : (activeData.estimatedFare ? `₹${activeData.estimatedFare}` : '₹350'));

  // ── 2. Handle Decline / Timeout ──────────────────────────────────────────────
  const handleDecline = useCallback(async (reason = 'Partner declined from alert screen') => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    if (requestId) {
      try {
        await requestAPI.declineRequest(requestId, reason);
      } catch (err) {
        console.warn('[AlertPage] Decline sync note:', err.message);
      }
    }

    navigate('/mechanic/dashboard', { replace: true });
  }, [requestId, isSubmitting, navigate]);

  // ── 3. Handle 30s Countdown & Expiry ─────────────────────────────────────────
  useEffect(() => {
    if (isLoading || isClaimedByOther || isAssignedToMe || requestStatus !== 'pending') {
      return;
    }

    if (secondsLeft <= 0) {
      handleDecline('30-second response window expired');
      return;
    }
    const timer = setInterval(() => setSecondsLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, handleDecline, isLoading, isClaimedByOther, isAssignedToMe, requestStatus]);

  // ── 4. Handle Accept ─────────────────────────────────────────────────────────
  const handleAccept = async () => {
    if (isSubmitting) return;

    if (!requestId) {
      setErrorMessage('No active dispatch identifier found for this alert.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await requestAPI.acceptRequest(requestId);
      if (response && (response.success || response.request || response.data)) {
        try {
          await joinRequestRoom(requestId);
        } catch (roomErr) {
          console.warn('[AlertPage] Socket room join note:', roomErr);
        }

        navigate(`/mechanic/nav/${requestId}`, {
          state: {
            request: response.request || response.data || activeData,
          },
          replace: true,
        });
      } else {
        throw new Error(response?.message || 'Failed to claim dispatch assignment.');
      }
    } catch (err) {
      console.error('[AlertPage] Accept error:', err);
      const status = err.response?.status;
      const msg = err.response?.data?.message || err.message || 'Unable to accept dispatch.';

      if (status === 409) {
        setIsClaimedByOther(true);
        setErrorMessage('This breakdown job was already claimed by another nearby partner or is no longer pending.');
      } else {
        setErrorMessage(msg);
      }
      setIsSubmitting(false);
    }
  };

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.alertCard}>

          {/* Loading Skeleton View */}
          {isLoading ? (
            <div style={styles.loadingWrapper}>
              <Loader2 size={36} color="var(--primary, #0F172A)" style={{ animation: 'rfSpin 1s linear infinite' }} />
              <p style={styles.loadingText}>Fetching Live Roadside Dispatch Details...</p>
              <span style={styles.loadingSubtext}>Verifying eligibility with RapidFix Dispatch Network</span>
            </div>
          ) : (
            <>
              {/* Countdown Header Ring (Only for pending active jobs) */}
              {requestStatus === 'pending' && !isClaimedByOther && !isAssignedToMe && (
                <div style={{
                  ...styles.timerCircle,
                  borderColor: secondsLeft <= 10 ? '#DC2626' : 'var(--primary)',
                  backgroundColor: secondsLeft <= 10 ? '#FEE2E2' : 'var(--primary-soft)'
                }}>
                  <span style={{
                    ...styles.timerText,
                    color: secondsLeft <= 10 ? '#DC2626' : 'var(--primary)'
                  }}>{secondsLeft}s</span>
                </div>
              )}

              <h1 style={styles.title}>Emergency Breakdown Dispatch</h1>
              <p style={styles.subtitle}>
                {requestStatus === 'pending' && !isClaimedByOther && !isAssignedToMe
                  ? 'New customer request broadcasted to your device. Accept before the 30-second timer expires.'
                  : 'Roadside dispatch authorization and assignment status review.'}
              </p>

              {/* Conflict / Already Claimed / Error Banner */}
              {errorMessage && (
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: isClaimedByOther ? '#FEF3C7' : '#FEE2E2',
                  border: `1px solid ${isClaimedByOther ? '#FDE68A' : '#FECACA'}`,
                  marginBottom: '1rem',
                  textAlign: 'left'
                }}>
                  <AlertCircle size={18} color={isClaimedByOther ? '#D97706' : '#DC2626'} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: isClaimedByOther ? '#92400E' : '#991B1B' }}>
                      {isClaimedByOther ? 'Job No Longer Available' : 'Dispatch Action Notice'}
                    </p>
                    <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: isClaimedByOther ? '#B45309' : '#B91C1C' }}>
                      {errorMessage}
                    </p>
                  </div>
                </div>
              )}

              {/* Already Assigned to Current Mechanic Banner */}
              {isAssignedToMe && (
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  marginBottom: '1rem',
                  textAlign: 'left'
                }}>
                  <ShieldCheck size={18} color="#059669" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: '#065F46' }}>
                      Dispatch Assigned to You
                    </p>
                    <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#047857' }}>
                      You have already accepted this breakdown call. Continue to turn-by-turn navigation.
                    </p>
                  </div>
                </div>
              )}

              {/* Dispatch Snapshot Telemetry Box */}
              <div style={styles.jobCard}>
                <div style={styles.jobRow}>
                  <span style={styles.jobLabel}>Issue Category:</span>
                  <span style={styles.jobBadge}>{issueTitle}</span>
                </div>
                <div style={styles.jobRow}>
                  <span style={styles.jobLabel}>Vehicle & Plate:</span>
                  <span style={styles.jobVal}>{vehicleModel} ({vehicleNumber})</span>
                </div>

                {/* Vehicle Spotting Photo Preview */}
                {vehiclePlatePhoto && (
                  <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem', padding: '8px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <ShieldCheck size={14} color="#16A34A" />
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#0F172A' }}>Vehicle Spotting Photo Attached</span>
                    </div>
                    <SecureImage
                      src={vehiclePlatePhoto}
                      alt="Customer vehicle with plate"
                      style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '6px', display: 'block' }}
                      fallback={
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '110px',
                            backgroundColor: '#F1F5F9',
                            color: '#64748B',
                            fontSize: '0.78rem',
                            borderRadius: '6px',
                          }}
                        >
                          Vehicle photo preview unavailable
                        </div>
                      }
                    />
                  </div>
                )}

                <div style={styles.jobRow}>
                  <span style={styles.jobLabel}>Location:</span>
                  <span style={styles.jobVal}>{address}</span>
                </div>
                <div style={styles.jobRow}>
                  <span style={styles.jobLabel}>Landmark:</span>
                  <span style={styles.jobVal}>{landmark}</span>
                </div>
                <div style={styles.divider} />
                <div style={styles.payoutRow}>
                  <span style={styles.payoutLabel}>Guaranteed Minimum Payout:</span>
                  <span style={styles.payoutVal}>{payoutDisplay}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="responsive-button-group" style={styles.actions}>
                {isAssignedToMe ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/mechanic/nav/${requestId}`, { replace: true })}
                    style={{ ...styles.acceptButton, backgroundColor: '#0F172A' }}
                  >
                    <Navigation size={18} />
                    <span>Continue to Navigation & Route</span>
                    <ArrowRight size={16} />
                  </button>
                ) : isClaimedByOther || errorMessage ? (
                  <button
                    type="button"
                    onClick={() => navigate('/mechanic/dashboard', { replace: true })}
                    style={{ ...styles.acceptButton, backgroundColor: '#0F172A' }}
                  >
                    <span>Return to Dashboard</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleAccept}
                      disabled={isSubmitting}
                      style={{
                        ...styles.acceptButton,
                        opacity: isSubmitting ? 0.7 : 1,
                        cursor: isSubmitting ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={18} style={{ animation: 'rfSpin 1s linear infinite' }} />
                          <span>Claiming Job...</span>
                        </>
                      ) : (
                        <>
                          <Check size={20} />
                          <span>Accept Dispatch & Start Route</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecline('Partner clicked decline')}
                      disabled={isSubmitting}
                      style={{
                        ...styles.declineButton,
                        opacity: isSubmitting ? 0.7 : 1,
                        cursor: isSubmitting ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <X size={18} />
                      <span>Decline Job (Pass to Next)</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: {
    minHeight: 'calc(100vh - 70px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'clamp(1rem, 3vw, 2.5rem) 1rem',
    backgroundColor: 'var(--canvas, #F8FAFC)'
  },
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-2xl, 16px)',
    border: '1px solid var(--border, #E2E8F0)',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '580px',
    width: '100%',
    textAlign: 'center',
    boxShadow: 'var(--shadow-sheet, 0 8px 30px rgba(15, 23, 42, 0.08))'
  },
  loadingWrapper: {
    padding: '3rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.75rem',
  },
  loadingText: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.5rem 0 0.25rem',
  },
  loadingSubtext: {
    fontSize: '0.8rem',
    color: '#64748B',
  },
  timerCircle: {
    width: '68px',
    height: '68px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary-soft, #EEF2FF)',
    border: '3px solid var(--primary, #0F172A)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
  },
  timerText: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.4rem',
    fontWeight: '800',
    color: 'var(--primary, #0F172A)'
  },
  title: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 'clamp(1.25rem, 2.5vw, 1.6rem)',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: 'clamp(0.8rem, 1.8vw, 0.9rem)',
    color: '#64748B',
    marginBottom: '1.25rem',
    lineHeight: '1.5'
  },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl, 14px)',
    padding: 'clamp(1rem, 2.5vw, 1.25rem)',
    border: '1px solid var(--border, #E2E8F0)',
    boxShadow: 'var(--shadow-soft, 0 2px 6px rgba(15, 23, 42, 0.04))',
    textAlign: 'left',
    marginBottom: '1.5rem'
  },
  jobRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.85rem',
    marginBottom: '0.5rem',
    flexWrap: 'wrap',
    gap: '0.25rem'
  },
  jobLabel: {
    color: '#64748B',
    fontWeight: '500'
  },
  jobVal: {
    color: '#0F172A',
    fontWeight: '700',
    textAlign: 'right'
  },
  jobBadge: {
    color: 'var(--primary, #0F172A)',
    backgroundColor: 'var(--primary-soft, #F1F5F9)',
    border: '1px solid var(--border, #E2E8F0)',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    fontWeight: '800',
    fontSize: '0.75rem'
  },
  divider: {
    height: '1px',
    backgroundColor: 'var(--border, #E2E8F0)',
    margin: '0.75rem 0'
  },
  payoutRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  payoutLabel: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#0F172A'
  },
  payoutVal: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.35rem',
    color: '#059669',
    fontWeight: '800'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  acceptButton: {
    flex: 1.5,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.9rem',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.18)',
    cursor: 'pointer',
    border: 'none',
  },
  declineButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    minHeight: '48px',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#F8FAFC',
    color: '#475569',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: '12px',
    textDecoration: 'none',
    border: '1px solid var(--border, #E2E8F0)',
    cursor: 'pointer',
  }
};
