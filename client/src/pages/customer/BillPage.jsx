/**
 * ============================================================================
 * FILE: client/src/pages/customer/BillPage.jsx
 * ============================================================================
 *
 * RAPIDFIX CUSTOMER POST-REPAIR 3-STEP JOURNEY (MOBILE-FIRST PWA)
 *
 * PROGRESSIVE 3-STEP WORKFLOW:
 * 1. Step 1: Authoritative Bill & Interactive Handshake Settlement
 *    - Mode A: Dynamic UPI QR Code & Instant App Intents (GPay, PhonePe, Paytm)
 *    - Mode B: Physical Cash Handover Shield & Mechanic Verification Listener
 * 2. Step 2: 5-Dimension Mechanic Trust Review & Gratuity
 * 3. Step 3: IRDAI Tax Invoice Dossier & Garage Closure
 *
 * DESIGN SYSTEM:
 * - Theme: RapidFix Midnight Slate (#0F172A) & Emerald Green (#16A34A)
 * - Mobile PWA Optimized: Zero scroll fatigue, single-action focus per step
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Receipt,
  Star,
  Download,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Wrench,
  Clock,
  UserCheck,
  DollarSign,
  Heart,
  Car,
  Smartphone,
  Banknote,
  Lock,
  Info,
  ChevronRight,
  FileText,
  Home,
  Check,
  QrCode,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react';
import { requestAPI } from '../../services/api';
import { downloadInvoicePdf } from '../../utils/generateInvoicePdf';
import { formatVehicleName } from '../../utils/vehicleUtils';
import {
  joinRequestRoom,
  leaveRequestRoom,
  subscribeToStatusUpdates,
  emitPaymentMode,
  subscribeToPaymentMode,
} from '../../services/socket';

/**
 * Realistic Simulated Dynamic UPI QR Code Graphic
 */
function DynamicUpiQR({ amount, upiId }) {
  return (
    <div style={qrStyles.container}>
      <svg
        width="164"
        height="164"
        viewBox="0 0 164 164"
        style={{ display: 'block', margin: '0 auto' }}
      >
        <rect width="164" height="164" fill="#FFFFFF" rx="8" />
        {/* Top-Left Finder */}
        <rect x="14" y="14" width="40" height="40" fill="#0F172A" rx="4" />
        <rect x="20" y="20" width="28" height="28" fill="#FFFFFF" rx="2" />
        <rect x="26" y="26" width="16" height="16" fill="#0F172A" rx="2" />

        {/* Top-Right Finder */}
        <rect x="110" y="14" width="40" height="40" fill="#0F172A" rx="4" />
        <rect x="116" y="20" width="28" height="28" fill="#FFFFFF" rx="2" />
        <rect x="122" y="26" width="16" height="16" fill="#0F172A" rx="2" />

        {/* Bottom-Left Finder */}
        <rect x="14" y="110" width="40" height="40" fill="#0F172A" rx="4" />
        <rect x="20" y="116" width="28" height="28" fill="#FFFFFF" rx="2" />
        <rect x="26" y="122" width="16" height="16" fill="#0F172A" rx="2" />

        {/* Timing Lines */}
        <line x1="58" y1="22" x2="106" y2="22" stroke="#0F172A" strokeWidth="4" strokeDasharray="4 4" />
        <line x1="22" y1="58" x2="22" y2="106" stroke="#0F172A" strokeWidth="4" strokeDasharray="4 4" />

        {/* Realistic Data Pixels */}
        <rect x="62" y="30" width="8" height="8" fill="#0F172A" />
        <rect x="78" y="30" width="8" height="8" fill="#0F172A" />
        <rect x="94" y="30" width="8" height="8" fill="#0F172A" />

        <rect x="30" y="62" width="8" height="8" fill="#0F172A" />
        <rect x="46" y="62" width="12" height="8" fill="#0F172A" />
        <rect x="66" y="62" width="8" height="12" fill="#0F172A" />
        <rect x="82" y="62" width="16" height="8" fill="#0F172A" />
        <rect x="106" y="62" width="8" height="8" fill="#0F172A" />
        <rect x="122" y="62" width="12" height="12" fill="#0F172A" />

        <rect x="62" y="78" width="12" height="8" fill="#0F172A" />
        <rect x="82" y="78" width="8" height="16" fill="#0F172A" />
        <rect x="98" y="78" width="12" height="8" fill="#0F172A" />
        <rect x="118" y="78" width="8" height="8" fill="#0F172A" />
        <rect x="134" y="78" width="16" height="8" fill="#0F172A" />

        <rect x="30" y="82" width="8" height="12" fill="#0F172A" />
        <rect x="46" y="82" width="8" height="8" fill="#0F172A" />
        <rect x="62" y="94" width="16" height="8" fill="#0F172A" />
        <rect x="86" y="98" width="8" height="12" fill="#0F172A" />
        <rect x="102" y="94" width="16" height="8" fill="#0F172A" />
        <rect x="126" y="94" width="8" height="16" fill="#0F172A" />

        <rect x="62" y="110" width="8" height="8" fill="#0F172A" />
        <rect x="78" y="114" width="12" height="8" fill="#0F172A" />
        <rect x="98" y="110" width="8" height="8" fill="#0F172A" />
        <rect x="114" y="118" width="16" height="8" fill="#0F172A" />
        <rect x="138" y="110" width="8" height="12" fill="#0F172A" />

        <rect x="62" y="130" width="16" height="8" fill="#0F172A" />
        <rect x="86" y="126" width="8" height="16" fill="#0F172A" />
        <rect x="102" y="130" width="12" height="8" fill="#0F172A" />
        <rect x="122" y="134" width="16" height="8" fill="#0F172A" />
      </svg>
      <div style={qrStyles.metaBox}>
        <span style={qrStyles.upiText}>{upiId}</span>
        <span style={qrStyles.amountBadge}>Pre-filled: ₹{Number(amount).toFixed(2)}</span>
      </div>
    </div>
  );
}

export default function BillPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ── Step State Machine: 'payment' | 'rating' | 'summary' ────────────────
  const [activeStep, setActiveStep] = useState('payment');

  // ── Step 1 View Modes: 'select' | 'upi_qr' | 'cash_wait' ─────────────────
  const [paymentModeView, setPaymentModeView] = useState('select');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('upi'); // 'upi' | 'cash'
  const [selectedUpiApp, setSelectedUpiApp] = useState('gpay'); // 'gpay' | 'phonepe' | 'paytm'
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState(null);

  // ── Tip Selector State (Step 1) ───────────────────────────────────────────
  const [selectedTip, setSelectedTip] = useState(0);
  const [customTip, setCustomTip] = useState('');
  const [isCustomTip, setIsCustomTip] = useState(false);

  // ── 5D Rating State (Step 2) ──────────────────────────────────────────────
  const [overallRating, setOverallRating] = useState(5);
  const [punctuality, setPunctuality] = useState(5);
  const [workQuality, setWorkQuality] = useState(5);
  const [professionalism, setProfessionalism] = useState(5);
  const [fairPricing, setFairPricing] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [ratingError, setRatingError] = useState(null);

  // ── Data Fetching & Real-Time Sync ────────────────────────────────────────
  useEffect(() => {
    if (!id || id === 'test-req-1') {
      setLoading(false);
      return;
    }

    const loadData = () => {
      requestAPI
        .getRequestById(id)
        .then((res) => {
          const reqData = res?.request || res?.data;
          if (res?.success && reqData) {
            setRequest(reqData);

            // Populate existing ratings if already rated
            if (reqData.userRating?.ratedAt) {
              setOverallRating(reqData.userRating.rating || 5);
              setPunctuality(reqData.userRating.punctuality || 5);
              setWorkQuality(reqData.userRating.workQuality || 5);
              setProfessionalism(reqData.userRating.professionalism || 5);
              setFairPricing(reqData.userRating.fairPricing || 5);
              setComment(reqData.userRating.comment || '');
              setSubmittedSuccess(true);
            }
            if (reqData.fare?.fareBreakdown?.tip) {
              setSelectedTip(Number(reqData.fare.fareBreakdown.tip));
            }

            // Sync step machine based on authoritative database state
            const isPaid = reqData.fare?.paymentStatus === 'paid' && reqData.status === 'completed';
            const isRated = Boolean(reqData.userRating?.ratedAt);

            if (!isPaid) {
              setActiveStep('payment');
            } else if (!isRated) {
              setActiveStep('rating');
            } else {
              setActiveStep('summary');
            }
          } else {
            setError(res?.message || 'Service request not found');
          }
        })
        .catch((err) => {
          console.warn('[BillPage] Load error:', err);
          setError(err.response?.data?.message || 'Failed to load bill details');
        })
        .finally(() => setLoading(false));
    };

    loadData();

    joinRequestRoom(id);

    // Real-time status & payment confirmation listener
    const unsubscribeStatus = subscribeToStatusUpdates((data) => {
      if (data?.requestId && String(data.requestId) === String(id)) {
        loadData();
      }
    });

    // Listen for mechanic switching payment mode from mechanic device
    const unsubscribeMode = subscribeToPaymentMode((data) => {
      if (data?.requestId && String(data.requestId) === String(id) && data.paymentMethod) {
        setSelectedPaymentMethod(data.paymentMethod);
        if (data.paymentMethod === 'cash') {
          setPaymentModeView('cash_wait');
        } else if (data.paymentMethod === 'upi') {
          setPaymentModeView('upi_qr');
        }
      }
    });

    return () => {
      leaveRequestRoom(id);
      if (typeof unsubscribeStatus === 'function') unsubscribeStatus();
      if (typeof unsubscribeMode === 'function') unsubscribeMode();
    };
  }, [id]);

  // ── Authoritative Financial Calculations (RF-FIN-01 Canonical Math) ────────
  const baseLabor = Number(
    request?.fare?.fareBreakdown?.laborCharge ??
    request?.fare?.estimatedFare ??
    request?.fare?.baseLabor ??
    250
  );

  const approvedParts = request?.consumableParts?.filter((p) => p.status === 'approved') || [];
  const partsCharge = Number(
    request?.fare?.fareBreakdown?.partsCharge ??
    (approvedParts.length > 0 ? approvedParts.reduce((sum, p) => sum + Number(p.price || 0), 0) : 0)
  );

  const platformFeeRate = request?.fare?.fareBreakdown?.platformFeeRate || 0.1;
  const grossSubtotal = baseLabor + partsCharge;
  const platformFee = Number(
    request?.fare?.fareBreakdown?.platformFee ??
    Math.round(grossSubtotal * platformFeeRate * 100) / 100
  );

  const taxable = Number(
    request?.fare?.fareBreakdown?.taxableAmount ??
    (grossSubtotal + platformFee)
  );
  const gst = Number(
    request?.fare?.fareBreakdown?.gst ??
    Math.round(taxable * 0.18 * 100) / 100
  );
  const cgst = Number(
    request?.fare?.fareBreakdown?.cgst ??
    Math.round(gst * 0.5 * 100) / 100
  );
  const sgst = Number(
    request?.fare?.fareBreakdown?.sgst ??
    Math.round((gst - cgst) * 100) / 100
  );

  const activeTipAmount = isCustomTip ? Math.max(0, Number(customTip) || 0) : selectedTip;
  const totalPaid = Number((taxable + gst + activeTipAmount).toFixed(2));

  // ── Step 1 Handlers: Payment Method Handshake ─────────────────────────────
  
  // Advance from 'select' to either 'upi_qr' or 'cash_wait'
  const handleProceedToPayment = () => {
    if (selectedPaymentMethod === 'upi') {
      setPaymentModeView('upi_qr');
      emitPaymentMode(id, 'upi');
    } else {
      setPaymentModeView('cash_wait');
      emitPaymentMode(id, 'cash');
    }
  };

  // Customer triggers simulated UPI payment confirmation
  const handleConfirmUpiPayment = async () => {
    if (!id || id === 'test-req-1') {
      setRequest((prev) => ({
        ...prev,
        status: 'completed',
        fare: {
          ...(prev?.fare || {}),
          paymentStatus: 'paid',
          paymentMethod: 'upi',
          isSimulatedPayment: true,
          paymentSimulationNote: 'Academic Demo Simulation',
        },
      }));
      setActiveStep('rating');
      return;
    }

    setIsConfirmingPayment(true);
    setPaymentError(null);

    try {
      const res = await requestAPI.confirmPayment(id, 'upi');
      if (res?.success && res.request) {
        setRequest(res.request);
        // Automatically transition to Step 2: Rating
        setActiveStep('rating');
      } else {
        setPaymentError(res?.message || 'Payment simulation failed. Please try again.');
      }
    } catch (err) {
      console.error('[BillPage] Payment error:', err);
      setPaymentError(err.response?.data?.message || 'Error processing simulated payment.');
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  // Customer fallback confirmation for Cash
  const handleConfirmCashFallback = async () => {
    if (!id || id === 'test-req-1') {
      setRequest((prev) => ({
        ...prev,
        status: 'completed',
        fare: {
          ...(prev?.fare || {}),
          paymentStatus: 'paid',
          paymentMethod: 'cash',
          isSimulatedPayment: true,
          paymentSimulationNote: 'Academic Demo Simulation',
        },
      }));
      setActiveStep('rating');
      return;
    }

    setIsConfirmingPayment(true);
    setPaymentError(null);

    try {
      const res = await requestAPI.confirmPayment(id, 'cash');
      if (res?.success && res.request) {
        setRequest(res.request);
        setActiveStep('rating');
      } else {
        setPaymentError(res?.message || 'Cash confirmation failed. Please try again.');
      }
    } catch (err) {
      console.error('[BillPage] Cash fallback error:', err);
      setPaymentError(err.response?.data?.message || 'Error recording cash handover.');
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  // ── Step 2 Handler: Submit 5D Rating ──────────────────────────────────────
  const handleSubmitRating = async (e) => {
    if (e) e.preventDefault();
    if (!id || id === 'test-req-1') {
      setSubmittedSuccess(true);
      setActiveStep('summary');
      return;
    }

    setSubmittingRating(true);
    setRatingError(null);

    try {
      const payload = {
        overallRating,
        punctuality,
        workQuality,
        professionalism,
        fairPricing,
        comment: comment.trim(),
        tip: activeTipAmount,
      };

      const res = await requestAPI.rateRequest(id, payload);
      if (res?.success) {
        setSubmittedSuccess(true);
        // Automatically transition to Step 3: Summary & Invoice
        setActiveStep('summary');
      } else {
        setRatingError(res?.message || 'Failed to submit rating. Please try again.');
      }
    } catch (err) {
      console.error('[BillPage] Rating submission error:', err);
      setRatingError(err.response?.data?.message || 'Error recording rating. Please try again.');
    } finally {
      setSubmittingRating(false);
    }
  };

  // Step 2: Skip Rating
  const handleSkipRating = () => {
    setActiveStep('summary');
  };

  // Helper: Star description
  const getRatingLabel = (stars) => {
    switch (stars) {
      case 5: return 'Outstanding (5/5)';
      case 4: return 'Very Good (4/5)';
      case 3: return 'Satisfactory (3/5)';
      case 2: return 'Needs Improvement (2/5)';
      case 1: return 'Poor Experience (1/5)';
      default: return `${stars}/5 Stars`;
    }
  };

  // Helper: Star selector row
  const renderStarSelector = (value, onChange, disabled = false) => (
    <div style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          onClick={() => onChange(star)}
          style={{
            ...styles.starButton,
            cursor: disabled ? 'default' : 'pointer',
          }}
          title={`${star} Star`}
        >
          <Star
            size={22}
            fill={star <= value ? '#F59E0B' : 'none'}
            stroke={star <= value ? '#F59E0B' : '#CBD5E1'}
            strokeWidth={1.5}
          />
        </button>
      ))}
    </div>
  );

  // ── Loading & Error States ────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={styles.mobileContainer}>
        <div style={styles.loadingCard}>
          <div style={styles.spinner} />
          <p style={styles.loadingText}>Loading breakdown settlement...</p>
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div style={styles.mobileContainer}>
        <div style={styles.errorCard}>
          <AlertCircle size={36} color="#DC2626" />
          <h3 style={styles.errorCardTitle}>Service Bill Unavailable</h3>
          <p style={styles.errorCardDesc}>{error || 'The requested service record could not be found.'}</p>
          <Link to="/" style={styles.backHomeBtn}>
            Return to Homepage
          </Link>
        </div>
      </div>
    );
  }

  const mechanicName = request?.mechanicId?.name || 'RapidFix Certified Partner';
  const mechanicShop = request?.mechanicId?.shopName || 'Rapid Response Unit';
  const vehicleName = formatVehicleName(request?.vehicleSnapshot || request?.vehicle, 'Registered Vehicle');
  const issueName = (request?.issueType || 'Roadside Assistance').replace(/_/g, ' ').toUpperCase();

  return (
    <div style={styles.mobileContainer}>
      
      {/* ── Top Stepper Bar ─────────────────────────────────────────────────── */}
      <div style={styles.stepperWrapper}>
        <div style={styles.stepItem}>
          <div
            style={{
              ...styles.stepNumber,
              ...(activeStep === 'payment'
                ? styles.stepNumberActive
                : styles.stepNumberDone),
            }}
          >
            {activeStep !== 'payment' ? <Check size={13} strokeWidth={3} /> : '1'}
          </div>
          <span
            style={{
              ...styles.stepLabel,
              ...(activeStep === 'payment' ? styles.stepLabelActive : {}),
            }}
          >
            Payment
          </span>
        </div>

        <div
          style={{
            ...styles.stepLine,
            ...(activeStep === 'rating' || activeStep === 'summary' ? styles.stepLineDone : {}),
          }}
        />

        <div style={styles.stepItem}>
          <div
            style={{
              ...styles.stepNumber,
              ...(activeStep === 'rating'
                ? styles.stepNumberActive
                : activeStep === 'summary'
                ? styles.stepNumberDone
                : styles.stepNumberInactive),
            }}
          >
            {activeStep === 'summary' ? <Check size={13} strokeWidth={3} /> : '2'}
          </div>
          <span
            style={{
              ...styles.stepLabel,
              ...(activeStep === 'rating' ? styles.stepLabelActive : {}),
            }}
          >
            Review
          </span>
        </div>

        <div
          style={{
            ...styles.stepLine,
            ...(activeStep === 'summary' ? styles.stepLineDone : {}),
          }}
        />

        <div style={styles.stepItem}>
          <div
            style={{
              ...styles.stepNumber,
              ...(activeStep === 'summary' ? styles.stepNumberActive : styles.stepNumberInactive),
            }}
          >
            3
          </div>
          <span
            style={{
              ...styles.stepLabel,
              ...(activeStep === 'summary' ? styles.stepLabelActive : {}),
            }}
          >
            Invoice
          </span>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────
          STEP 1: PAYMENT & TIP CLEARANCE
          ─────────────────────────────────────────────────────────────────────── */}
      {activeStep === 'payment' && (
        <>
          {/* ── Mode 1: Payment Method Selection ──────────────────────────────── */}
          {paymentModeView === 'select' && (
            <div style={styles.stepCard}>
              
              {/* Header */}
              <div style={styles.stepHeader}>
                <div style={styles.iconWrap}>
                  <Receipt size={24} color="#0F172A" />
                </div>
                <div>
                  <span style={styles.stepKicker}>STEP 1 OF 3 • SETTLEMENT</span>
                  <h2 style={styles.stepTitle}>Settle Roadside Bill</h2>
                  <p style={styles.stepSubtitle}>
                    {mechanicName} has finished servicing your vehicle.
                  </p>
                </div>
              </div>

              {/* Big Amount Due Banner */}
              <div style={styles.amountBanner}>
                <span style={styles.amountBannerLabel}>TOTAL BILL DUE</span>
                <span style={styles.amountBannerPrice}>₹{totalPaid.toFixed(2)}</span>
                <span style={styles.amountBannerSub}>
                  Includes Base Labor, Consumables & 18% Statutory GST
                </span>
              </div>

              {/* Itemized Fare Summary Card */}
              <div style={styles.detailsCard}>
                <div style={styles.detailsRow}>
                  <span style={styles.detailsLabel}>Base Diagnostic & Labor</span>
                  <span style={styles.detailsValue}>₹{baseLabor.toFixed(2)}</span>
                </div>

                {approvedParts.length > 0 ? (
                  approvedParts.map((part, idx) => (
                    <div key={idx} style={styles.detailsRow}>
                      <span style={styles.detailsLabel}>Consumable: {part.name}</span>
                      <span style={styles.detailsValue}>₹{Number(part.price || 0).toFixed(2)}</span>
                    </div>
                  ))
                ) : partsCharge > 0 ? (
                  <div style={styles.detailsRow}>
                    <span style={styles.detailsLabel}>Approved Extra Parts</span>
                    <span style={styles.detailsValue}>₹{partsCharge.toFixed(2)}</span>
                  </div>
                ) : null}

                <div style={styles.detailsRow}>
                  <span style={styles.detailsLabel}>
                    Platform Tech Fee ({Math.round(platformFeeRate * 100)}%)
                  </span>
                  <span style={styles.detailsValue}>₹{platformFee.toFixed(2)}</span>
                </div>

                <div style={styles.detailsRow}>
                  <span style={styles.detailsLabel}>Statutory GST (18%)</span>
                  <span style={styles.detailsValue}>₹{gst.toFixed(2)}</span>
                </div>

                {activeTipAmount > 0 && (
                  <div style={styles.detailsRow}>
                    <span style={styles.detailsLabel}>Partner Gratuity / Tip</span>
                    <span style={{ ...styles.detailsValue, color: '#16A34A' }}>+₹{activeTipAmount.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Optional Partner Tip Selector */}
              <div style={styles.tipCard}>
                <div style={styles.tipHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Heart size={15} color="#DC2626" />
                    <span style={styles.tipTitle}>Add Tip for {mechanicName}</span>
                  </div>
                  <span style={styles.tipBadge}>100% to Partner</span>
                </div>

                <div style={styles.tipPillsGrid}>
                  {[0, 20, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedTip(amt);
                        setIsCustomTip(false);
                      }}
                      style={{
                        ...styles.tipPill,
                        ...(selectedTip === amt && !isCustomTip ? styles.tipPillActive : {}),
                      }}
                    >
                      {amt === 0 ? 'No Tip' : `₹${amt}`}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setIsCustomTip(true)}
                    style={{
                      ...styles.tipPill,
                      ...(isCustomTip ? styles.tipPillActive : {}),
                    }}
                  >
                    Custom
                  </button>
                </div>

                {isCustomTip && (
                  <div style={styles.customTipRow}>
                    <span style={styles.rupeeSign}>₹</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="Enter custom tip amount"
                      value={customTip}
                      onChange={(e) => setCustomTip(e.target.value)}
                      style={styles.customTipInput}
                      autoFocus
                    />
                  </div>
                )}
              </div>

              {/* Choose Payment Method Options */}
              <div style={styles.methodCard}>
                <span style={styles.methodHeader}>CHOOSE PAYMENT METHOD</span>

                {/* Option 1: Instant Online UPI */}
                <div
                  onClick={() => setSelectedPaymentMethod('upi')}
                  style={{
                    ...styles.methodOption,
                    ...(selectedPaymentMethod === 'upi' ? styles.methodOptionActive : {}),
                  }}
                  id="opt-pay-upi"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi"
                    checked={selectedPaymentMethod === 'upi'}
                    onChange={() => setSelectedPaymentMethod('upi')}
                    style={styles.radioInput}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <QrCode size={16} color={selectedPaymentMethod === 'upi' ? '#0F172A' : '#64748B'} />
                      <span style={styles.optionTitle}>Option 1: Instant Online Payment</span>
                      <span style={styles.recommendBadge}>RECOMMENDED</span>
                    </div>
                    <span style={styles.optionDesc}>
                      Scan dynamic QR or simulate instant app approval via UPI.
                    </span>
                  </div>
                </div>

                {/* Option 2: Physical Cash */}
                <div
                  onClick={() => setSelectedPaymentMethod('cash')}
                  style={{
                    ...styles.methodOption,
                    ...(selectedPaymentMethod === 'cash' ? styles.methodOptionActive : {}),
                  }}
                  id="opt-pay-cash"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash"
                    checked={selectedPaymentMethod === 'cash'}
                    onChange={() => setSelectedPaymentMethod('cash')}
                    style={styles.radioInput}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Banknote size={16} color={selectedPaymentMethod === 'cash' ? '#0F172A' : '#64748B'} />
                      <span style={styles.optionTitle}>Option 2: Pay with Physical Cash</span>
                    </div>
                    <span style={styles.optionDesc}>
                      Hand exact currency notes directly to your assigned mechanic.
                    </span>
                  </div>
                </div>
              </div>

              {/* Proceed to Pay CTA */}
              <button
                type="button"
                onClick={handleProceedToPayment}
                style={styles.primaryBtn}
                id="btn-proceed-to-pay"
              >
                <span>
                  {selectedPaymentMethod === 'cash'
                    ? `Proceed to Cash Handover • ₹${totalPaid.toFixed(2)}`
                    : `Proceed to Pay Online • ₹${totalPaid.toFixed(2)}`}
                </span>
                <ArrowRight size={18} />
              </button>
            </div>
          )}

          {/* ── Mode 2: Dynamic UPI QR Code & App Intents ────────────────────── */}
          {paymentModeView === 'upi_qr' && (
            <div style={styles.stepCard}>
              
              {/* Back Button */}
              <button
                type="button"
                onClick={() => {
                  setPaymentModeView('select');
                  emitPaymentMode(id, 'select');
                }}
                style={styles.backLinkBtn}
              >
                <ArrowLeft size={15} />
                <span>Change Payment Method</span>
              </button>

              <div style={styles.stepHeader}>
                <div style={{ ...styles.iconWrap, backgroundColor: '#F1F5F9' }}>
                  <QrCode size={22} color="#0F172A" />
                </div>
                <div>
                  <span style={styles.stepKicker}>UPI DIGITAL CHECKOUT</span>
                  <h2 style={styles.stepTitle}>Scan & Pay via UPI</h2>
                  <p style={styles.stepSubtitle}>
                    Scan dynamic QR or simulate direct payment with your installed app.
                  </p>
                </div>
              </div>

              {/* Dynamic QR Graphic */}
              <DynamicUpiQR
                amount={totalPaid}
                upiId="rapidfix.pay@icici"
              />

              {/* Installed App Intents */}
              <div style={styles.appIntentsBox}>
                <span style={styles.appIntentsTitle}>— OR SELECT INSTALLED APPLICATION —</span>
                <div style={styles.appPillsGrid}>
                  <div
                    onClick={() => setSelectedUpiApp('gpay')}
                    style={{
                      ...styles.appPill,
                      ...(selectedUpiApp === 'gpay' ? styles.appPillActive : {}),
                    }}
                  >
                    <span>Google Pay</span>
                  </div>
                  <div
                    onClick={() => setSelectedUpiApp('phonepe')}
                    style={{
                      ...styles.appPill,
                      ...(selectedUpiApp === 'phonepe' ? styles.appPillActive : {}),
                    }}
                  >
                    <span>PhonePe</span>
                  </div>
                  <div
                    onClick={() => setSelectedUpiApp('paytm')}
                    style={{
                      ...styles.appPill,
                      ...(selectedUpiApp === 'paytm' ? styles.appPillActive : {}),
                    }}
                  >
                    <span>Paytm</span>
                  </div>
                </div>
              </div>

              {/* Academic Simulation Notice */}
              <div style={styles.demoNote}>
                <Info size={14} color="#64748B" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  <strong>Academic Simulation:</strong> Tapping the button below simulates instant authorization from the UPI banking switch.
                </span>
              </div>

              {paymentError && (
                <div style={styles.errorBox}>
                  <AlertCircle size={15} color="#DC2626" />
                  <span>{paymentError}</span>
                </div>
              )}

              {/* Instant Bank Approval CTA */}
              <button
                type="button"
                onClick={handleConfirmUpiPayment}
                disabled={isConfirmingPayment}
                style={styles.primaryBtn}
                id="btn-simulate-upi-approval"
              >
                {isConfirmingPayment ? (
                  'Verifying with Banking Network...'
                ) : (
                  <>
                    <Smartphone size={17} />
                    <span>Confirm Simulated UPI • ₹{totalPaid.toFixed(2)}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* ── Mode 3: Cash Handover Shield ─────────────────────────────────── */}
          {paymentModeView === 'cash_wait' && (
            <div style={styles.stepCard}>
              
              {/* Back Button */}
              <button
                type="button"
                onClick={() => {
                  setPaymentModeView('select');
                  emitPaymentMode(id, 'select');
                }}
                style={styles.backLinkBtn}
              >
                <ArrowLeft size={15} />
                <span>Change to UPI Online</span>
              </button>

              <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
                <div style={styles.cashIconCircle}>
                  <Banknote size={36} color="#16A34A" />
                </div>
                <span style={styles.stepKicker}>PHYSICAL CASH HANDOVER</span>
                <h2 style={styles.stepTitle}>Pay via Cash</h2>
                <p style={styles.stepSubtitle}>
                  Please hand physical currency notes directly to your partner:
                </p>
              </div>

              {/* Big Exact Cash Amount Box */}
              <div style={styles.cashExactBox}>
                <span style={styles.cashExactLabel}>EXACT CASH TO HAND OVER</span>
                <span style={styles.cashExactAmount}>₹{totalPaid.toFixed(2)}</span>
                <span style={styles.cashExactPartner}>👨🔧 Mechanic: {mechanicName}</span>
              </div>

              {/* Live Waiting Shield */}
              <div style={styles.cashWaitNotice}>
                <Clock size={20} color="#D97706" style={{ flexShrink: 0 }} />
                <div>
                  <span style={styles.cashWaitTitle}>Waiting for mechanic to count & confirm…</span>
                  <span style={styles.cashWaitSub}>
                    {mechanicName} has been prompted on their phone to verify receipt. Your screen will update automatically.
                  </span>
                </div>
              </div>

              <div style={styles.cautionNotice}>
                <Info size={14} color="#B45309" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  <strong>Safety Protocol:</strong> Do not leave the breakdown spot until the mechanic confirms receipt on their device.
                </span>
              </div>

              {paymentError && (
                <div style={styles.errorBox}>
                  <AlertCircle size={15} color="#DC2626" />
                  <span>{paymentError}</span>
                </div>
              )}

              {/* Fallback button in case of network drop */}
              <button
                type="button"
                onClick={handleConfirmCashFallback}
                disabled={isConfirmingPayment}
                style={styles.secondaryConfirmBtn}
                id="btn-cash-fallback-confirm"
              >
                {isConfirmingPayment
                  ? 'Confirming Cash Handover…'
                  : 'Partner confirmed cash? Tap to advance to Review ➔'}
              </button>
            </div>
          )}
        </>
      )}

      {/* ───────────────────────────────────────────────────────────────────────
          STEP 2: 5-DIMENSION TRUST REVIEW & FEEDBACK
          ─────────────────────────────────────────────────────────────────────── */}
      {activeStep === 'rating' && (
        <div style={styles.stepCard}>
          
          {/* Header */}
          <div style={styles.stepHeader}>
            <div style={{ ...styles.iconWrap, backgroundColor: '#DCFCE7' }}>
              <ShieldCheck size={24} color="#16A34A" />
            </div>
            <div>
              <span style={styles.stepKicker}>STEP 2 OF 3 • FEEDBACK</span>
              <h2 style={styles.stepTitle}>Rate Your Experience</h2>
              <p style={styles.stepSubtitle}>
                Your review directly shapes {mechanicName}&apos;s verified trust score.
              </p>
            </div>
          </div>

          {/* Payment Success Confirmed Pill */}
          <div style={styles.successPill}>
            <CheckCircle2 size={16} color="#16A34A" />
            <span>
              Payment of ₹{totalPaid.toFixed(2)} confirmed via {request?.fare?.paymentMethod === 'cash' ? 'Cash Handover' : 'Simulated UPI'}
            </span>
          </div>

          {/* Rating Form */}
          <form onSubmit={handleSubmitRating} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            
            {/* Dimension 1: Overall */}
            <div style={styles.overallRatingCard}>
              <div style={styles.dimRowHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Star size={16} color="#F59E0B" fill="#F59E0B" />
                  <span style={styles.dimTitle}>Overall Roadside Experience</span>
                </div>
                <span style={styles.dimScoreLabel}>{getRatingLabel(overallRating)}</span>
              </div>
              {renderStarSelector(overallRating, setOverallRating, submittedSuccess)}
            </div>

            {/* Dimension 2: Punctuality */}
            <div style={styles.subDimRow}>
              <div>
                <span style={styles.subDimTitle}>⏱️ Punctuality & Arrival Speed</span>
                <span style={styles.subDimSub}>Quick roadside arrival within estimate</span>
              </div>
              {renderStarSelector(punctuality, setPunctuality, submittedSuccess)}
            </div>

            {/* Dimension 3: Work Quality */}
            <div style={styles.subDimRow}>
              <div>
                <span style={styles.subDimTitle}>🔧 Workmanship & Diagnostic</span>
                <span style={styles.subDimSub}>Problem properly diagnosed & resolved</span>
              </div>
              {renderStarSelector(workQuality, setWorkQuality, submittedSuccess)}
            </div>

            {/* Dimension 4: Professionalism */}
            <div style={styles.subDimRow}>
              <div>
                <span style={styles.subDimTitle}>🤝 Professionalism & Courtesy</span>
                <span style={styles.subDimSub}>Respectful and transparent partner</span>
              </div>
              {renderStarSelector(professionalism, setProfessionalism, submittedSuccess)}
            </div>

            {/* Dimension 5: Fair Pricing */}
            <div style={styles.subDimRow}>
              <div>
                <span style={styles.subDimTitle}>🏷️ Fair Transparent Pricing</span>
                <span style={styles.subDimSub}>Zero extortion or surprise price hikes</span>
              </div>
              {renderStarSelector(fairPricing, setFairPricing, submittedSuccess)}
            </div>

            {/* Written Comment Area */}
            <div style={styles.commentBox}>
              <label style={styles.commentLabel} htmlFor="rating-comment">
                Written Feedback (Optional)
              </label>
              <textarea
                id="rating-comment"
                rows={3}
                maxLength={500}
                disabled={submittedSuccess}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience (e.g. mechanic arrived quickly, explained the starter motor issue clearly, and charged upfront estimate)..."
                style={styles.textarea}
              />
            </div>

            {ratingError && (
              <div style={styles.errorBox}>
                <AlertCircle size={15} color="#DC2626" />
                <span>{ratingError}</span>
              </div>
            )}

            {/* Submit Rating Button */}
            <button
              type="submit"
              disabled={submittingRating}
              style={styles.primaryBtn}
              id="btn-submit-rating"
            >
              {submittingRating ? 'Recording Trust Rating...' : 'Submit 5D Rating & Continue'}
            </button>

            {/* Skip Option */}
            <button
              type="button"
              onClick={handleSkipRating}
              style={styles.skipBtn}
            >
              Skip review for now
            </button>
          </form>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────────
          STEP 3: IRDAI TAX INVOICE & FINAL CLOSURE
          ─────────────────────────────────────────────────────────────────────── */}
      {activeStep === 'summary' && (
        <div style={styles.stepCard}>
          
          {/* Header Celebratory Box */}
          <div style={{ textAlign: 'center', padding: '1rem 0 1.25rem' }}>
            <div style={styles.completionCircle}>
              <CheckCircle2 size={42} color="#16A34A" />
            </div>
            <span style={styles.stepKicker}>STEP 3 OF 3 • SERVICE COMPLETE</span>
            <h2 style={styles.stepTitle}>All Done!</h2>
            <p style={styles.stepSubtitle}>
              Your roadside assistance is settled and recorded in the platform ledger.
            </p>
          </div>

          {/* Dossier Snapshot Card */}
          <div style={styles.detailsCard}>
            <div style={styles.dossierRow}>
              <span style={styles.dossierKey}>Invoice Reference</span>
              <span style={styles.dossierVal}>
                #RF-INV-{request._id ? request._id.slice(-6).toUpperCase() : '8429'}
              </span>
            </div>
            <div style={styles.dossierRow}>
              <span style={styles.dossierKey}>Service Issue</span>
              <span style={styles.dossierVal}>{issueName}</span>
            </div>
            <div style={styles.dossierRow}>
              <span style={styles.dossierKey}>Vehicle</span>
              <span style={styles.dossierVal}>{vehicleName}</span>
            </div>
            <div style={styles.dossierRow}>
              <span style={styles.dossierKey}>Mechanic Partner</span>
              <span style={styles.dossierVal}>{mechanicName}</span>
            </div>
            <div style={styles.dossierRow}>
              <span style={styles.dossierKey}>Settlement Method</span>
              <span style={styles.dossierVal}>
                {request?.fare?.paymentMethod === 'cash' ? 'Cash on Spot' : 'Simulated UPI'}
              </span>
            </div>
            <div style={styles.dossierRow}>
              <span style={styles.dossierKey}>Total Paid</span>
              <span style={{ ...styles.dossierVal, fontWeight: '800', color: '#0F172A' }}>
                ₹{totalPaid.toFixed(2)}
              </span>
            </div>
            {submittedSuccess && (
              <div style={styles.dossierRow}>
                <span style={styles.dossierKey}>Trust Rating</span>
                <span style={{ ...styles.dossierVal, color: '#D97706' }}>
                  ★ {overallRating}.0 Submitted
                </span>
              </div>
            )}
          </div>

          {/* Primary Action: Download IRDAI Tax Invoice */}
          <button
            type="button"
            onClick={() => downloadInvoicePdf(request || id)}
            style={styles.invoiceBtn}
            id="btn-download-irdai-invoice"
          >
            <Download size={18} />
            <span>Download IRDAI Tax Invoice (PDF)</span>
          </button>

          {/* Secondary Action: Return Home */}
          <Link
            to="/history"
            style={styles.primaryBtn}
            id="btn-view-garage-history"
          >
            <Home size={18} />
            <span>Return to Garage & History</span>
          </Link>
        </div>
      )}

    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// QR CODE STYLES
// ─────────────────────────────────────────────────────────────────────────────
const qrStyles = {
  container: {
    backgroundColor: '#FFFFFF',
    border: '1.5px solid #E2E8F0',
    borderRadius: '16px',
    padding: '1.25rem 1rem',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
  },
  metaBox: {
    marginTop: '0.75rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.25rem',
  },
  upiText: {
    fontSize: '0.85rem',
    fontWeight: '800',
    color: '#0F172A',
    fontFamily: 'monospace',
    letterSpacing: '0.02em',
  },
  amountBadge: {
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#15803D',
    backgroundColor: '#DCFCE7',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// MASTER RAPIDFIX DESIGN SYSTEM (Clean Slate & Emerald, Strict 16px Radius)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  mobileContainer: {
    width: '100%',
    maxWidth: '480px',
    margin: '0 auto',
    padding: '0.75rem 0.5rem 2rem',
    boxSizing: 'border-box',
    fontFamily: 'var(--font-body, "Plus Jakarta Sans", sans-serif)',
  },
  loadingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '2.5rem 1.5rem',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid #E2E8F0',
    borderTopColor: '#0F172A',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    margin: '0 auto',
  },
  loadingText: {
    color: '#64748B',
    fontSize: '0.875rem',
    marginTop: '0.75rem',
  },
  errorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #FEE2E2',
    padding: '2rem 1.5rem',
    textAlign: 'center',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
  },
  errorCardTitle: {
    fontSize: '1.1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.75rem 0 0.35rem',
  },
  errorCardDesc: {
    fontSize: '0.825rem',
    color: '#64748B',
    marginBottom: '1.25rem',
  },
  backHomeBtn: {
    display: 'inline-block',
    padding: '0.65rem 1.25rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderRadius: '10px',
    textDecoration: 'none',
    fontWeight: '700',
    fontSize: '0.85rem',
  },

  // ── Top Stepper Bar ───────────────────────────────────────────────────────
  stepperWrapper: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '0.75rem 1.25rem',
    marginBottom: '1rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
  },
  stepItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.25rem',
  },
  stepNumber: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    fontWeight: '800',
    transition: 'all 0.2s ease',
  },
  stepNumberActive: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    boxShadow: '0 0 0 3px rgba(15, 23, 42, 0.1)',
  },
  stepNumberDone: {
    backgroundColor: '#16A34A',
    color: '#FFFFFF',
  },
  stepNumberInactive: {
    backgroundColor: '#F1F5F9',
    color: '#94A3B8',
  },
  stepLabel: {
    fontSize: '0.72rem',
    fontWeight: '600',
    color: '#94A3B8',
  },
  stepLabelActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  stepLine: {
    flex: 1,
    height: '2px',
    backgroundColor: '#E2E8F0',
    margin: '0 0.5rem 0.8rem',
  },
  stepLineDone: {
    backgroundColor: '#16A34A',
  },

  // ── Step Main Card ────────────────────────────────────────────────────────
  stepCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.25rem',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  stepHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.85rem',
  },
  iconWrap: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepKicker: {
    display: 'block',
    fontSize: '0.68rem',
    fontWeight: '800',
    letterSpacing: '0.05em',
    color: '#64748B',
  },
  stepTitle: {
    fontSize: '1.15rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.1rem 0',
  },
  stepSubtitle: {
    fontSize: '0.78rem',
    color: '#64748B',
    margin: 0,
    lineHeight: '1.35',
  },
  backLinkBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    background: 'none',
    border: 'none',
    color: '#0F172A',
    fontWeight: '700',
    fontSize: '0.78rem',
    cursor: 'pointer',
    padding: '0.2rem 0',
    alignSelf: 'flex-start',
  },

  // ── Big Amount Banner ─────────────────────────────────────────────────────
  amountBanner: {
    backgroundColor: '#F8FAFC',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    padding: '1rem',
    textAlign: 'center',
  },
  amountBannerLabel: {
    display: 'block',
    fontSize: '0.68rem',
    fontWeight: '800',
    letterSpacing: '0.06em',
    color: '#64748B',
  },
  amountBannerPrice: {
    display: 'block',
    fontSize: '2rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.15rem 0',
  },
  amountBannerSub: {
    display: 'block',
    fontSize: '0.72rem',
    color: '#64748B',
  },

  // ── Fare Details Card ─────────────────────────────────────────────────────
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    padding: '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  detailsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailsLabel: {
    fontSize: '0.8rem',
    color: '#64748B',
  },
  detailsValue: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#0F172A',
  },

  // ── Tip Selector Card ─────────────────────────────────────────────────────
  tipCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    padding: '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
  },
  tipHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tipTitle: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  tipBadge: {
    fontSize: '0.65rem',
    fontWeight: '700',
    color: '#15803D',
    backgroundColor: '#DCFCE7',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px',
  },
  tipPillsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: '0.35rem',
  },
  tipPill: {
    padding: '0.45rem 0',
    backgroundColor: '#F8FAFC',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#334155',
    cursor: 'pointer',
    textAlign: 'center',
    transition: 'all 0.15s ease',
  },
  tipPillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
    color: '#FFFFFF',
  },
  customTipRow: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    padding: '0 0.65rem',
    height: '36px',
  },
  rupeeSign: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#64748B',
    marginRight: '0.35rem',
  },
  customTipInput: {
    flex: 1,
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: '0.825rem',
    color: '#0F172A',
    outline: 'none',
  },

  // ── Payment Method Selector Card ──────────────────────────────────────────
  methodCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  methodHeader: {
    fontSize: '0.68rem',
    fontWeight: '800',
    letterSpacing: '0.05em',
    color: '#64748B',
  },
  methodOption: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
    padding: '0.75rem 0.85rem',
    borderRadius: '12px',
    border: '1.5px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  methodOptionActive: {
    borderColor: '#0F172A',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 0 0 1px #0F172A',
  },
  radioInput: {
    marginTop: '0.2rem',
    accentColor: '#0F172A',
    cursor: 'pointer',
  },
  optionTitle: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  recommendBadge: {
    fontSize: '0.625rem',
    fontWeight: '800',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    padding: '0.12rem 0.4rem',
    borderRadius: '4px',
  },
  optionDesc: {
    display: 'block',
    fontSize: '0.72rem',
    color: '#64748B',
    marginTop: '0.15rem',
    lineHeight: '1.3',
  },

  // ── UPI Mode 2 Styles ─────────────────────────────────────────────────────
  appIntentsBox: {
    marginTop: '0.25rem',
    textAlign: 'center',
  },
  appIntentsTitle: {
    display: 'block',
    fontSize: '0.68rem',
    fontWeight: '800',
    letterSpacing: '0.04em',
    color: '#64748B',
    marginBottom: '0.5rem',
  },
  appPillsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.5rem',
  },
  appPill: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
    padding: '0.65rem 0.4rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #CBD5E1',
    borderRadius: '10px',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#0F172A',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  appPillActive: {
    borderColor: '#0F172A',
    backgroundColor: '#F1F5F9',
    boxShadow: '0 0 0 1px #0F172A',
  },
  demoNote: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.4rem',
    padding: '0.55rem 0.75rem',
    borderRadius: '8px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    fontSize: '0.72rem',
    color: '#64748B',
    lineHeight: '1.35',
  },

  // ── Cash Mode 3 Styles ────────────────────────────────────────────────────
  cashIconCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#DCFCE7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.65rem',
  },
  cashExactBox: {
    backgroundColor: '#F8FAFC',
    border: '2px dashed #CBD5E1',
    borderRadius: '14px',
    padding: '1.15rem',
    textAlign: 'center',
  },
  cashExactLabel: {
    display: 'block',
    fontSize: '0.68rem',
    fontWeight: '800',
    letterSpacing: '0.06em',
    color: '#64748B',
  },
  cashExactAmount: {
    display: 'block',
    fontSize: '2.2rem',
    fontWeight: '800',
    color: '#16A34A',
    margin: '0.15rem 0',
  },
  cashExactPartner: {
    display: 'block',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  cashWaitNotice: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
    padding: '0.85rem 1rem',
    borderRadius: '12px',
    backgroundColor: '#FFFBEB',
    border: '1px solid #FDE68A',
  },
  cashWaitTitle: {
    display: 'block',
    fontSize: '0.825rem',
    fontWeight: '800',
    color: '#92400E',
  },
  cashWaitSub: {
    display: 'block',
    fontSize: '0.72rem',
    color: '#B45309',
    marginTop: '0.15rem',
    lineHeight: '1.35',
  },
  cautionNotice: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.4rem',
    padding: '0.5rem 0.75rem',
    borderRadius: '8px',
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    fontSize: '0.72rem',
    color: '#92400E',
    lineHeight: '1.3',
  },
  secondaryConfirmBtn: {
    width: '100%',
    padding: '0.75rem',
    backgroundColor: '#F8FAFC',
    color: '#475569',
    border: '1px solid #CBD5E1',
    borderRadius: '10px',
    fontSize: '0.78rem',
    fontWeight: '700',
    cursor: 'pointer',
    textAlign: 'center',
    transition: 'all 0.15s ease',
  },

  // ── Step 2 Rating Styles ──────────────────────────────────────────────────
  successPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#F0FDF4',
    border: '1px solid #BBF7D0',
    borderRadius: '10px',
    padding: '0.65rem 0.85rem',
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#15803D',
  },
  overallRatingCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    padding: '0.75rem 0.85rem',
  },
  dimRowHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.4rem',
  },
  dimTitle: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  dimScoreLabel: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#D97706',
  },
  subDimRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.6rem 0.75rem',
    backgroundColor: '#FFFFFF',
    borderRadius: '10px',
    border: '1px solid #E2E8F0',
  },
  subDimTitle: {
    display: 'block',
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  subDimSub: {
    display: 'block',
    fontSize: '0.68rem',
    color: '#64748B',
    marginTop: '0.1rem',
  },
  starRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
  },
  starButton: {
    background: 'none',
    border: 'none',
    padding: '2px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.3rem',
  },
  commentLabel: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#334155',
  },
  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    borderRadius: '10px',
    border: '1px solid #CBD5E1',
    padding: '0.6rem 0.75rem',
    fontSize: '0.8rem',
    color: '#0F172A',
    fontFamily: 'inherit',
    lineHeight: '1.4',
    resize: 'vertical',
    outline: 'none',
    backgroundColor: '#FFFFFF',
  },
  skipBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#64748B',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
    padding: '0.4rem',
    textAlign: 'center',
    textDecoration: 'underline',
  },

  // ── Step 3 Completion Styles ──────────────────────────────────────────────
  completionCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#DCFCE7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem',
  },
  dossierRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.35rem 0',
  },
  dossierKey: {
    fontSize: '0.78rem',
    color: '#64748B',
  },
  dossierVal: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  invoiceBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.85rem 1.25rem',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    border: '1.5px solid #CBD5E1',
    borderRadius: '12px',
    cursor: 'pointer',
    textDecoration: 'none',
    fontWeight: '700',
    fontSize: '0.875rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    boxSizing: 'border-box',
    transition: 'all 0.15s ease',
  },

  // ── Universal Buttons & Banners ───────────────────────────────────────────
  primaryBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '12px',
    padding: '0.85rem 1.25rem',
    fontSize: '0.875rem',
    fontWeight: '700',
    cursor: 'pointer',
    textDecoration: 'none',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.15)',
    transition: 'background-color 0.15s ease',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.75rem',
    color: '#DC2626',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FEE2E2',
    padding: '0.5rem 0.75rem',
    borderRadius: '8px',
  },
};
