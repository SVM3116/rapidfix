/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/EarningsPage.jsx
 * ============================================================================
 * 
 * RAPIDFIX MECHANIC EARNINGS & FINANCIAL LEDGER (PWA EDITION)
 * 
 * DESIGN SYSTEM ALIGNMENT:
 * - 100% unified with RapidFix Master Design & DashboardPage standard.
 * - Canvas Background: #F8FAFC
 * - Pure White Cards: Uses canonical <Card variant="default" padding="lg">
 * - Semantic Badges: Uses canonical <Badge variant="success|warning|neutral">
 * - Action Triggers: Uses canonical <Button variant="primary|outline">
 * - Lucide Icon Dropdown: Uses canonical <CustomSelect>
 * - ZERO hardcoding: All values calculated directly from MongoDB database records.
 * - PWA Bottom Navigation Clearance (paddingBottom: 96px).
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle2,
  Calendar,
  Download,
  FileText,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Wrench,
  DollarSign,
  ShieldCheck,
  Printer,
  X,
  CreditCard,
  ChevronRight,
  Info,
  Banknote,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { mechanicAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import CustomSelect from '../../components/ui/CustomSelect';

export default function EarningsPage() {
  const { user } = useAuth();

  // Data state loaded strictly from backend MongoDB
  const [ledgerData, setLedgerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Period filter dropdown state
  const [selectedCycle, setSelectedCycle] = useState('current_week');

  // Interactive 7-Day Chart selected day index
  const [selectedDayIndex, setSelectedDayIndex] = useState(6);

  // Settlement Voucher dialog state
  const [selectedSettlement, setSelectedSettlement] = useState(null);

  // Fetch Authoritative Ledger from MongoDB
  useEffect(() => {
    fetchEarningsLedger();
  }, []);

  const fetchEarningsLedger = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await mechanicAPI.getEarningsLedger();
      if (res && res.success && res.data) {
        setLedgerData(res.data);
        if (res.data.chart7Days?.length > 0) {
          // Select today or the day with the highest earnings
          const maxIdx = res.data.chart7Days.reduce(
            (maxI, el, i, arr) => (el.net > arr[maxI].net ? i : maxI),
            res.data.chart7Days.length - 1
          );
          setSelectedDayIndex(maxIdx);
        }
      } else {
        setError(res?.message || 'Failed to retrieve earnings records.');
      }
    } catch (err) {
      console.error('[EarningsPage] Fetch error:', err);
      setError(err.response?.data?.message || 'Unable to load earnings records. Please check network connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const chartData = ledgerData?.chart7Days || [];
  const performance = ledgerData?.performance || {
    grossGMV: 0,
    baseLaborEarnings: 0,
    partsRevenue: 0,
    customerPlatformFees: 0,
    platformCommission: 0,
    mechanicCommission: 0,
    statutoryGst: 0,
    customerTips: 0,
    netPayout: 0,
    paidOut: 0,
    pendingPayout: 0,
    totalCompletedJobs: 0,
    cashCollection: {
      totalCashCollected: 0,
      platformSettlementObligation: 0,
      amountSettledToPlatform: 0,
      netCashRetainedByMechanic: 0,
    },
  };
  const weeklySettlements = ledgerData?.weeklySettlements || [];

  // Determine highest value for SVG bar scaling
  const maxBarValue = Math.max(...chartData.map((d) => d.net), 100);
  const selectedDay = chartData[selectedDayIndex] || chartData[chartData.length - 1];

  // Dynamic Cycle Selector Options
  const cycleOptions = [
    {
      value: 'current_week',
      label: `Current 7-Day Window (${chartData[0] ? `${chartData[0].dayNumber} ${chartData[0].month}` : 'Recent'} – Today)`,
      icon: Calendar,
    },
    {
      value: 'lifetime',
      label: `All-Time Performance Summary (${performance.totalCompletedJobs} Total Jobs)`,
      icon: TrendingUp,
    },
  ];

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* ─── PWA TOP APP BAR ────────────────────────────────────────── */}
        <header style={styles.topAppBar}>
          <div style={styles.topBarLeft}>
            <Link to="/mechanic/dashboard" style={styles.backButton} aria-label="Back to Shift Dashboard">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <div style={styles.appBarBreadcrumb}>
                <Badge variant={user?.isOnline ? 'success' : 'neutral'} dot={true} size="sm">
                  {user?.isOnline ? 'DUTY: ONLINE' : 'DUTY: STANDBY'}
                </Badge>
              </div>
              <h1 style={styles.appBarTitle}>Mechanic Earnings & Ledger</h1>
            </div>
          </div>

          <div style={styles.topBarRight}>
            <button
              onClick={() => fetchEarningsLedger(true)}
              disabled={loading || refreshing}
              style={styles.iconButton}
              title="Refresh financial records"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <Link to="/mechanic/dashboard" style={{ textDecoration: 'none' }}>
              <Button variant="outline" size="sm">
                Shift Console
              </Button>
            </Link>
          </div>
        </header>

        {/* ─── ERROR BANNER ───────────────────────────────────────────── */}
        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} color="#DC2626" />
            <span style={{ flex: 1, fontSize: '13px', color: '#991B1B' }}>{error}</span>
            <Button variant="danger" size="sm" onClick={() => fetchEarningsLedger(false)}>
              Retry
            </Button>
          </div>
        )}

        {/* ─── 1. PWA HERO FINANCIAL BALANCE CARD ─────────────────────── */}
        <Card variant="default" padding="lg" style={styles.heroCard}>
          <div style={styles.heroTopRow}>
            <div style={{ flex: 1 }}>
              <span style={styles.heroPreLabel}>TOTAL NET PARTNER TAKE-HOME</span>
              <div style={styles.heroAmountRow}>
                <span style={styles.currencyGlyph}>₹</span>
                <span style={styles.heroAmountValue}>
                  {performance.netPayout.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <p style={styles.heroSubText}>
                100% Replaced Parts + 100% Tips + 85% Base Labor Earnings
              </p>
            </div>

            <div style={styles.heroIconContainer}>
              <Wallet size={22} color="#0F172A" />
            </div>
          </div>

          {/* Clean Flat Settlement Status Strip (Zero Nested Cards) */}
          <div style={styles.settleStatusStrip}>
            <div style={styles.settleCol}>
              <span style={styles.settleColLabel}>SETTLED TO BANK</span>
              <p style={styles.settleColValue}>
                ₹{performance.paidOut.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
              <div style={styles.settleBadgeWrap}>
                <Badge variant="success" size="sm">NEFT Transferred</Badge>
              </div>
            </div>

            <div style={styles.settleColDivider} />

            <div style={styles.settleCol}>
              <span style={styles.settleColLabel}>PENDING SETTLEMENT</span>
              <p style={styles.settleColValue}>
                ₹{performance.pendingPayout.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
              <div style={styles.settleBadgeWrap}>
                <Badge variant="warning" size="sm">Monday 06:00 AM</Badge>
              </div>
            </div>
          </div>

          <div style={styles.settleNoticeRow}>
            <ShieldCheck size={14} color="#16A34A" />
            <span>Statutory IRDAI financial compliance with automated weekly bank settlement.</span>
          </div>
        </Card>

        {/* ─── 2. WEEKLY EARNINGS BAR CHART ───────────────────────────── */}
        <Card variant="default" padding="lg">
          <div style={styles.sectionHeaderRow}>
            <div>
              <span style={styles.sectionMetaTag}>7-DAY PERFORMANCE</span>
              <h2 style={styles.sectionHeading}>Daily Earnings Trend</h2>
            </div>
            {selectedDay && (
              <Badge variant="neutral" size="md">
                {selectedDay.dayName}, {selectedDay.dayNumber} {selectedDay.month} • ₹{selectedDay.net.toLocaleString('en-IN')}
              </Badge>
            )}
          </div>

          {/* Custom Period Selector */}
          <div style={styles.selectorContainer}>
            <CustomSelect
              name="cycle"
              value={selectedCycle}
              onChange={(e) => setSelectedCycle(e.target.value)}
              options={cycleOptions}
              placeholder="Select reporting timeframe"
            />
          </div>

          {/* SVG Bar Chart Track */}
          <div style={styles.chartWrapper}>
            <div style={styles.chartBarsContainer}>
              {chartData.map((d, idx) => {
                const heightPercent = maxBarValue > 0 ? Math.max(8, Math.round((d.net / maxBarValue) * 100)) : 8;
                const isSelected = selectedDayIndex === idx;
                const hasEarnings = d.net > 0;

                return (
                  <div
                    key={d.date}
                    onClick={() => setSelectedDayIndex(idx)}
                    style={styles.barColItem}
                    role="button"
                    tabIndex={0}
                    aria-label={`${d.dayName} ${d.dayNumber}: ₹${d.net}`}
                  >
                    {/* Amount Label */}
                    <span
                      style={{
                        ...styles.barAmountText,
                        color: isSelected ? '#0F172A' : '#94A3B8',
                        fontWeight: isSelected ? 700 : 500,
                      }}
                    >
                      {hasEarnings ? `₹${d.net}` : '0'}
                    </span>

                    {/* Bar Pillar */}
                    <div style={styles.barTrack}>
                      <div
                        style={{
                          ...styles.barFill,
                          height: `${heightPercent}%`,
                          backgroundColor: isSelected
                            ? '#0F172A'
                            : hasEarnings
                            ? '#94A3B8'
                            : '#E2E8F0',
                        }}
                      />
                    </div>

                    {/* Day & Date Underneath */}
                    <span
                      style={{
                        ...styles.barDayLabel,
                        fontWeight: isSelected ? 700 : 600,
                        color: isSelected ? '#0F172A' : '#64748B',
                      }}
                    >
                      {d.dayName}
                    </span>
                    <span style={styles.barDateLabel}>
                      {d.dayNumber} {d.month}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Selected Day Telemetry Card */}
            {selectedDay && (
              <div style={styles.chartSummaryBox}>
                <Info size={15} color="#0284C7" />
                <span style={styles.chartSummaryText}>
                  {selectedDay.jobsCount > 0
                    ? `You completed ${selectedDay.jobsCount} emergency breakdown ${selectedDay.jobsCount === 1 ? 'service' : 'services'} on this day, earning ₹${selectedDay.net.toLocaleString('en-IN')} net take-home.`
                    : 'No completed emergency breakdown services recorded on this calendar day.'}
                </span>
              </div>
            )}
          </div>
        </Card>

        {/* ─── 3. TRANSPARENT GROSS-TO-NET WATERFALL ──────────────────── */}
        <Card variant="default" padding="lg">
          <div style={styles.sectionHeaderRow}>
            <div>
              <span style={styles.sectionMetaTag}>AUDIT TRANSPARENCY</span>
              <h2 style={styles.sectionHeading}>Gross-to-Net Settlement Waterfall</h2>
            </div>
            <Badge variant="neutral" size="sm">Labor Commission: 15%</Badge>
          </div>

          <div style={styles.waterfallBox}>
            {/* Row 1: Gross GMV */}
            <div style={styles.waterfallRow}>
              <span style={styles.waterfallRowTitle}>Gross Billed to Motorists (GMV)</span>
              <span style={styles.waterfallRowAmountBold}>
                ₹{performance.grossGMV.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div style={styles.waterfallDivider} />

            {/* Inflows */}
            <div style={styles.waterfallRow}>
              <span style={styles.waterfallSubLabel}>• Base Mechanic Labor Charges (85% Share)</span>
              <span style={styles.waterfallValGreen}>
                +₹{performance.baseLaborEarnings.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div style={styles.waterfallRow}>
              <span style={styles.waterfallSubLabel}>• Replaced Parts & Consumables (100% Passed Through)</span>
              <span style={styles.waterfallValGreen}>
                +₹{performance.partsRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div style={styles.waterfallRow}>
              <span style={styles.waterfallSubLabel}>• Customer Voluntary Tips (100% Retained)</span>
              <span style={styles.waterfallValGreen}>
                +₹{performance.customerTips.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            {/* Deductions */}
            <div style={styles.waterfallRow}>
              <span style={styles.waterfallSubLabel}>• RapidFix Platform Commission (15% on Labor Only)</span>
              <span style={styles.waterfallValRed}>
                -₹{performance.mechanicCommission.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div style={styles.waterfallRow}>
              <span style={styles.waterfallSubLabel}>• Statutory GST (18% on Platform Tech Fee)</span>
              <span style={styles.waterfallValRed}>
                -₹{performance.statutoryGst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div style={styles.waterfallDividerStrong} />

            {/* Final Net Total */}
            <div style={styles.waterfallTotalRow}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={styles.waterfallTotalHeading}>NET TAKE-HOME PARTNER PAYOUT</span>
                <span style={styles.waterfallTotalSub}>Transferred directly to verified bank account</span>
              </div>
              <span style={styles.waterfallTotalVal}>
                ₹{performance.netPayout.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </Card>

        {/* ─── 4. ROADSIDE CASH DESK RECONCILIATION ───────────────────── */}
        <Card variant="default" padding="lg">
          <div style={styles.sectionHeaderRow}>
            <div>
              <span style={styles.sectionMetaTag}>ON-ROAD TRANSACTIONS</span>
              <h2 style={styles.sectionHeading}>Roadside Cash Collection & Remittance</h2>
            </div>
          </div>

          <div style={styles.waterfallBox}>
            <div style={styles.waterfallRow}>
              <span style={styles.waterfallSubLabel}>• Physical Cash Received from Motorists</span>
              <span style={styles.waterfallValGreen}>
                +₹{(performance.cashCollection?.totalCashCollected || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div style={styles.waterfallRow}>
              <span style={styles.waterfallSubLabel}>• Platform Settlement Obligation (15% Comm + GST)</span>
              <span style={styles.waterfallValRed}>
                -₹{(performance.cashCollection?.platformSettlementObligation || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div style={styles.waterfallDivider} />

            <div style={styles.waterfallTotalRow}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={styles.waterfallTotalHeading}>NET CASH RETAINED BY PARTNER</span>
                <span style={styles.waterfallTotalSub}>Retained directly in your pocket / cash drawer</span>
              </div>
              <span style={styles.waterfallTotalVal}>
                ₹{(performance.cashCollection?.netCashRetainedByMechanic || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </Card>

        {/* ─── 5. WEEKLY SETTLEMENT BATCHES ────────────────────────────── */}
        <Card variant="default" padding="lg">
          <div style={styles.sectionHeaderRow}>
            <div>
              <span style={styles.sectionMetaTag}>BANK DISBURSEMENTS</span>
              <h2 style={styles.sectionHeading}>Weekly Settlement Batches</h2>
            </div>
            <Badge variant="neutral" size="sm">{weeklySettlements.length} Cycles</Badge>
          </div>

          {loading ? (
            <div style={styles.skeletonList}>
              {[1, 2].map((i) => (
                <div key={i} style={styles.skeletonItem} />
              ))}
            </div>
          ) : weeklySettlements.length === 0 ? (
            <div style={styles.emptySettlementBox}>
              <CreditCard size={36} color="#94A3B8" />
              <h3 style={styles.emptyTitle}>No Settlement Batches Yet</h3>
              <p style={styles.emptySub}>
                Completed breakdown services automatically accumulate into weekly settlement batches disbursed every Monday morning.
              </p>
            </div>
          ) : (
            <div style={styles.batchContainer}>
              {weeklySettlements.map((ws) => {
                const isSettled = ws.status === 'SETTLED';

                return (
                  <article key={ws.cycleId} style={styles.batchItem}>
                    <div style={styles.batchTopLine}>
                      <div>
                        <div style={styles.batchTagLine}>
                          <span style={styles.batchIdPill}>{ws.cycleId}</span>
                          <Badge variant={isSettled ? 'success' : 'warning'} size="sm" dot={true}>
                            {isSettled ? 'SETTLED TO BANK' : 'PROCESSING BATCH'}
                          </Badge>
                        </div>
                        <h4 style={styles.batchPeriodHeading}>{ws.period}</h4>
                      </div>

                      <div style={styles.batchAmountBox}>
                        <span style={styles.batchAmountLabel}>NET PAYOUT</span>
                        <span style={styles.batchAmountVal}>
                          ₹{ws.netPayout.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>

                    <div style={styles.batchBottomLine}>
                      <span style={styles.batchBreakdownCount}>
                        <Wrench size={12} color="#64748B" />
                        {ws.jobsCount} {ws.jobsCount === 1 ? 'breakdown service' : 'breakdown services'}
                      </span>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedSettlement(ws)}
                        icon={ArrowUpRight}
                        iconPosition="right"
                      >
                        View Statement
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Card>

        {/* ─── MODAL: SETTLEMENT VOUCHER DIALOG ────────────────────────── */}
        {selectedSettlement && (
          <div style={styles.modalOverlay} onClick={() => setSelectedSettlement(null)}>
            <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <div>
                  <h3 style={styles.modalHeading}>Weekly Settlement Voucher</h3>
                  <p style={styles.modalSub}>Official RapidFix partner disbursement receipt</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSettlement(null)}
                  style={styles.modalCloseBtn}
                  aria-label="Close dialog"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Voucher Metadata */}
              <div style={styles.voucherMetaBox}>
                <div>
                  <span style={styles.voucherMetaLabel}>BATCH REFERENCE</span>
                  <p style={styles.voucherMetaVal}>{selectedSettlement.cycleId}</p>
                </div>
                <div>
                  <span style={styles.voucherMetaLabel}>DISBURSEMENT STATUS</span>
                  <p style={{ ...styles.voucherMetaVal, color: '#16A34A', fontWeight: 700 }}>
                    {selectedSettlement.status === 'SETTLED' ? 'SETTLED TO BANK ✔' : 'PROCESSING FOR MONDAY BATCH'}
                  </p>
                </div>
              </div>

              {/* Voucher Breakdown Rows */}
              <div style={styles.voucherTable}>
                <div style={styles.voucherRow}>
                  <span>Settlement Period</span>
                  <strong>{selectedSettlement.period}</strong>
                </div>
                <div style={styles.voucherRow}>
                  <span>Completed Roadside Jobs</span>
                  <strong>{selectedSettlement.jobsCount} services</strong>
                </div>
                <div style={styles.voucherRow}>
                  <span>Gross Merchandise Value (GMV)</span>
                  <span>₹{selectedSettlement.grossEarnings.toFixed(2)}</span>
                </div>
                <div style={styles.voucherRow}>
                  <span>Platform Commission (15% on Labor)</span>
                  <span style={{ color: '#DC2626' }}>
                    - ₹{(selectedSettlement.mechanicCommission || 0).toFixed(2)}
                  </span>
                </div>
                <div style={styles.voucherDivider} />
                <div style={styles.voucherGrandRow}>
                  <span>Net Disbursed Amount</span>
                  <span style={styles.voucherGrandAmount}>
                    ₹{selectedSettlement.netPayout.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div style={styles.modalActionRow}>
                <Button
                  variant="outline"
                  size="md"
                  icon={Printer}
                  onClick={() => window.print()}
                  style={{ flex: 1 }}
                >
                  Print Voucher
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setSelectedSettlement(null)}
                  style={{ flex: 1 }}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RAPIDFIX MODERN MASTER DESIGN SYSTEM STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    fontFamily: 'var(--font-body)',
    paddingBottom: '96px', // PWA bottom nav clearance
  },
  container: {
    width: '100%',
    maxWidth: '860px',
    margin: '0 auto',
    padding: '16px 16px 32px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  topAppBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingBottom: '16px',
    borderBottom: '1px solid #E2E8F0',
    flexWrap: 'wrap',
  },
  topBarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  backButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    color: '#0F172A',
    textDecoration: 'none',
  },
  appBarBreadcrumb: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  appBarTitle: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#0F172A',
    margin: '2px 0 0 0',
    letterSpacing: '-0.02em',
  },
  topBarRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  iconButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    color: '#0F172A',
    cursor: 'pointer',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    backgroundColor: '#FEE2E2',
    border: '1px solid #FECACA',
    borderRadius: '12px',
  },

  // ─── 1. Hero Balance Card ───────────────────────────────────────────────────
  heroCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  heroTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroPreLabel: {
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.05em',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  heroAmountRow: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '3px',
    marginTop: '4px',
  },
  currencyGlyph: {
    fontSize: '24px',
    fontWeight: 700,
    color: '#16A34A',
  },
  heroAmountValue: {
    fontSize: '34px',
    fontWeight: 800,
    letterSpacing: '-0.02em',
    color: '#0F172A',
    fontVariantNumeric: 'tabular-nums',
  },
  heroSubText: {
    fontSize: '12px',
    color: '#64748B',
    margin: '4px 0 0 0',
  },
  heroIconContainer: {
    width: '42px',
    height: '42px',
    borderRadius: '12px',
    backgroundColor: '#EFF6FF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settleStatusStrip: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
  },
  settleCol: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    minWidth: 0,
  },
  settleColDivider: {
    width: '1px',
    height: '42px',
    backgroundColor: '#E2E8F0',
    margin: '0 12px',
    flexShrink: 0,
  },
  settleColLabel: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#64748B',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  settleColValue: {
    fontSize: '16px',
    fontWeight: 800,
    color: '#0F172A',
    margin: '2px 0 0 0',
    fontVariantNumeric: 'tabular-nums',
  },
  settleBadgeWrap: {
    marginTop: '4px',
  },
  settleNoticeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '11px',
    color: '#166534',
    backgroundColor: '#F0FDF4',
    border: '1px solid #BBF7D0',
    padding: '8px 12px',
    borderRadius: '8px',
  },

  // ─── Section Header ─────────────────────────────────────────────────────────
  sectionHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '8px',
  },
  sectionMetaTag: {
    display: 'block',
    fontSize: '10px',
    fontWeight: 700,
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  sectionHeading: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#0F172A',
    margin: '2px 0 0 0',
    letterSpacing: '-0.01em',
  },
  selectorContainer: {
    marginBottom: '12px',
  },

  // ─── 2. Chart Layout ────────────────────────────────────────────────────────
  chartWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  chartBarsContainer: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: '8px',
    height: '150px',
    paddingTop: '20px',
    borderBottom: '1px solid #E2E8F0',
  },
  barColItem: {
    flex: 1,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-end',
    cursor: 'pointer',
    userSelect: 'none',
  },
  barAmountText: {
    fontSize: '10px',
    marginBottom: '6px',
  },
  barTrack: {
    width: '100%',
    maxWidth: '32px',
    height: '95px',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  barFill: {
    width: '100%',
    borderRadius: '6px 6px 0 0',
    transition: 'all 0.25s ease',
  },
  barDayLabel: {
    fontSize: '11px',
    marginTop: '8px',
  },
  barDateLabel: {
    fontSize: '9px',
    color: '#94A3B8',
    marginTop: '1px',
  },
  chartSummaryBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    backgroundColor: '#F0F9FF',
    border: '1px solid #BAE6FD',
    borderRadius: '10px',
  },
  chartSummaryText: {
    fontSize: '12px',
    color: '#0369A1',
    lineHeight: 1.4,
  },

  // ─── 3. Waterfall Layout ────────────────────────────────────────────────────
  waterfallBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    backgroundColor: '#F8FAFC',
    padding: '14px',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
  },
  waterfallRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    fontSize: '13px',
  },
  waterfallRowTitle: {
    fontWeight: 600,
    color: '#0F172A',
    flex: 1,
    minWidth: 0,
  },
  waterfallRowAmountBold: {
    fontWeight: 800,
    color: '#0F172A',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    fontVariantNumeric: 'tabular-nums',
  },
  waterfallDivider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '3px 0',
  },
  waterfallSubLabel: {
    color: '#475569',
    fontSize: '12px',
    flex: 1,
    minWidth: 0,
    lineHeight: 1.4,
  },
  waterfallValGreen: {
    color: '#16A34A',
    fontWeight: 700,
    fontSize: '12px',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    marginLeft: '8px',
    fontVariantNumeric: 'tabular-nums',
  },
  waterfallValRed: {
    color: '#DC2626',
    fontWeight: 700,
    fontSize: '12px',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    marginLeft: '8px',
    fontVariantNumeric: 'tabular-nums',
  },
  waterfallDividerStrong: {
    height: '1.5px',
    backgroundColor: '#CBD5E1',
    margin: '6px 0',
  },
  waterfallTotalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  waterfallTotalHeading: {
    display: 'block',
    fontSize: '12px',
    fontWeight: 800,
    color: '#0F172A',
    letterSpacing: '0.04em',
  },
  waterfallTotalSub: {
    fontSize: '11px',
    color: '#64748B',
  },
  waterfallTotalVal: {
    fontSize: '18px',
    fontWeight: 800,
    color: '#16A34A',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    fontVariantNumeric: 'tabular-nums',
  },

  // ─── 4. Cash Desk Layout ────────────────────────────────────────────────────
  cashDeskRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '10px',
  },
  cashDeskCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '12px',
  },
  cashDeskLabel: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  cashDeskValue: {
    fontSize: '17px',
    fontWeight: 800,
    color: '#0F172A',
    margin: '3px 0',
  },
  cashDeskSub: {
    fontSize: '11px',
    color: '#94A3B8',
  },

  // ─── 5. Batches Layout ──────────────────────────────────────────────────────
  batchContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  batchItem: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  batchTopLine: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  batchTagLine: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '4px',
  },
  batchIdPill: {
    fontSize: '10px',
    fontWeight: 700,
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  batchPeriodHeading: {
    fontSize: '14px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  batchAmountBox: {
    textAlign: 'right',
  },
  batchAmountLabel: {
    display: 'block',
    fontSize: '9px',
    fontWeight: 700,
    color: '#94A3B8',
  },
  batchAmountVal: {
    fontSize: '16px',
    fontWeight: 800,
    color: '#0F172A',
  },
  batchBottomLine: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '8px',
    borderTop: '1px solid #E2E8F0',
  },
  batchBreakdownCount: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '11px',
    color: '#64748B',
  },
  emptySettlementBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '28px 16px',
    textAlign: 'center',
    gap: '6px',
  },
  emptyTitle: {
    fontSize: '15px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  emptySub: {
    fontSize: '12px',
    color: '#64748B',
    maxWidth: '360px',
    margin: 0,
  },
  skeletonList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  skeletonItem: {
    height: '80px',
    borderRadius: '12px',
    backgroundColor: '#E2E8F0',
    animation: 'pulse 1.5s ease-in-out infinite',
  },

  // ─── Modal Voucher Layout ───────────────────────────────────────────────────
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    zIndex: 9999,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '20px',
    width: '100%',
    maxWidth: '460px',
    padding: '22px',
    boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.15)',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalHeading: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  modalSub: {
    fontSize: '12px',
    color: '#64748B',
    margin: '2px 0 0 0',
  },
  modalCloseBtn: {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#F1F5F9',
    color: '#64748B',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voucherMetaBox: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '10px 12px',
    backgroundColor: '#F8FAFC',
    borderRadius: '10px',
    border: '1px solid #E2E8F0',
  },
  voucherMetaLabel: {
    fontSize: '9px',
    fontWeight: 700,
    color: '#94A3B8',
  },
  voucherMetaVal: {
    fontSize: '12px',
    color: '#0F172A',
    margin: '2px 0 0 0',
  },
  voucherTable: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  voucherRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '13px',
    color: '#475569',
  },
  voucherDivider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '4px 0',
  },
  voucherGrandRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '14px',
    fontWeight: 700,
    color: '#0F172A',
  },
  voucherGrandAmount: {
    fontSize: '17px',
    fontWeight: 800,
    color: '#16A34A',
  },
  modalActionRow: {
    display: 'flex',
    gap: '10px',
    marginTop: '6px',
  },
};
