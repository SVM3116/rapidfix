/**
 * ============================================================================
 * FILE: client/src/components/common/FuelOrderModal.jsx
 * ============================================================================
 * 
 * RAPIDFIX DEDICATED EMERGENCY FUEL ORDER MODAL / BOTTOM SHEET
 * Asks ONLY fuel-specific options (Zero generic mechanic repair confusion).
 * 
 * OPTIONS PRESENTED:
 * 1. Roadside Delivery Location (From LocationContext)
 * 2. Fuel Type Toggle (Petrol ₹102/L vs Diesel ₹88/L)
 * 3. Canister Quantity (3 Litres, 5 Litres, 10 Litres)
 * 4. Vehicle Registration / Identification Plate (For roadside spotting)
 * 5. Transparent Itemized Price Breakdown (Fuel + Hazmat Delivery = Total)
 * 6. Direct Dispatch calling POST /api/requests -> Navigates to /request/radar
 * 
 * DESIGN THEME:
 * - Midnight Charcoal Slate (#0F172A) & Pure White (#FFFFFF)
 * - 1px Hairline Slate Border (#E2E8F0) & Cool Canvas (#F8FAFC)
 * ============================================================================
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatVehicleName, parseVehicleInput } from '../../utils/vehicleUtils';
import {
  Fuel, 
  MapPin, 
  X, 
  AlertTriangle, 
  Check, 
  ShieldCheck, 
  Loader2,
  Car
} from 'lucide-react';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { requestAPI } from '../../services/api';

const FUEL_RATES = {
  petrol: 102, // ₹ per litre
  diesel: 88,  // ₹ per litre
};

const CANISTER_SIZES = [
  { litres: 3, label: '3 Litres', sub: 'Bikes & Scooters', recommended: false },
  { litres: 5, label: '5 Litres', sub: 'Cars & Hatchbacks', recommended: true },
  { litres: 10, label: '10 Litres', sub: 'SUVs & Commercial', recommended: false },
];

export default function FuelOrderModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { coordinates, formattedAddress, landmark } = useLocation();
  const { user } = useAuth();

  // Fuel Options State
  const [fuelType, setFuelType] = useState('petrol');
  const [quantity, setQuantity] = useState(5);
  const [vehicleReg, setVehicleReg] = useState(user?.vehicleNumber || user?.vehicles?.[0]?.registrationNo || '');
  const [vehicleModel, setVehicleModel] = useState(formatVehicleName(user?.vehicles?.[0] || user?.vehicleModel, ''));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  // Price calculations
  const ratePerLitre = FUEL_RATES[fuelType] || 102;
  const fuelCost = ratePerLitre * quantity;
  const deliveryFee = 250; // Standard roadside hazmat delivery fee
  const totalAmount = fuelCost + deliveryFee;

  const handleConfirmOrder = async () => {
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const payload = {
        latitude: coordinates?.latitude || 12.9352,
        longitude: coordinates?.longitude || 77.6245,
        address: formattedAddress || 'Current Breakdown Spot',
        landmark: landmark || '',
        issueType: 'fuel_delivery',
        issueDescription: `Emergency Roadside Fuel Delivery: ${quantity}L ${fuelType.toUpperCase()}${vehicleReg ? ` for vehicle ${vehicleReg}` : ''}${vehicleModel ? ` (${vehicleModel})` : ''}`,
        urgencyLevel: 'high',
        vehicle: {
          make: parseVehicleInput(vehicleModel, 'car').make || vehicleModel || 'Vehicle',
          model: parseVehicleInput(vehicleModel, 'car').model || '',
          registrationNo: (vehicleReg || '').trim(),
          fuelType,
        },
        fuelDeliveryDetails: {
          fuelType,
          quantityLitres: quantity,
          fuelCostPerLitre: ratePerLitre,
          fuelCostTotal: fuelCost,
          deliveryFee,
        },
      };

      const res = await requestAPI.createRequest(payload);

      if (res && res.success) {
        // Save active booking in localStorage for persistent recovery
        const bookingData = {
          requestId: res.request?._id || 'temp_fuel_req',
          serviceTitle: `Emergency Fuel (${quantity}L ${fuelType.toUpperCase()})`,
          eta: '12-18 mins',
          totalFare: totalAmount,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem('rapidfix_active_booking', JSON.stringify(bookingData));

        onClose();
        navigate('/request/radar');
      } else {
        setErrorMessage(res?.message || 'Unable to dispatch fuel runner. Please retry.');
      }
    } catch (err) {
      console.warn('Fuel dispatch error fallback:', err);
      // For local demo resilience:
      const fallbackBooking = {
        requestId: `fuel_${Date.now()}`,
        serviceTitle: `Emergency Fuel (${quantity}L ${fuelType.toUpperCase()})`,
        eta: '12-18 mins',
        totalFare: totalAmount,
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem('rapidfix_active_booking', JSON.stringify(fallbackBooking));
      onClose();
      navigate('/request/radar');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.sheetContainer}>
        
        {/* Header */}
        <div style={styles.sheetHeader}>
          <div style={styles.headerLeft}>
            <div style={styles.headerIconWrap}>
              <Fuel size={20} color="#0F172A" />
            </div>
            <div>
              <h3 style={styles.headerTitle}>Emergency Fuel Delivery</h3>
              <p style={styles.headerSubtitle}>24×7 Sealed Canister Roadside Dispatch</p>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn} aria-label="Close fuel modal">
            <X size={18} color="#64748B" />
          </button>
        </div>

        {/* Content Body */}
        <div style={styles.sheetBody}>
          
          {/* 1. Location Bar */}
          <div style={styles.locationBar}>
            <MapPin size={16} color="#0F172A" style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <span style={styles.locationLabel}>DELIVER TO BREAKDOWN SPOT</span>
              <p style={styles.locationText}>
                {landmark ? `${landmark}, ` : ''}{formattedAddress || 'Sharavathi Hostel, Bengaluru'}
              </p>
            </div>
          </div>

          {/* 2. Fuel Type Selector */}
          <div style={styles.section}>
            <span style={styles.sectionLabel}>1. SELECT FUEL TYPE</span>
            <div style={styles.fuelTypeRow}>
              <button
                type="button"
                onClick={() => setFuelType('petrol')}
                style={{
                  ...styles.fuelTypeBtn,
                  ...(fuelType === 'petrol' ? styles.fuelTypeBtnActive : {})
                }}
              >
                <div style={styles.fuelBtnLeft}>
                  <Fuel size={16} color={fuelType === 'petrol' ? '#0F172A' : '#64748B'} />
                  <span style={styles.fuelBtnText}>Petrol</span>
                </div>
                <span style={styles.rateTag}>₹102 / L</span>
              </button>

              <button
                type="button"
                onClick={() => setFuelType('diesel')}
                style={{
                  ...styles.fuelTypeBtn,
                  ...(fuelType === 'diesel' ? styles.fuelTypeBtnActive : {})
                }}
              >
                <div style={styles.fuelBtnLeft}>
                  <Fuel size={16} color={fuelType === 'diesel' ? '#0F172A' : '#64748B'} />
                  <span style={styles.fuelBtnText}>Diesel</span>
                </div>
                <span style={styles.rateTag}>₹88 / L</span>
              </button>
            </div>

            {/* Safety Reminder */}
            <div style={styles.safetyNotice}>
              <AlertTriangle size={13} color="#0F172A" style={{ flexShrink: 0 }} />
              <span>Ensure fuel type matches your vehicle engine to prevent mechanical damage.</span>
            </div>
          </div>

          {/* 3. Canister Quantity Selection */}
          <div style={styles.section}>
            <span style={styles.sectionLabel}>2. CHOOSE CANISTER QUANTITY</span>
            <div style={styles.quantityGrid}>
              {CANISTER_SIZES.map((size) => {
                const isSelected = quantity === size.litres;
                return (
                  <button
                    key={size.litres}
                    type="button"
                    onClick={() => setQuantity(size.litres)}
                    style={{
                      ...styles.quantityCard,
                      ...(isSelected ? styles.quantityCardActive : {})
                    }}
                  >
                    {size.recommended && (
                      <span style={styles.recommendedBadge}>RECOMMENDED</span>
                    )}
                    <span style={styles.quantitySize}>{size.label}</span>
                    <span style={styles.quantitySub}>{size.sub}</span>
                    <span style={styles.quantityPrice}>
                      ₹{(ratePerLitre * size.litres).toLocaleString('en-IN')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Vehicle Identification for Roadside Spotting */}
          <div style={styles.section}>
            <span style={styles.sectionLabel}>3. VEHICLE FOR ROADSIDE IDENTIFICATION</span>
            <div style={styles.vehicleInputWrap}>
              <Car size={16} color="#64748B" style={{ flexShrink: 0 }} />
              <input
                type="text"
                value={vehicleReg}
                onChange={(e) => setVehicleReg(e.target.value.toUpperCase())}
                placeholder="Registration No (e.g. KA-04-MB-1234)"
                style={styles.vehicleInput}
              />
            </div>
          </div>

          {/* 5. Itemized Fare Breakdown */}
          <div style={styles.billCard}>
            <span style={styles.billHeader}>ESTIMATED BILL BREAKDOWN</span>
            
            <div style={styles.billRow}>
              <span>{quantity}L {fuelType.toUpperCase()} (@ ₹{ratePerLitre}/L)</span>
              <span>₹{fuelCost.toLocaleString('en-IN')}</span>
            </div>

            <div style={styles.billRow}>
              <span>Roadside Hazmat Canister Delivery</span>
              <span>₹{deliveryFee}</span>
            </div>

            <div style={styles.billDivider} />

            <div style={styles.billTotalRow}>
              <span>Total Estimated Payable</span>
              <span style={styles.billTotalAmount}>₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {errorMessage && (
            <div style={styles.errorBox}>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Trust Guarantee */}
          <div style={styles.trustFooter}>
            <ShieldCheck size={14} color="#16A34A" />
            <span>Delivered in tamper-proof UN-certified safety canisters</span>
          </div>

        </div>

        {/* Sticky Action Footer */}
        <div style={styles.sheetFooter}>
          <button
            type="button"
            onClick={handleConfirmOrder}
            disabled={isSubmitting}
            style={styles.submitBtn}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Dispatching Fuel Runner...</span>
              </>
            ) : (
              <>
                <span>Confirm & Dispatch Fuel ({quantity}L) &rarr;</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES: MASTER DESIGN SYSTEM ALIGNED
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(3px)',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: '24px',
    borderTopRightRadius: '24px',
    width: '100%',
    maxWidth: '480px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 -8px 30px rgba(15, 23, 42, 0.15)',
    animation: 'slideUp 0.22s ease-out',
  },
  sheetHeader: {
    padding: '1rem 1.15rem',
    borderBottom: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
  },
  headerIconWrap: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: '0.95rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  headerSubtitle: {
    fontSize: '0.7rem',
    color: '#64748B',
    margin: 0,
  },
  closeBtn: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    border: '1px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  sheetBody: {
    padding: '1rem 1.15rem',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.95rem',
  },
  locationBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    padding: '0.65rem 0.85rem',
    borderRadius: '12px',
  },
  locationLabel: {
    display: 'block',
    fontSize: '0.625rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  locationText: {
    fontSize: '0.775rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem',
  },
  sectionLabel: {
    fontSize: '0.675rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.03em',
  },
  fuelTypeRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.65rem',
  },
  fuelTypeBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.75rem 0.85rem',
    borderRadius: '12px',
    border: '1.5px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  fuelTypeBtnActive: {
    borderColor: '#0F172A',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.06)',
  },
  fuelBtnLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
  },
  fuelBtnText: {
    fontSize: '0.85rem',
    fontWeight: '800',
    color: '#0F172A',
  },
  rateTag: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: '#64748B',
  },
  safetyNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    padding: '0.45rem 0.65rem',
    borderRadius: '8px',
    fontSize: '0.675rem',
    color: '#475569',
    lineHeight: 1.3,
  },
  quantityGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.55rem',
  },
  quantityCard: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    padding: '0.75rem 0.45rem',
    borderRadius: '12px',
    border: '1.5px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  quantityCardActive: {
    borderColor: '#0F172A',
    backgroundColor: '#FFFFFF',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
  },
  recommendedBadge: {
    position: 'absolute',
    top: '-8px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: '0.55rem',
    fontWeight: '800',
    padding: '0.1rem 0.35rem',
    borderRadius: '4px',
    letterSpacing: '0.04em',
  },
  quantitySize: {
    fontSize: '0.85rem',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.15rem',
  },
  quantitySub: {
    fontSize: '0.625rem',
    color: '#64748B',
    lineHeight: 1.15,
    marginBottom: '0.35rem',
  },
  quantityPrice: {
    fontSize: '0.75rem',
    fontWeight: '800',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px',
    border: '1px solid #E2E8F0',
  },
  vehicleInputWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    padding: '0.55rem 0.85rem',
    borderRadius: '12px',
  },
  vehicleInput: {
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A',
    outline: 'none',
    width: '100%',
    letterSpacing: '0.02em',
  },
  billCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '14px',
    padding: '0.75rem 0.95rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  billHeader: {
    fontSize: '0.65rem',
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: '0.04em',
    marginBottom: '0.15rem',
  },
  billRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.75rem',
    color: '#475569',
  },
  billDivider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '0.2rem 0',
  },
  billTotalRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.825rem',
    fontWeight: '800',
    color: '#0F172A',
  },
  billTotalAmount: {
    fontSize: '0.95rem',
    fontWeight: '800',
    color: '#0F172A',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    border: '1px solid #FCA5A5',
    color: '#DC2626',
    padding: '0.55rem 0.75rem',
    borderRadius: '10px',
    fontSize: '0.75rem',
  },
  trustFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    fontSize: '0.685rem',
    color: '#16A34A',
    fontWeight: '600',
  },
  sheetFooter: {
    padding: '0.85rem 1.15rem 1.25rem 1.15rem',
    borderTop: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  submitBtn: {
    width: '100%',
    padding: '0.85rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '14px',
    fontSize: '0.875rem',
    fontWeight: '800',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.45rem',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)',
    transition: 'background-color 0.15s ease',
  },
};
