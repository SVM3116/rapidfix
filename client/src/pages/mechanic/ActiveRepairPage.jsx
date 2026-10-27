/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/ActiveRepairPage.jsx
 * ============================================================================
 *
 * RAPIDFIX HANDSHAKE PIN VERIFICATION & ACTIVE REPAIR STOPWATCH (STITCH SCREEN 12 • DAY 34)
 *
 * ZERO-TRUST ARRIVAL VERIFICATION & LIVE REPAIR METER:
 * 1. Physical 4-digit Handshake PIN verification keypad against authoritative MongoDB document.
 * 2. Server-side validation via PATCH /api/requests/:id/status ('in_progress') with zero bypasses.
 * 3. Live active repair stopwatch (HH:MM:SS) dynamically measuring elapsed labor duration.
 * 4. Consumable replacement parts & extra service adder modal with instant price calculation.
 * 5. Authoritative "Complete Repair & Finalize Bill" action transitioning request to 'completed'.
 * 6. Multi-device responsive design (Mobile roadside touch HUD & Tablet landscape split).
 * ============================================================================
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  Timer,
  Plus,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Package,
  ShieldCheck,
  AlertCircle,
  Phone,
  MessageSquare,
  Car,
  MapPin,
  Navigation,
  Wrench,
  Trash2,
  X,
  Loader2,
  FileText,
  Clock,
  Sparkles,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { requestAPI } from '../../services/api';
import {
  joinRequestRoom,
  leaveRequestRoom,
  subscribeToStatusUpdates,
  unsubscribeFromStatusUpdates,
  subscribeToPartApproval,
  unsubscribeFromPartApproval,
} from '../../services/socket';

/**
 * Formats elapsed seconds into HH:MM:SS string.
 */
const formatDuration = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
};

/**
 * Intelligently parse raw reverse-geocoded breakdown address into a structured landmark and locality hierarchy.
 * E.g. "Sharavathi Hostel, Visvesvaraya Technological University, Machhe, Machche, Karnataka 590018, India"
 * -> spot: "Sharavathi Hostel"
 * -> details: "Visvesvaraya Technological University, Machhe, Karnataka 590018, India"
 */
const parseBreakdownAddress = (rawAddress) => {
  if (!rawAddress || rawAddress === 'Breakdown Spot' || rawAddress === 'Current Location') {
    return {
      spot: rawAddress || 'Breakdown Spot',
      details: 'Location shared via GPS coordinates',
    };
  }

  const parts = rawAddress
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    return {
      spot: parts[0] || 'Breakdown Spot',
      details: '',
    };
  }

  // Spot is the primary landmark / building / hostel / street
  const spot = parts[0];

  // Clean consecutive duplicate or near-duplicate locality tokens (like "Machhe, Machche")
  const remaining = parts.slice(1);
  const deduped = [];
  for (let i = 0; i < remaining.length; i++) {
    const current = remaining[i];
    const prev = deduped[deduped.length - 1];
    if (prev) {
      const sa = current.toLowerCase().replace(/[^a-z0-9]/g, '');
      const sb = prev.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (sa === sb || (sa.length >= 4 && sb.length >= 4 && sa.startsWith(sb.slice(0, 4)) && Math.abs(sa.length - sb.length) <= 2)) {
        continue;
      }
    }
    deduped.push(current);
  }

  return {
    spot,
    details: deduped.join(', '),
  };
};

export default function ActiveRepairPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // ── State ──────────────────────────────────────────────────────────────────
  const [request, setRequest] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Phase 1: PIN Verification State
  const [pinInput, setPinInput] = useState('');
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);
  const [pinError, setPinError] = useState(null);
  const [pinSuccessBanner, setPinSuccessBanner] = useState(false);

  // Phase 2: Active Repair Stopwatch State
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Consumables & Extra Services State
  const [parts, setParts] = useState([]);
  const [showAddPartModal, setShowAddPartModal] = useState(false);
  const [customPartName, setCustomPartName] = useState('');
  const [customPartPrice, setCustomPartPrice] = useState('');
  const [isAddingPart, setIsAddingPart] = useState(false);
  const [addPartError, setAddPartError] = useState(null);

  // Complete Repair Action State
  const [isCompleting, setIsCompleting] = useState(false);
  const [completeError, setCompleteError] = useState(null);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);

  // ── Step 1: Load Authoritative Request from MongoDB ─────────────────────────
  const fetchRequest = useCallback(async () => {
    if (!id) {
      setLoadError('Missing request ID.');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await requestAPI.getRequestById(id);

      if (res && res.success && res.request) {
        const reqData = res.request;

        // Security Check: Verify mechanic assignment
        const assignedMechId = reqData.mechanicId?._id || reqData.mechanicId;
        const currentUserId = user?._id || user?.id;

        if (assignedMechId && currentUserId && String(assignedMechId) !== String(currentUserId)) {
          setLoadError('Unauthorized: You are not the assigned mechanic partner for this job.');
          setIsLoading(false);
          return;
        }

        setRequest(reqData);

        // Preload any existing parts if present in request ledger
        if (Array.isArray(reqData.consumableParts) && reqData.consumableParts.length > 0) {
          setParts(reqData.consumableParts);
        } else if (reqData.fare?.fareBreakdown?.partsCharge && parts.length === 0) {
          setParts([{ name: 'Recorded Consumables', price: reqData.fare.fareBreakdown.partsCharge, status: 'approved' }]);
        }
      } else {
        setLoadError('Service request not found.');
      }
    } catch (err) {
      console.warn('[ActiveRepairPage] Fetch error:', err);
      setLoadError(err.response?.data?.message || err.message || 'Failed to load booking details.');
    } finally {
      setIsLoading(false);
    }
  }, [id, user, parts.length]);

  useEffect(() => {
    fetchRequest();
  }, [fetchRequest]);

  // ── Step 2: Real-Time Status & Part Approval Subscription ──────────────────
  useEffect(() => {
    if (!id) return;

    // Join authorized room so real-time part approvals and status reach this client
    joinRequestRoom(id);

    const handleStatus = (eventData) => {
      if (String(eventData.requestId) === String(id)) {
        if (eventData.newStatus === 'cancelled') {
          alert('This service request was cancelled by the customer.');
          navigate('/mechanic/dashboard', { replace: true });
        } else if (eventData.newStatus === 'completed') {
          navigate(`/invoice/${id}`, { replace: true });
        }
      }
    };
    subscribeToStatusUpdates(handleStatus);

    const unsubscribeParts = subscribeToPartApproval({
      onResolved: (data) => {
        if (String(data.requestId) === String(id) && Array.isArray(data.parts)) {
          setParts(data.parts);
          if (data.fare) {
            setRequest((prev) => (prev ? { ...prev, fare: data.fare, consumableParts: data.parts } : prev));
          }
        }
      },
    });

    return () => {
      unsubscribeFromStatusUpdates(handleStatus);
      if (unsubscribeParts) unsubscribeParts();
      leaveRequestRoom(id);
    };
  }, [id, navigate]);

  // ── Determine Active Phase ──────────────────────────────────────────────────
  const isPinVerified = Boolean(
    request?.arrivalOtpVerified || request?.status === 'in_progress' || request?.status === 'completed'
  );

  // ── Step 3: Live Repair Stopwatch Timer ─────────────────────────────────────
  useEffect(() => {
    if (!isPinVerified) return;

    // Calculate initial offset from inProgressAt timestamp if available
    const startTime = request?.inProgressAt ? new Date(request.inProgressAt).getTime() : Date.now();
    const updateStopwatch = () => {
      const now = Date.now();
      const diffSecs = Math.max(0, Math.floor((now - startTime) / 1000));
      setElapsedSeconds(diffSecs);
    };

    updateStopwatch();
    const timer = setInterval(updateStopwatch, 1000);

    return () => clearInterval(timer);
  }, [isPinVerified, request?.inProgressAt]);

  // ── Step 4: Handle Physical Handshake PIN Submission ────────────────────────
  const handleVerifyPin = async (e) => {
    e.preventDefault();
    const cleanPin = pinInput.trim();

    if (cleanPin.length !== 4) {
      setPinError('Please enter the complete 4-digit arrival PIN.');
      return;
    }

    try {
      setIsVerifyingPin(true);
      setPinError(null);

      // Call authoritative backend endpoint
      const res = await requestAPI.updateStatus(id, 'in_progress', cleanPin);

      if (res && res.success) {
        setPinSuccessBanner(true);
        // Refresh request data to pull authoritative inProgressAt timestamp
        await fetchRequest();
      } else {
        setPinError(res?.message || 'Invalid arrival PIN. Please ask the vehicle owner.');
      }
    } catch (err) {
      console.warn('[ActiveRepairPage] PIN verification error:', err);
      setPinError(
        err.response?.data?.message || 'Invalid arrival PIN. Please check the code with the customer and try again.'
      );
    } finally {
      setIsVerifyingPin(false);
    }
  };

  // ── Step 5: Consumables & Extra Services Management (Customer Approval) ───
  const handleAddCustomPart = async (e) => {
    e.preventDefault();
    if (!customPartName.trim() || isAddingPart) return;
    const priceNum = Math.max(0, parseFloat(customPartPrice) || 0);
    if (priceNum <= 0) return;

    try {
      setIsAddingPart(true);
      setAddPartError(null);
      const res = await requestAPI.addConsumablePart(id, {
        name: customPartName.trim(),
        price: priceNum,
      });

      if (res && res.success && Array.isArray(res.parts)) {
        setParts(res.parts);
        setCustomPartName('');
        setCustomPartPrice('');
        setShowAddPartModal(false);
      } else {
        setAddPartError(res?.message || 'Failed to add consumable part.');
      }
    } catch (err) {
      console.warn('[ActiveRepairPage] Add part error:', err);
      setAddPartError(err.response?.data?.message || err.message || 'Server rejected part request.');
    } finally {
      setIsAddingPart(false);
    }
  };

  const handleRemovePart = (partId) => {
    setParts((prev) => prev.filter((p) => (p._id || p.id) !== partId));
  };

  // ── Fare & Calculation Engine (Customer Billing + Partner Commission) ───────
  const baseLaborCharge = Number(
    request?.fare?.fareBreakdown?.laborCharge ??
    request?.fare?.estimatedFare ??
    request?.fare?.baseLabor ??
    299
  );

  const approvedParts = parts.filter((p) => p.status === 'approved');
  const approvedPartsSubtotal = approvedParts.reduce((sum, p) => sum + Number(p.price || 0), 0);

  // 1. Gross Work Subtotal = Base Labor + Approved Extra Consumables
  const grossWorkSubtotal = baseLaborCharge + approvedPartsSubtotal;

  // 2. Customer platform fee based on vehicle tier (7% Bike, 8% Scooter, 10% Car, 12% SUV) applied to Gross Subtotal
  const platformFeeRate = request?.fare?.fareBreakdown?.platformFeeRate || 0.1;
  const platformFee = Math.round(grossWorkSubtotal * platformFeeRate);

  // 3. Taxable Amount = Gross Subtotal + Platform Fee
  const taxableAmount = grossWorkSubtotal + platformFee;

  // 4. Statutory 18% GST on Total Taxable Amount
  const gstAmount = Math.round(taxableAmount * 0.18);

  // 5. Total to Collect from Customer = Taxable Amount + GST
  const totalAmountToCollect = taxableAmount + gstAmount;

  // 6. Mechanic Partner 15% Platform Commission applied to WHOLE Gross Revenue (Base Labor + Approved Extras)
  const mechanicCommissionRate = 0.15;
  const mechanicCommission = Math.round(grossWorkSubtotal * mechanicCommissionRate);
  const netPartnerPayout = grossWorkSubtotal - mechanicCommission;

  // 7. Extra Parts Pending Approval Check
  const hasPendingParts = parts.some((p) => p.status === 'pending');
  const pendingPartsCount = parts.filter((p) => p.status === 'pending').length;

  // ── Step 6: Complete Job Action ─────────────────────────────────────────────
  const handleCompleteJob = async () => {
    if (isCompleting) return;

    try {
      setIsCompleting(true);
      setCompleteError(null);

      const res = await requestAPI.updateStatus(id, 'completed', null, {
        laborCharge: baseLaborCharge,
        partsCharge: approvedPartsSubtotal,
        finalFare: totalAmountToCollect,
      });

      if (res && res.success) {
        // Handoff to Statutory Tax Invoice Dossier / Earnings view
        navigate(`/invoice/${id}`, { replace: true });
      } else {
        setCompleteError(res?.message || 'Failed to complete job. Please try again.');
      }
    } catch (err) {
      console.warn('[ActiveRepairPage] Complete job error:', err);
      setCompleteError(err.response?.data?.message || err.message || 'Server rejected job completion.');
    } finally {
      setIsCompleting(false);
      setShowCompleteConfirm(false);
    }
  };

  // ── Customer & Incident Metadata ────────────────────────────────────────────
  const customerName = request?.userId?.name || request?.userName || 'Customer';
  const customerPhone =
    request?.userId?.phone ||
    request?.userId?.phoneNumber ||
    request?.contactNumber ||
    request?.phone ||
    '';
  const vehicle = request?.vehicleSnapshot || request?.vehicle || {};
  const vehicleMakeModel = `${vehicle.make || ''} ${vehicle.model || ''}`.trim() || 'Customer Vehicle';
  const vehiclePlate = vehicle.registrationNo || vehicle.licensePlate || vehicle.registrationNumber || '';
  const vehicleCategory = (vehicle.vehicleCategory || vehicle.category || 'Vehicle').toUpperCase();
  const vehicleColor = vehicle.color || '';
  const vehicleFuel = vehicle.fuelType ? vehicle.fuelType.toUpperCase() : '';
  const issueLabel = (request?.issueType || 'Roadside Repair').replace(/_/g, ' ').toUpperCase();
  const breakdownAddress = request?.userLocation?.address || request?.location?.address || 'Breakdown Spot';

  const parsedLocation = useMemo(() => {
    return parseBreakdownAddress(breakdownAddress);
  }, [breakdownAddress]);

  const coords =
    request?.userLocation?.coordinates ||
    request?.location?.coordinates ||
    (request?.userLocation?.lat && request?.userLocation?.lng
      ? [request.userLocation.lng, request.userLocation.lat]
      : null);

  const googleMapsUrl = useMemo(() => {
    if (Array.isArray(coords) && coords.length === 2 && coords[0] && coords[1]) {
      return `https://www.google.com/maps/search/?api=1&query=${coords[1]},${coords[0]}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(breakdownAddress)}`;
  }, [coords, breakdownAddress]);

  const handleCallCustomer = () => {
    if (!customerPhone) {
      alert('Customer phone number is not available on this booking.');
      return;
    }
    window.location.href = `tel:${customerPhone.replace(/\s+/g, '')}`;
  };

  // ── Loading & Error Skeletons ───────────────────────────────────────────────
  if (isLoading) {
    return (
      <div style={styles.loadingContainer}>
        <Loader2 size={36} color="var(--primary)" style={{ animation: 'spin 1s linear infinite' }} />
        <h3 style={styles.loadingTitle}>Connecting to Active Repair Session…</h3>
        <p style={styles.loadingSubtitle}>Verifying vehicle assignment, arrival status, and labor rate cards.</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div style={styles.errorContainer}>
        <div style={styles.errorCard}>
          <AlertCircle size={40} color="#DC2626" />
          <h2 style={styles.errorTitle}>Session Unavailable</h2>
          <p style={styles.errorDesc}>{loadError}</p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
            <button onClick={fetchRequest} style={styles.retryBtn}>
              Retry Connection
            </button>
            <Link to="/mechanic/dashboard" style={styles.exitBtn}>
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.pageWrapper}>
      {/* ── 1. Top Navigation Bar & Job Status (Matches NavigationPage) ────────── */}
      <header style={styles.navHeader}>
        <div style={styles.headerRow}>
          <Link to={`/mechanic/nav/${id}`} style={styles.backButton} title="Back to Route HUD">
            <ArrowLeft size={18} />
          </Link>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={styles.headerCustomerName}>{customerName}</h2>
          </div>

          {/* Quick Call & Message Actions */}
          <div style={styles.headerActions}>
            <button
              type="button"
              onClick={handleCallCustomer}
              style={styles.callCircleBtn}
              title={customerPhone ? `Call ${customerName}` : 'Call Customer'}
            >
              <Phone size={17} color="#0F172A" />
            </button>
            {customerPhone ? (
              <a
                href={`sms:${customerPhone.replace(/\s+/g, '')}?body=${encodeURIComponent(`Hi ${customerName}, I'm currently working on your vehicle repair.`)}`}
                style={styles.smsCircleBtn}
                title="Send SMS"
              >
                <MessageSquare size={17} color="#0F172A" />
              </a>
            ) : null}
          </div>
        </div>
      </header>

      {/* ── 2. Active Repair Workspace (Option B: Clean Workspace) ──────────────── */}

      {/* ── 3. Customer Vehicle & Spot Details Card ─────────────────────────── */}
      <div style={styles.incidentCard}>
        <div style={styles.incidentHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Car size={16} color="#0F172A" />
            <span style={styles.incidentHeaderTitle}>CUSTOMER VEHICLE DETAILS</span>
          </div>
          <span style={styles.vehicleCategoryPill}>{vehicleCategory}</span>
        </div>

        <div style={styles.incidentBody}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h3 style={styles.vehicleTitle}>{vehicleMakeModel}</h3>
            {vehiclePlate && (
              <span style={styles.plateTag}>{vehiclePlate}</span>
            )}
          </div>
          {(vehicleFuel || vehicleColor) && (
            <p style={styles.vehicleSubDetail}>
              {[vehicleFuel, vehicleColor].filter(Boolean).join(' • ')}
            </p>
          )}
        </div>

        {/* ── Professional Breakdown Location Detail Block ── */}
        <div style={styles.locationBlock}>
          <div style={styles.locationHeaderRow}>
            <div style={styles.locationEyebrowWrap}>
              <span style={styles.locationPulseDot} />
              <span style={styles.locationEyebrow}>BREAKDOWN LOCATION</span>
            </div>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.mapActionLink}
              title="Open location in Google Maps"
            >
              <Navigation size={12} color="#0F172A" />
              <span>Open Maps</span>
            </a>
          </div>

          <div style={styles.locationBodyRow}>
            <div style={styles.locationIconBadge}>
              <MapPin size={17} color="#0F172A" />
            </div>
            <div style={styles.locationTextColumn}>
              <h4 style={styles.locationSpotHeading}>{parsedLocation.spot}</h4>
              {parsedLocation.details ? (
                <p style={styles.locationSubAddress}>{parsedLocation.details}</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* ── PHASE 1: Physical Handshake PIN Verification Keypad ─────────────── */}
      {!isPinVerified ? (
        <div style={styles.pinSectionCard}>
          <div style={styles.pinHeader}>
            <div style={styles.pinIconWrap}>
              <KeyRound size={26} color="#D97706" />
            </div>
            <div>
              <h3 style={styles.pinCardTitle}>Enter Customer's 4-Digit PIN</h3>
              <p style={styles.pinCardSubtitle}>
                Ask the vehicle owner for the secret Arrival PIN displayed on their live tracking screen.
              </p>
            </div>
          </div>

          <form onSubmit={handleVerifyPin} style={styles.pinForm}>
            <label style={styles.pinInputLabel}>4-DIGIT ARRIVAL PIN:</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              placeholder="••••"
              value={pinInput}
              onChange={(e) => {
                setPinError(null);
                setPinInput(e.target.value.replace(/\D/g, ''));
              }}
              style={{
                ...styles.pinInputField,
                borderColor: pinError ? '#DC2626' : '#E2E8F0',
              }}
              autoFocus
            />

            {/* Error Message */}
            {pinError && (
              <div style={styles.pinErrorBox}>
                <AlertCircle size={15} color="#DC2626" style={{ flexShrink: 0 }} />
                <span>{pinError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isVerifyingPin || pinInput.length !== 4}
              style={{
                ...styles.verifySubmitBtn,
                opacity: pinInput.length === 4 && !isVerifyingPin ? 1 : 0.6,
                cursor: pinInput.length === 4 && !isVerifyingPin ? 'pointer' : 'not-allowed',
              }}
            >
              {isVerifyingPin ? (
                <>
                  <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                  Verifying Cryptographic Handshake…
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  Verify Handshake PIN & Start Job
                </>
              )}
            </button>
          </form>

          <div style={styles.securityDisclaimer}>
            <ShieldCheck size={13} color="#D97706" style={{ flexShrink: 0 }} />
            <span>Zero-Trust Protocol: Labor timer and billing unlock strictly after authenticated PIN match.</span>
          </div>
        </div>
      ) : (
        /* ── PHASE 2: Active Repair Dashboard (Stopwatch & Parts Ledger) ────── */
        <div style={styles.activeJobContainer}>
          {/* Active Labor Stopwatch Card */}
          <div style={styles.stopwatchCard}>
            <div style={styles.stopwatchHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Timer size={18} color="#0F172A" />
                <span style={styles.stopwatchTitle}>ACTIVE LABOR DURATION</span>
              </div>
            </div>
            <p style={styles.stopwatchClock}>{formatDuration(elapsedSeconds)}</p>
            <p style={styles.stopwatchDesc}>
              Elapsed roadside time tracked in real-time for transparent, audited billing.
            </p>
          </div>

          {/* Extra Consumables & Parts Ledger Card */}
          <div style={styles.consumablesCard}>
            <div style={styles.consumablesHeaderRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={18} color="#0F172A" />
                <div>
                  <h4 style={styles.consumablesTitle}>Consumables & Extra Services</h4>
                  <p style={styles.consumablesSub}>Parts used during repair (puncture strips, fluid, valves)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPartModal(true)}
                style={styles.addPartBtn}
              >
                <Plus size={14} /> <span>Add Part</span>
              </button>
            </div>

            {/* Parts List */}
            {parts.length === 0 ? (
              <div style={styles.emptyPartsPlaceholder}>
                <span>No extra parts added yet. Standard base service fee applies.</span>
              </div>
            ) : (
              <div style={styles.partsList}>
                {parts.map((part, idx) => {
                  const partKey = part._id || part.id || idx;
                  const isApproved = part.status === 'approved';
                  const isRejected = part.status === 'rejected';
                  const isPending = !isApproved && !isRejected;

                  return (
                    <div key={partKey} style={styles.partItemRow}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={styles.partItemName}>{part.name}</span>
                          {isPending && (
                            <span style={styles.badgePending}>⏳ Awaiting Approval</span>
                          )}
                          {isApproved && (
                            <span style={styles.badgeApproved}>✓ Approved</span>
                          )}
                          {isRejected && (
                            <span style={styles.badgeRejected}>✕ Declined</span>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{
                          ...styles.partItemPrice,
                          textDecoration: isRejected ? 'line-through' : 'none',
                          color: isRejected ? '#94A3B8' : '#0F172A',
                        }}>
                          +₹{part.price}
                        </span>
                        {isPending && (
                          <button
                            type="button"
                            onClick={() => handleRemovePart(partKey)}
                            style={styles.deletePartBtn}
                            title="Cancel Part"
                          >
                            <Trash2 size={14} color="#EF4444" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Real-Time Billing Breakdown & Partner Payout Matrix */}
          <div style={styles.billMatrixCard}>
            <h4 style={styles.billMatrixTitle}>Projected Invoice & Settlement Breakdown</h4>
            
            {/* Customer Collection Details */}
            <div style={styles.billSectionHeader}>
              <span>CUSTOMER INVOICE TO COLLECT</span>
              <span style={styles.billSectionTag}>Vehicle Tier: {Math.round(platformFeeRate * 100)}%</span>
            </div>
            <div style={styles.billRow}>
              <span>Base Roadside Labor Fee:</span>
              <span>₹{baseLaborCharge}</span>
            </div>
            <div style={styles.billRow}>
              <span>Approved Consumables / Parts:</span>
              <span>₹{approvedPartsSubtotal}</span>
            </div>
            <div style={styles.billRow}>
              <span>Gross Work Subtotal:</span>
              <span style={{ fontWeight: '700', color: '#0F172A' }}>₹{grossWorkSubtotal}</span>
            </div>
            <div style={styles.billRow}>
              <span>Platform Tech Fee ({Math.round(platformFeeRate * 100)}% on Gross):</span>
              <span>₹{platformFee}</span>
            </div>
            <div style={styles.billRow}>
              <span>Statutory GST (18% on Taxable Total):</span>
              <span>₹{gstAmount}</span>
            </div>
            <div style={styles.billDivider} />
            <div style={styles.billTotalRow}>
              <span>Total to Collect from Customer:</span>
              <span style={{ color: '#0F172A', fontWeight: '800' }}>₹{totalAmountToCollect}</span>
            </div>

            {/* Mechanic Net Take-Home Earnings (15% Commission on Whole Revenue) */}
            <div style={{ ...styles.billSectionHeader, marginTop: '1.25rem' }}>
              <span>MECHANIC PARTNER NET PAYOUT</span>
              <span style={styles.payoutTag}>15% RapidFix Commission</span>
            </div>
            <div style={styles.billRow}>
              <span>Base Labor Earned:</span>
              <span>₹{baseLaborCharge}</span>
            </div>
            <div style={styles.billRow}>
              <span>Approved Consumables:</span>
              <span>+₹{approvedPartsSubtotal}</span>
            </div>
            <div style={styles.billRow}>
              <span>Mechanic Gross Revenue:</span>
              <span style={{ fontWeight: '700', color: '#0F172A' }}>₹{grossWorkSubtotal}</span>
            </div>
            <div style={styles.billRow}>
              <span>RapidFix Partner Commission (15% on Gross):</span>
              <span style={{ color: '#DC2626' }}>-₹{mechanicCommission}</span>
            </div>
            <div style={styles.billDivider} />
            <div style={styles.billTotalRow}>
              <span style={{ color: '#0F172A', fontWeight: '800' }}>Net Partner Take-Home:</span>
              <span style={{ color: '#0F172A', fontSize: '1.15rem', fontWeight: '800' }}>₹{netPartnerPayout}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Error Banner for Complete Action ──────────────────────────────────── */}
      {completeError && (
        <div style={styles.alertError}>
          <AlertCircle size={16} color="#DC2626" />
          <span>{completeError}</span>
        </div>
      )}

      {/* ── Add Part / Consumable Modal (Clean, No Quick Catalog) ───────────── */}
      {showAddPartModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <h3 style={styles.modalTitle}>Add Consumable Part</h3>
                <p style={styles.modalSubtitle}>
                  Enter part details. Customer approval will be requested instantly.
                </p>
              </div>
              <button onClick={() => setShowAddPartModal(false)} style={styles.modalCloseBtn}>
                <X size={18} />
              </button>
            </div>

            {addPartError && (
              <div style={styles.alertError}>
                <AlertCircle size={16} color="#DC2626" />
                <span>{addPartError}</span>
              </div>
            )}

            <form onSubmit={handleAddCustomPart} style={styles.customPartForm}>
              <label style={styles.inputLabel}>PART / MATERIAL DESCRIPTION</label>
              <input
                type="text"
                placeholder="e.g. 1L 20W40 Oil, Clutch Cable, Tubeless Strip"
                value={customPartName}
                onChange={(e) => setCustomPartName(e.target.value)}
                style={styles.customInputText}
                autoFocus
              />
              <label style={{ ...styles.inputLabel, marginTop: '8px' }}>PRICE IN ₹</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="number"
                  placeholder="Price in ₹ (e.g. 350)"
                  min="1"
                  value={customPartPrice}
                  onChange={(e) => setCustomPartPrice(e.target.value)}
                  style={styles.customInputPrice}
                />
                <button
                  type="submit"
                  disabled={!customPartName.trim() || !customPartPrice || isAddingPart}
                  style={{
                    ...styles.addCustomBtn,
                    opacity: !customPartName.trim() || !customPartPrice || isAddingPart ? 0.6 : 1,
                  }}
                >
                  {isAddingPart ? 'Sending…' : 'Request Approval →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Complete Job Confirmation Dialog ─────────────────────────────────── */}
      {showCompleteConfirm && (
        <div style={styles.modalOverlay}>
          <div style={styles.confirmModalCard}>
            <CheckCircle2 size={36} color="#16A34A" />
            <h3 style={styles.confirmModalTitle}>Finish & Finalize Repair?</h3>
            <p style={styles.confirmModalSubtitle}>
              Confirm that the vehicle repair is fully complete. An official IRDAI & GST compliant tax invoice of{' '}
              <strong>₹{totalAmountToCollect}</strong> will be generated.
            </p>
            <div style={{ display: 'flex', gap: '8px', marginTop: '1rem', width: '100%' }}>
              <button
                onClick={handleCompleteJob}
                disabled={isCompleting}
                style={styles.confirmFinalizeBtn}
              >
                {isCompleting ? 'Finalizing Invoice…' : 'Yes, Complete Repair'}
              </button>
              <button
                onClick={() => setShowCompleteConfirm(false)}
                style={styles.confirmCancelBtn}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bottom Sticky Action Footer ──────────────────────────────────────── */}
      <div style={styles.bottomStickyBar}>
        {isPinVerified ? (
          <>
            {hasPendingParts && (
              <div style={styles.pendingPartsLockBanner}>
                <Lock size={14} color="#64748B" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Customer Consent Required:</strong> {pendingPartsCount} extra part awaiting customer approval. Customer must Approve or Decline before you can complete the repair.
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                if (hasPendingParts) return;
                setShowCompleteConfirm(true);
              }}
              disabled={isCompleting || hasPendingParts}
              style={{
                ...styles.completeMainBtn,
                ...(hasPendingParts ? styles.completeMainBtnBlocked : {}),
              }}
              title={
                hasPendingParts
                  ? 'Resolve pending customer approval before completing repair'
                  : 'Complete Repair & Finalize Bill'
              }
            >
              {hasPendingParts ? (
                <>
                  <Lock size={18} style={{ flexShrink: 0 }} />
                  <span>Waiting for Customer Approval ({pendingPartsCount} Pending)</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={19} style={{ flexShrink: 0 }} />
                  <span>Complete Repair & Finalize Bill</span>
                  <ArrowRight size={18} style={{ flexShrink: 0 }} />
                </>
              )}
            </button>
          </>
        ) : (
          <Link to={`/mechanic/nav/${id}`} style={styles.backToNavBtn}>
            <ArrowLeft size={16} />
            <span>Return to Driving Navigation</span>
          </Link>
        )}
      </div>
    </div>
  );
}

// ── Styles (Matching RapidFix Midnight Slate & Emerald Theme) ────────────────
const styles = {
  pageWrapper: {
    width: '100%',
    maxWidth: '100%',
    margin: '0 auto',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--canvas, #F8FAFC)',
    paddingBottom: '105px',
    boxSizing: 'border-box',
    overflowX: 'hidden',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '75vh',
    padding: '2rem',
    textAlign: 'center',
  },
  loadingTitle: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.15rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '1rem 0 0.25rem',
  },
  loadingSubtitle: {
    fontSize: '0.85rem',
    color: '#64748B',
    maxWidth: '320px',
  },
  errorContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '75vh',
    padding: '1.5rem',
  },
  errorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.75rem',
    textAlign: 'center',
    maxWidth: '420px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
  },
  errorTitle: {
    fontSize: '1.2rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.75rem 0 0.5rem',
  },
  errorDesc: {
    fontSize: '0.875rem',
    color: '#64748B',
    lineHeight: '1.5',
  },
  retryBtn: {
    flex: 1,
    padding: '0.75rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderRadius: '10px',
    fontWeight: '700',
    fontSize: '0.875rem',
    border: 'none',
    cursor: 'pointer',
  },
  exitBtn: {
    flex: 1,
    padding: '0.75rem',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    borderRadius: '10px',
    fontWeight: '600',
    fontSize: '0.875rem',
    textDecoration: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navHeader: {
    backgroundColor: '#FFFFFF',
    borderBottom: '1px solid #E2E8F0',
    padding: '0.65rem 0.75rem',
    position: 'sticky',
    top: 0,
    zIndex: 40,
    width: '100%',
    boxSizing: 'border-box',
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    width: '100%',
    boxSizing: 'border-box',
  },
  backButton: {
    width: '34px',
    height: '34px',
    borderRadius: '10px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#0F172A',
    textDecoration: 'none',
    flexShrink: 0,
  },
  badgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexWrap: 'wrap',
  },
  incidentBadge: {
    fontSize: '0.625rem',
    fontWeight: '800',
    color: '#334155',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    padding: '0.12rem 0.45rem',
    borderRadius: '999px',
    letterSpacing: '0.04em',
    maxWidth: '140px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  liveMeterBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.625rem',
    fontWeight: '700',
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    padding: '0.12rem 0.45rem',
    borderRadius: '999px',
    border: '1px solid #BBF7D0',
  },
  liveMeterDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#16A34A',
  },
  headerCustomerName: {
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    fontSize: '0.92rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.15rem 0 0',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0,
  },
  callCircleBtn: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
    flexShrink: 0,
  },
  smsCircleBtn: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textDecoration: 'none',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
    flexShrink: 0,
  },
  verifiedTopNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#DCFCE7',
    borderBottom: '1px solid #86EFAC',
    padding: '0.55rem 0.75rem',
    color: '#15803D',
    width: '100%',
    boxSizing: 'border-box',
  },
  verifiedTopNoticeText: {
    fontSize: '0.68rem',
    fontWeight: '800',
    letterSpacing: '0.02em',
    lineHeight: '1.25',
    flex: 1,
    minWidth: 0,
    wordBreak: 'break-word',
  },
  incidentCard: {
    backgroundColor: '#FFFFFF',
    margin: '0.75rem 0.75rem 0',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
    boxSizing: 'border-box',
  },
  incidentHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.6rem 0.75rem',
    backgroundColor: '#F8FAFC',
    borderBottom: '1px solid #E2E8F0',
    gap: '6px',
    boxSizing: 'border-box',
  },
  incidentHeaderTitle: {
    fontSize: '0.68rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '0.04em',
  },
  vehicleCategoryPill: {
    fontSize: '0.625rem',
    fontWeight: '800',
    color: '#334155',
    backgroundColor: '#F1F5F9',
    padding: '0.12rem 0.45rem',
    borderRadius: '999px',
    border: '1px solid #E2E8F0',
    flexShrink: 0,
  },
  incidentBody: {
    padding: '0.75rem',
    boxSizing: 'border-box',
  },
  vehicleTitle: {
    fontSize: '0.92rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  plateTag: {
    fontSize: '0.675rem',
    fontWeight: '800',
    color: '#0F172A',
    backgroundColor: '#FEF08A',
    border: '1px solid #FACC15',
    padding: '0.12rem 0.45rem',
    borderRadius: '4px',
    letterSpacing: '0.05em',
    fontFamily: 'monospace',
  },
  vehicleSubDetail: {
    fontSize: '0.72rem',
    color: '#64748B',
    margin: '0.2rem 0 0',
    fontWeight: '600',
  },
  locationBlock: {
    backgroundColor: '#F8FAFC',
    borderTop: '1px solid #E2E8F0',
    padding: '0.75rem 0.85rem',
    borderBottomLeftRadius: '16px',
    borderBottomRightRadius: '16px',
    boxSizing: 'border-box',
  },
  locationHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.45rem',
  },
  locationEyebrowWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  locationPulseDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#64748B',
    boxShadow: '0 0 0 2px rgba(100, 116, 139, 0.2)',
  },
  locationEyebrow: {
    fontSize: '0.625rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.06em',
  },
  mapActionLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.675rem',
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '0.2rem 0.45rem',
    textDecoration: 'none',
    cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
    transition: 'background-color 0.15s ease',
  },
  locationBodyRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
  },
  locationIconBadge: {
    width: '34px',
    height: '34px',
    borderRadius: '10px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  },
  locationTextColumn: {
    flex: 1,
    minWidth: 0,
  },
  locationSpotHeading: {
    fontSize: '0.875rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
    lineHeight: '1.25',
    wordBreak: 'break-word',
  },
  locationSubAddress: {
    fontSize: '0.725rem',
    color: '#64748B',
    margin: '0.2rem 0 0',
    lineHeight: '1.35',
    wordBreak: 'break-word',
  },
  pinSectionCard: {
    backgroundColor: '#FFFFFF',
    margin: '1rem 1rem 0',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.25rem',
    boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
  },
  pinHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    marginBottom: '1.25rem',
  },
  pinIconWrap: {
    width: '46px',
    height: '46px',
    borderRadius: '14px',
    backgroundColor: '#FEF3C7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pinCardTitle: {
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  pinCardSubtitle: {
    fontSize: '0.8rem',
    color: '#64748B',
    margin: '0.25rem 0 0',
    lineHeight: '1.4',
  },
  pinForm: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  pinInputLabel: {
    fontSize: '0.7rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.05em',
    marginBottom: '0.5rem',
  },
  pinInputField: {
    width: '200px',
    fontSize: '2rem',
    fontWeight: '800',
    letterSpacing: '0.5rem',
    textAlign: 'center',
    padding: '0.75rem',
    borderRadius: '12px',
    border: '2px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    outline: 'none',
    fontFamily: 'monospace',
    marginBottom: '1rem',
  },
  pinErrorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '8px',
    padding: '0.5rem 0.75rem',
    color: '#DC2626',
    fontSize: '0.775rem',
    marginBottom: '1rem',
    width: '100%',
  },
  verifySubmitBtn: {
    width: '100%',
    minHeight: '48px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '12px',
    fontSize: '0.925rem',
    fontWeight: '800',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
  },
  securityDisclaimer: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: '1rem',
    padding: '0.5rem 0.75rem',
    backgroundColor: '#FFFBEB',
    borderRadius: '8px',
    fontSize: '0.7rem',
    color: '#92400E',
    lineHeight: '1.35',
  },
  activeJobContainer: {
    padding: '0 0.75rem',
    marginTop: '0.75rem',
    boxSizing: 'border-box',
  },
  stopwatchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    padding: '1rem',
    textAlign: 'center',
    marginBottom: '0.75rem',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
    boxSizing: 'border-box',
  },
  stopwatchHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.5rem',
  },
  stopwatchTitle: {
    fontSize: '0.7rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  stopwatchActivePill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.65rem',
    fontWeight: '700',
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    padding: '0.12rem 0.45rem',
    borderRadius: '999px',
    border: '1px solid #BBF7D0',
  },
  stopwatchClock: {
    fontFamily: "'Plus Jakarta Sans', monospace, sans-serif",
    fontSize: '2.4rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.2rem 0',
    letterSpacing: '0.08em',
  },
  stopwatchDesc: {
    fontSize: '0.72rem',
    color: '#64748B',
    margin: 0,
    lineHeight: '1.3',
  },
  consumablesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    padding: '1rem',
    marginBottom: '0.75rem',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
    boxSizing: 'border-box',
  },
  consumablesHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    marginBottom: '0.75rem',
  },
  consumablesTitle: {
    fontSize: '0.88rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  consumablesSub: {
    fontSize: '0.68rem',
    color: '#64748B',
    margin: '0.1rem 0 0',
  },
  addPartBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.4rem 0.65rem',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.15)',
    flexShrink: 0,
  },
  emptyPartsPlaceholder: {
    padding: '1rem',
    backgroundColor: '#F8FAFC',
    borderRadius: '10px',
    border: '1px dashed #CBD5E1',
    textAlign: 'center',
    fontSize: '0.775rem',
    color: '#64748B',
  },
  partsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  partItemRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.6rem 0.75rem',
    backgroundColor: '#F8FAFC',
    borderRadius: '8px',
    border: '1px solid #E2E8F0',
  },
  partItemName: {
    fontSize: '0.825rem',
    fontWeight: '600',
    color: '#0F172A',
  },
  partItemPrice: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#16A34A',
  },
  deletePartBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '2px',
    display: 'flex',
    alignItems: 'center',
  },
  billMatrixCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    padding: '1rem',
    marginBottom: '0.75rem',
    boxSizing: 'border-box',
  },
  billMatrixTitle: {
    fontSize: '0.85rem',
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    margin: '0 0 0.85rem',
  },
  billRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.825rem',
    color: '#475569',
    marginBottom: '0.45rem',
  },
  billDivider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '0.65rem 0',
  },
  billTotalRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
  },
  alertError: {
    margin: '0 1rem 1rem',
    padding: '0.65rem 0.85rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '8px',
    color: '#DC2626',
    fontSize: '0.8rem',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  bottomStickyBar: {
    position: 'fixed',
    bottom: 0,
    left: '50%',
    transform: 'translateX(-50%)',
    width: '100%',
    maxWidth: '480px',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    borderTop: '1px solid #E2E8F0',
    padding: '0.65rem 0.75rem calc(0.65rem + env(safe-area-inset-bottom, 0px))',
    zIndex: 50,
    boxSizing: 'border-box',
  },
  completeMainBtn: {
    width: '100%',
    minHeight: '44px',
    backgroundColor: '#16A34A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '12px',
    fontSize: '0.88rem',
    fontWeight: '800',
    fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    boxShadow: '0 4px 14px rgba(22, 163, 74, 0.28)',
    cursor: 'pointer',
    boxSizing: 'border-box',
    padding: '0.55rem 0.85rem',
    transition: 'all 0.15s ease',
  },
  completeMainBtnBlocked: {
    backgroundColor: '#E2E8F0',
    color: '#94A3B8',
    cursor: 'not-allowed',
    boxShadow: 'none',
  },
  pendingPartsLockBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '0.5rem 0.75rem',
    fontSize: '0.725rem',
    color: '#475569',
    lineHeight: '1.35',
    marginBottom: '8px',
  },
  backToNavBtn: {
    width: '100%',
    minHeight: '46px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    borderRadius: '12px',
    fontSize: '0.875rem',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    textDecoration: 'none',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    zIndex: 100,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '20px',
    padding: '1.5rem',
    width: '100%',
    maxWidth: '440px',
    boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '1rem',
  },
  modalTitle: {
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  modalCloseBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    color: '#64748B',
    padding: '4px',
  },
  badgePending: {
    fontSize: '0.65rem',
    fontWeight: '700',
    color: '#B45309',
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    padding: '0.12rem 0.45rem',
    borderRadius: '6px',
    whiteSpace: 'nowrap',
  },
  badgeApproved: {
    fontSize: '0.65rem',
    fontWeight: '700',
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    border: '1px solid #BBF7D0',
    padding: '0.12rem 0.45rem',
    borderRadius: '6px',
    whiteSpace: 'nowrap',
  },
  badgeRejected: {
    fontSize: '0.65rem',
    fontWeight: '700',
    color: '#DC2626',
    backgroundColor: '#FEE2E2',
    border: '1px solid #FECACA',
    padding: '0.12rem 0.45rem',
    borderRadius: '6px',
    whiteSpace: 'nowrap',
  },
  billSectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.7rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.04em',
    margin: '0.65rem 0 0.45rem',
    borderBottom: '1px solid #F1F5F9',
    paddingBottom: '0.25rem',
  },
  billSectionTag: {
    fontSize: '0.65rem',
    fontWeight: '700',
    color: '#475569',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px',
  },
  payoutTag: {
    fontSize: '0.65rem',
    fontWeight: '700',
    color: '#475569',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px',
  },
  modalSubtitle: {
    fontSize: '0.75rem',
    color: '#64748B',
    margin: '0.2rem 0 0',
    lineHeight: '1.35',
  },
  inputLabel: {
    fontSize: '0.68rem',
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: '0.03em',
  },
  modalDivider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '1rem 0',
  },
  customPartForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  customInputText: {
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '0.85rem',
    outline: 'none',
  },
  customInputPrice: {
    flex: 1,
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '0.85rem',
    outline: 'none',
  },
  addCustomBtn: {
    padding: '0.65rem 1rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '700',
    fontSize: '0.825rem',
    cursor: 'pointer',
  },
  confirmModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '20px',
    padding: '1.75rem',
    width: '100%',
    maxWidth: '400px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
  },
  confirmModalTitle: {
    fontSize: '1.15rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.75rem 0 0.35rem',
  },
  confirmModalSubtitle: {
    fontSize: '0.825rem',
    color: '#64748B',
    lineHeight: '1.45',
    margin: 0,
  },
  confirmFinalizeBtn: {
    flex: 1.3,
    padding: '0.75rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '10px',
    fontWeight: '700',
    fontSize: '0.85rem',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.15)',
  },
  confirmCancelBtn: {
    flex: 1,
    padding: '0.75rem',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    border: '1px solid #CBD5E1',
    borderRadius: '10px',
    fontWeight: '600',
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
};
