/**
 * ============================================================================
 * FILE: server/services/financialService.js
 * ============================================================================
 *
 * AUTHORITATIVE CANONICAL FINANCIAL CALCULATION ENGINE
 * RapidFix Trust-Based Real-Time Roadside Assistance Platform
 *
 * Mandatory Principles:
 * 1. Decimal-Safe / Paise-Preserving: All monetary operations execute in integer
 *    paise (1 INR = 100 paise) to prevent IEEE 754 floating-point drift.
 * 2. Whole-Rupee Rounding Prohibited: Paise are preserved in all breakdowns.
 * 3. Exact Reconciliation Invariants:
 *    - CGST + SGST === Total GST
 *    - Taxable Base + Total GST + Tip === Customer Total
 * 4. Decision 1 Compliant:
 *    - 15% Platform Commission applied to Labor ONLY.
 *    - Approved Parts passed through at 100% (0% commission).
 *    - Customer Tips passed through at 100% (0% commission, excluded from tax).
 * 5. Decision 2 Compliant:
 *    - Clear separation of Platform Revenue vs Tax Fiduciary Liability.
 *    - Auditable Cash Collection and Remittance tracking.
 * ============================================================================
 */

const VEHICLE_TIER_RATES = {
  bike: 0.07,     // 7% Platform Fee
  scooter: 0.08,  // 8% Platform Fee
  car: 0.10,      // 10% Platform Fee
  suv: 0.12,      // 12% Platform Fee
  other: 0.10,    // 10% Fallback
};

const DEFAULT_PLATFORM_RATE = 0.10;
const GST_RATE = 0.18;
const CGST_RATE = 0.09;
const MECHANIC_COMMISSION_RATE = 0.15;

/**
 * Converts INR (Rupees) into Integer Paise safely.
 * Rejects negative, NaN, non-finite, and malformed inputs.
 */
function toPaise(amount) {
  if (amount === undefined || amount === null || amount === '') return 0;
  const num = Number(amount);
  if (isNaN(num) || !isFinite(num) || num < 0) {
    throw new Error(`Invalid monetary amount: ${amount}. Must be non-negative finite number.`);
  }
  // Math.round handles half-paise rounding upward
  return Math.round(num * 100);
}

/**
 * Converts Integer Paise into Rupees formatted to 2 decimal places.
 */
function fromPaise(paise) {
  if (isNaN(paise) || !isFinite(paise)) return 0;
  return Number((paise / 100).toFixed(2));
}

/**
 * Resolves the vehicle tier rate deterministically.
 */
function getVehicleTierRate(vehicleCategory) {
  if (!vehicleCategory || typeof vehicleCategory !== 'string') {
    return DEFAULT_PLATFORM_RATE;
  }
  const key = vehicleCategory.trim().toLowerCase();
  return VEHICLE_TIER_RATES[key] !== undefined ? VEHICLE_TIER_RATES[key] : DEFAULT_PLATFORM_RATE;
}

/**
 * Filter approved consumable parts only.
 * Rejects pending, rejected, or unapproved parts from billable totals.
 */
function extractApprovedPartsTotal(consumableParts = []) {
  if (!Array.isArray(consumableParts) || consumableParts.length === 0) {
    return { approvedPartsPaise: 0, approvedParts: [] };
  }

  const approvedParts = consumableParts.filter((p) => p && p.status === 'approved');
  const approvedPartsPaise = approvedParts.reduce((sum, p) => {
    return sum + toPaise(p.price || 0);
  }, 0);

  return { approvedPartsPaise, approvedParts };
}

/**
 * CANONICAL CALCULATION ENGINE
 *
 * @param {Object} params
 * @param {number} params.labor - Base labor / service charge
 * @param {Array|number} params.parts - Array of consumable parts or pre-summed parts
 * @param {string} params.vehicleCategory - 'bike' | 'scooter' | 'car' | 'suv' | other
 * @param {number} [params.tip=0] - Customer gratuity
 * @returns {Object} Full authoritative financial breakdown
 */
function calculateFinancialBreakdown({ labor, parts, vehicleCategory, tip = 0 }) {
  const laborPaise = toPaise(labor);

  let approvedPartsPaise = 0;
  if (Array.isArray(parts)) {
    approvedPartsPaise = extractApprovedPartsTotal(parts).approvedPartsPaise;
  } else if (parts !== undefined && parts !== null) {
    approvedPartsPaise = toPaise(parts);
  }

  const tipPaise = toPaise(tip);
  const platformFeeRate = getVehicleTierRate(vehicleCategory);

  // 1. Gross Work Subtotal = Labor + Approved Parts
  const grossWorkPaise = laborPaise + approvedPartsPaise;

  // 2. Customer Platform Fee = round(Gross Work * Rate)
  const customerPlatformFeePaise = Math.round(grossWorkPaise * platformFeeRate);

  // 3. Taxable Base = Gross Work + Customer Platform Fee
  const taxableBasePaise = grossWorkPaise + customerPlatformFeePaise;

  // 4. Statutory GST (18%)
  const totalGstPaise = Math.round(taxableBasePaise * GST_RATE);

  // 5. CGST (9%) and SGST (9%) with exact reconciliation: CGST + SGST === Total GST
  const cgstPaise = Math.round(taxableBasePaise * CGST_RATE);
  const sgstPaise = totalGstPaise - cgstPaise;

  // 6. Customer Total (GMV) = Taxable Base + Total GST + Tip
  const customerTotalPaise = taxableBasePaise + totalGstPaise + tipPaise;

  // 7. Decision 1: Mechanic Commission = 15% of LABOR ONLY
  const mechanicCommissionPaise = Math.round(laborPaise * MECHANIC_COMMISSION_RATE);

  // 8. Decision 1: Mechanic Net Take-Home = (Labor - Commission) + Parts (100%) + Tip (100%)
  const mechanicNetEarningsPaise = (laborPaise - mechanicCommissionPaise) + approvedPartsPaise + tipPaise;

  // 9. Decision 2: Settlement Breakdown for Cash Collections
  const platformRevenueObligationPaise = customerPlatformFeePaise + mechanicCommissionPaise;
  const taxRemittanceObligationPaise = totalGstPaise;
  const totalCashRemittanceObligationPaise = platformRevenueObligationPaise + taxRemittanceObligationPaise;

  return {
    // Rupee Values (Paise-Preserving to 2 decimal places)
    laborCharge: fromPaise(laborPaise),
    partsCharge: fromPaise(approvedPartsPaise),
    grossWorkSubtotal: fromPaise(grossWorkPaise),
    platformFeeRate,
    platformFeePercent: Math.round(platformFeeRate * 100),
    platformFee: fromPaise(customerPlatformFeePaise),
    convenienceFee: fromPaise(customerPlatformFeePaise), // backward-compatible alias
    taxableAmount: fromPaise(taxableBasePaise),
    totalGst: fromPaise(totalGstPaise),
    gst: fromPaise(totalGstPaise),
    cgst: fromPaise(cgstPaise),
    sgst: fromPaise(sgstPaise),
    tip: fromPaise(tipPaise),
    customerTotal: fromPaise(customerTotalPaise),
    finalFare: fromPaise(customerTotalPaise),

    // Partner Accounting (Decision 1)
    mechanicCommissionRate: MECHANIC_COMMISSION_RATE,
    mechanicCommission: fromPaise(mechanicCommissionPaise),
    mechanicNetPayout: fromPaise(mechanicNetEarningsPaise),
    netMechanicPayout: fromPaise(mechanicNetEarningsPaise),

    // Cash Accounting & Settlement Obligations (Decision 2)
    platformRevenueObligation: fromPaise(platformRevenueObligationPaise),
    taxRemittanceObligation: fromPaise(taxRemittanceObligationPaise),
    totalCashRemittanceObligation: fromPaise(totalCashRemittanceObligationPaise),

    // Raw Integer Paise (for internal audit assertion & math proof)
    _paise: {
      labor: laborPaise,
      parts: approvedPartsPaise,
      grossWork: grossWorkPaise,
      platformFee: customerPlatformFeePaise,
      taxableBase: taxableBasePaise,
      totalGst: totalGstPaise,
      cgst: cgstPaise,
      sgst: sgstPaise,
      tip: tipPaise,
      customerTotal: customerTotalPaise,
      mechanicCommission: mechanicCommissionPaise,
      mechanicNet: mechanicNetEarningsPaise,
      totalCashRemittanceObligation: totalCashRemittanceObligationPaise,
    },
  };
}

/**
 * Calculates initial estimated dispatch fare (server-authoritative).
 */
function calculateEstimatedFare({ labor, vehicleCategory }) {
  const breakdown = calculateFinancialBreakdown({
    labor,
    parts: 0,
    vehicleCategory,
    tip: 0,
  });

  return {
    estimatedFare: breakdown.customerTotal,
    laborCharge: breakdown.laborCharge,
    platformFee: breakdown.platformFee,
    platformFeeRate: breakdown.platformFeeRate,
    gst: breakdown.gst,
    cgst: breakdown.cgst,
    sgst: breakdown.sgst,
  };
}

module.exports = {
  VEHICLE_TIER_RATES,
  DEFAULT_PLATFORM_RATE,
  GST_RATE,
  CGST_RATE,
  MECHANIC_COMMISSION_RATE,
  toPaise,
  fromPaise,
  getVehicleTierRate,
  extractApprovedPartsTotal,
  calculateFinancialBreakdown,
  calculateEstimatedFare,
};

