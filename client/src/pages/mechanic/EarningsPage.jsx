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
  CreditCard
} from 'lucide-react';
import { mechanicAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function EarningsPage() {
  const { user } = useAuth();

  const [ledgerData, setLedgerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal for settlement receipt
  const [selectedSettlement, setSelectedSettlement] = useState(null);

  useEffect(() => {
    fetchEarningsLedger();
  }, []);

  const fetchEarningsLedger = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await mechanicAPI.getEarningsLedger();
      if (res.success && res.data) {
        setLedgerData(res.data);
      } else {
        setError(res.message || 'Failed to load earnings ledger.');
      }
    } catch (err) {
      console.error('Earnings fetch error:', err);
      setError(err.response?.data?.message || 'Unable to retrieve financial ledger. Please check network connection.');
    } finally {
      setLoading(false);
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

  // Determine highest value for SVG bar chart scaling
  const maxBarValue = Math.max(...chartData.map((d) => d.net), 100);

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Top Header */}
        <div style={styles.topHeader}>
          <div style={styles.titleWrap}>
            <Link to="/mechanic/dashboard" style={styles.backLink}>
              <ArrowLeft size={16} /> Back to Shift Console
            </Link>
            <div style={styles.headerTagWrap}>
              <span style={styles.partnerTag}>
                <span style={styles.partnerDot} /> Partner Payouts
              </span>
            </div>
            <h1 style={styles.pageTitle}>Mechanic Earnings & Performance Ledger</h1>
            <p style={styles.pageSubtitle}>
              Authoritative 7-day daily earnings bar chart, transparent gross-to-net payout matrix, and weekly bank settlement records.
            </p>
          </div>

          <div style={styles.topActions}>
            <button
              onClick={fetchEarningsLedger}
              disabled={loading}
              style={styles.refreshBtn}
              title="Refresh financial records"
            >
              <RefreshCw size={16} className={loading ? 'spin-animation' : ''} />
            </button>
            <Link to="/mechanic/dashboard" style={styles.primaryDashboardBtn}>
              Shift Dashboard
            </Link>
          </div>
        </div>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} color="#DC2626" />
            <span>{error}</span>
            <button onClick={fetchEarningsLedger} style={styles.retryBtn}>Retry</button>
          </div>
        )}

        {/* 1. FOUR TOP KPI SUMMARY CARDS */}
        <div style={styles.kpiGrid}>
          {/* Card 1: Net Take-Home */}
          <div style={styles.kpiCard}>
            <div style={styles.kpiTop}>
              <span style={styles.kpiLabel}>TOTAL NET EARNINGS</span>
              <div style={{ ...styles.kpiIconWrap, backgroundColor: '#DCFCE7', color: '#16A34A' }}>
                <Wallet size={18} />
              </div>
            </div>
            <p style={styles.kpiValue}>₹{performance.netPayout.toLocaleString('en-IN')}</p>
            <span style={styles.kpiSub}>Labor + Parts + 100% Tips</span>
          </div>

          {/* Card 2: Settled to Bank */}
          <div style={styles.kpiCard}>
            <div style={styles.kpiTop}>
              <span style={styles.kpiLabel}>SETTLED TO BANK</span>
              <div style={{ ...styles.kpiIconWrap, backgroundColor: '#E0F2FE', color: '#0284C7' }}>
                <CheckCircle2 size={18} />
              </div>
            </div>
            <p style={styles.kpiValue}>₹{performance.paidOut.toLocaleString('en-IN')}</p>
            <span style={styles.kpiSub}>Transferred via NEFT/IMPS</span>
          </div>

          {/* Card 3: Pending Payout */}
          <div style={styles.kpiCard}>
            <div style={styles.kpiTop}>
              <span style={styles.kpiLabel}>PENDING SETTLEMENT</span>
              <div style={{ ...styles.kpiIconWrap, backgroundColor: '#FEF3C7', color: '#D97706' }}>
                <Clock size={18} />
              </div>
            </div>
            <p style={styles.kpiValue}>₹{performance.pendingPayout.toLocaleString('en-IN')}</p>
            <span style={styles.kpiSub}>Scheduled for Monday 06:00 AM</span>
          </div>

          {/* Card 4: Jobs Serviced */}
          <div style={styles.kpiCard}>
            <div style={styles.kpiTop}>
              <span style={styles.kpiLabel}>COMPLETED SERVICES</span>
              <div style={{ ...styles.kpiIconWrap, backgroundColor: '#F1F5F9', color: '#475569' }}>
                <Wrench size={18} />
              </div>
            </div>
            <p style={styles.kpiValue}>{performance.totalCompletedJobs}</p>
            <span style={styles.kpiSub}>Verified Handshake PINs</span>
          </div>
        </div>

        {/* 2. SEVEN-DAY DAILY EARNINGS NATIVE SVG BAR CHART */}
        <div style={styles.sectionCard}>
          <div style={styles.sectionCardHeader}>
            <div>
              <h2 style={styles.sectionTitle}>
                <TrendingUp size={20} color="#0F172A" /> 7-Day Daily Earnings Trend
              </h2>
              <p style={styles.sectionSub}>
                Daily net take-home earnings across the last 7 calendar days (calculated from completed breakdown services).
              </p>
            </div>
          </div>

          {loading ? (
            <div style={styles.chartSkeleton} />
          ) : chartData.length === 0 ? (
            <div style={styles.emptyChartBox}>
              <p style={styles.emptyText}>No earnings data recorded across this 7-day window.</p>
            </div>
          ) : (
            <div style={styles.chartContainer}>
              {/* Native SVG / CSS Bar Chart */}
              <div style={styles.barChartWrapper}>
                {chartData.map((item, index) => {
                  const barHeightPercent = Math.max(
                    Math.round((item.net / maxBarValue) * 100),
                    item.net > 0 ? 8 : 2
                  );

                  return (
                    <div key={item.date} style={styles.barCol}>
                      {/* Tooltip on top */}
                      <span style={styles.barValueText}>
                        {item.net > 0 ? `₹${item.net}` : '₹0'}
                      </span>

                      {/* Bar Track */}
                      <div style={styles.barTrack}>
                        <div
                          style={{
                            ...styles.barFill,
                            height: `${barHeightPercent}%`,
                            backgroundColor: item.net > 0 ? '#0F172A' : '#E2E8F0',
                          }}
                        />
                      </div>

                      {/* Bottom Labels */}
                      <span style={styles.barDayLabel}>{item.dayName}</span>
                      <span style={styles.barDateLabel}>{item.dayNumber} {item.month}</span>
                    </div>
                  );
                })}
              </div>

              {/* Chart Footnote */}
              <div style={styles.chartLegendRow}>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: '#0F172A' }} />
                  <span>Net Partner Take-Home (₹)</span>
                </div>
                <div style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, backgroundColor: '#E2E8F0' }} />
                  <span>Zero Activity Days</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. TRANSPARENT FINANCIAL PERFORMANCE BREAKDOWN */}
        <div style={styles.sectionCard}>
          <div style={styles.sectionCardHeader}>
            <div>
              <h2 style={styles.sectionTitle}>
                <FileText size={20} color="#0F172A" /> Transparent Gross-to-Net Breakdown
              </h2>
              <p style={styles.sectionSub}>
                Itemized accounting of labor fees, parts markups, platform commissions, and statutory taxes.
              </p>
            </div>
          </div>

          <div style={styles.breakdownGrid}>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Gross Billed to Motorists (GMV)</span>
              <span style={styles.breakdownVal}>₹{performance.grossGMV.toLocaleString('en-IN')}</span>
            </div>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Base Mechanic Labor Charges</span>
              <span style={styles.breakdownValPositive}>₹{performance.baseLaborEarnings.toLocaleString('en-IN')}</span>
            </div>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>RapidFix Commission (15% on Labor)</span>
              <span style={styles.breakdownValDeduct}>-₹{(performance.mechanicCommission || 0).toLocaleString('en-IN')}</span>
            </div>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Replacement Parts (100% Pass-Through)</span>
              <span style={styles.breakdownValPositive}>+₹{performance.partsRevenue.toLocaleString('en-IN')}</span>
            </div>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Customer Tips (100% Retained)</span>
              <span style={styles.breakdownValPositive}>+₹{performance.customerTips.toLocaleString('en-IN')}</span>
            </div>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Customer Platform Tech Fee</span>
              <span style={styles.breakdownVal}>₹{(performance.customerPlatformFees || performance.platformCommission || 0).toLocaleString('en-IN')}</span>
            </div>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Statutory GST 18% (Tax Liability)</span>
              <span style={styles.breakdownVal}>₹{performance.statutoryGst.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ ...styles.breakdownItem, ...styles.breakdownItemTotal }}>
              <span style={styles.breakdownTotalLabel}>Net Take-Home Earnings</span>
              <span style={styles.breakdownTotalVal}>₹{performance.netPayout.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* 3.5 CASH SETTLEMENT & REMITTANCE STATUS CARD (Decision 2) */}
        <div style={styles.sectionCard}>
          <div style={styles.sectionCardHeader}>
            <div>
              <h2 style={styles.sectionTitle}>
                <CreditCard size={20} color="#0F172A" /> Cash Collection & Platform Remittance Ledger
              </h2>
              <p style={styles.sectionSub}>
                Real-time tracking of cash collected from motorists vs. platform fees and statutory tax remittances owed.
              </p>
            </div>
          </div>

          <div style={styles.breakdownGrid}>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Total Cash Collected from Motorists</span>
              <span style={styles.breakdownValPositive}>
                ₹{(performance.cashCollection?.totalCashCollected || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Platform Settlement Obligation (Tech Fee + 15% Labor Comm + GST)</span>
              <span style={styles.breakdownValDeduct}>
                -₹{(performance.cashCollection?.platformSettlementObligation || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div style={styles.breakdownItem}>
              <span style={styles.breakdownLabel}>Settled / Remitted to RapidFix</span>
              <span style={styles.breakdownValPositive}>
                ₹{(performance.cashCollection?.amountSettledToPlatform || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div style={{ ...styles.breakdownItem, ...styles.breakdownItemTotal }}>
              <span style={styles.breakdownTotalLabel}>Net Cash Retained by Partner</span>
              <span style={styles.breakdownTotalVal}>
                ₹{(performance.cashCollection?.netCashRetainedByMechanic || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* 4. WEEKLY SETTLEMENT HISTORY TABLE & MOBILE CARDS */}
        <div style={styles.sectionCard}>
          <div style={styles.sectionCardHeader}>
            <div>
              <h2 style={styles.sectionTitle}>
                <Calendar size={20} color="#0F172A" /> Weekly Bank Settlement Batches
              </h2>
              <p style={styles.sectionSub}>
                Direct automated settlements processed weekly to your verified bank account.
              </p>
            </div>
          </div>

          {loading ? (
            <div style={styles.tableSkeleton} />
          ) : weeklySettlements.length === 0 ? (
            <div style={styles.emptySettlementBox}>
              <CreditCard size={36} color="#94A3B8" />
              <h3 style={styles.emptySettlementTitle}>No Completed Settlement Cycles Yet</h3>
              <p style={styles.emptySettlementDesc}>
                Completed breakdown services are batched every Monday morning. Once your first job cycle completes, your settlement transfer logs and receipts will appear here.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop View Table */}
              <div className="admin-desktop-table-view">
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.thRow}>
                      <th style={styles.th}>Cycle ID</th>
                      <th style={styles.th}>Period</th>
                      <th style={styles.th}>Jobs</th>
                      <th style={styles.th}>Gross Billed</th>
                      <th style={styles.th}>Platform Take</th>
                      <th style={styles.th}>Net Payout</th>
                      <th style={styles.th}>Status</th>
                      <th style={styles.thAction}>Statement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weeklySettlements.map((ws) => (
                      <tr key={ws.cycleId} style={styles.tr}>
                        <td style={styles.td}>
                          <span style={styles.cycleBadge}>{ws.cycleId}</span>
                        </td>
                        <td style={styles.td}>{ws.period}</td>
                        <td style={styles.td}>{ws.jobsCount} services</td>
                        <td style={styles.td}>₹{ws.grossEarnings.toLocaleString('en-IN')}</td>
                        <td style={styles.td}>-₹{ws.platformDeductions.toLocaleString('en-IN')}</td>
                        <td style={styles.td}>
                          <strong>₹{ws.netPayout.toLocaleString('en-IN')}</strong>
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              ...styles.settleStatusBadge,
                              ...(ws.status === 'SETTLED' ? styles.settleSuccess : styles.settlePending),
                            }}
                          >
                            {ws.status === 'SETTLED' ? 'SETTLED ✓' : 'PROCESSING'}
                          </span>
                        </td>
                        <td style={styles.tdAction}>
                          <button
                            onClick={() => setSelectedSettlement(ws)}
                            style={styles.viewReceiptBtn}
                            title="View weekly settlement receipt"
                          >
                            <FileText size={14} /> View Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="admin-mobile-card-view">
                {weeklySettlements.map((ws) => (
                  <div key={ws.cycleId} style={styles.mobileSettlementCard}>
                    <div style={styles.mobileCardHeader}>
                      <span style={styles.cycleBadge}>{ws.cycleId}</span>
                      <span
                        style={{
                          ...styles.settleStatusBadge,
                          ...(ws.status === 'SETTLED' ? styles.settleSuccess : styles.settlePending),
                        }}
                      >
                        {ws.status === 'SETTLED' ? 'SETTLED ✓' : 'PROCESSING'}
                      </span>
                    </div>

                    <p style={styles.mobilePeriodText}>{ws.period}</p>

                    <div style={styles.mobileAmountsRow}>
                      <div>
                        <span style={styles.mobileSubLabel}>Gross Billed</span>
                        <p style={styles.mobileSubVal}>₹{ws.grossEarnings.toLocaleString('en-IN')}</p>
                      </div>
                      <div>
                        <span style={styles.mobileSubLabel}>Platform Fee</span>
                        <p style={styles.mobileSubVal}>-₹{ws.platformDeductions.toLocaleString('en-IN')}</p>
                      </div>
                      <div>
                        <span style={styles.mobileSubLabel}>Net Payout</span>
                        <p style={styles.mobileNetVal}>₹{ws.netPayout.toLocaleString('en-IN')}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedSettlement(ws)}
                      style={styles.mobileReceiptBtn}
                    >
                      <FileText size={14} /> Download Settlement Receipt
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* MODAL: SETTLEMENT RECEIPT DIALOG */}
      {selectedSettlement && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <div style={styles.modalTitleRow}>
                <ShieldCheck size={22} color="#16A34A" />
                <h3 style={styles.modalTitle}>Weekly Settlement Receipt</h3>
              </div>
              <button
                onClick={() => setSelectedSettlement(null)}
                style={styles.closeBtn}
              >
                <X size={18} />
              </button>
            </div>

            <div style={styles.receiptBody}>
              <div style={styles.receiptTopRow}>
                <div>
                  <span style={styles.receiptLabel}>BATCH REFERENCE</span>
                  <p style={styles.receiptRef}>{selectedSettlement.cycleId}</p>
                </div>
                <div>
                  <span style={styles.receiptLabel}>SETTLEMENT STATUS</span>
                  <p style={styles.receiptStatusText}>
                    {selectedSettlement.status === 'SETTLED' ? 'SETTLED TO BANK ✓' : 'PROCESSING FOR MONDAY BATCH'}
                  </p>
                </div>
              </div>

              <div style={styles.receiptDivider} />

              <div style={styles.receiptDetailGrid}>
                <div style={styles.receiptRow}>
                  <span>Settlement Period:</span>
                  <strong>{selectedSettlement.period}</strong>
                </div>
                <div style={styles.receiptRow}>
                  <span>Mechanic Partner:</span>
                  <strong>{ledgerData?.mechanic?.name || 'Verified Partner'}</strong>
                </div>
                <div style={styles.receiptRow}>
                  <span>Workshop / Fleet:</span>
                  <strong>{ledgerData?.mechanic?.workshopName || 'RapidFix Partner Workshop'}</strong>
                </div>
                <div style={styles.receiptRow}>
                  <span>Total Serviced Jobs:</span>
                  <strong>{selectedSettlement.jobsCount} breakdowns</strong>
                </div>
                <div style={styles.receiptRow}>
                  <span>Gross Merchandise Value:</span>
                  <span>₹{selectedSettlement.grossEarnings.toFixed(2)}</span>
                </div>
                <div style={styles.receiptRow}>
                  <span>Partner Commission (15% on Labor):</span>
                  <span style={{ color: '#DC2626' }}>-₹{(selectedSettlement.mechanicCommission || 0).toFixed(2)}</span>
                </div>
                <div style={{ ...styles.receiptRow, ...styles.receiptGrandRow }}>
                  <span>Net Payout Amount:</span>
                  <span style={styles.receiptGrandTotal}>₹{selectedSettlement.netPayout.toFixed(2)}</span>
                </div>
              </div>

              <p style={styles.receiptDisclaimer}>
                This official automated settlement advice is generated by RapidFix Financial Governance Engine compliant with RBI guidelines.
              </p>

              <div style={styles.modalActions}>
                <button
                  onClick={() => window.print()}
                  style={styles.printReceiptBtn}
                >
                  <Printer size={15} /> Print Receipt
                </button>
                <button
                  onClick={() => setSelectedSettlement(null)}
                  style={styles.closeModalBtn}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN SYSTEM STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    padding: '1.25rem 1rem 4.5rem 1rem',
    fontFamily: 'var(--font-body)',
  },
  container: {
    width: '100%',
    maxWidth: '100%',
    margin: '0 auto',
  },
  topHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '1.25rem',
    marginBottom: '2rem',
    paddingBottom: '1.5rem',
    borderBottom: '1px solid #E2E8F0',
  },
  titleWrap: {
    flex: '1 1 500px',
  },
  backLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.85rem',
    color: '#64748B',
    textDecoration: 'none',
    fontWeight: '500',
    marginBottom: '0.5rem',
  },
  headerTagWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    marginBottom: '0.5rem',
  },
  screenTag: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#475569',
    backgroundColor: '#E2E8F0',
    padding: '0.2rem 0.55rem',
    borderRadius: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  partnerTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#0284C7',
    backgroundColor: '#E0F2FE',
    padding: '0.2rem 0.55rem',
    borderRadius: '999px',
  },
  partnerDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#0284C7',
  },
  pageTitle: {
    fontSize: '1.45rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.025em',
    margin: '0 0 0.35rem 0',
  },
  pageSubtitle: {
    fontSize: '0.85rem',
    color: '#64748B',
    lineHeight: '1.45',
    margin: 0,
    maxWidth: '680px',
  },
  topActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
    backgroundColor: '#FFFFFF',
    color: '#475569',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  primaryDashboardBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    textDecoration: 'none',
    borderRadius: '8px',
    padding: '0.65rem 1.15rem',
    fontSize: '0.875rem',
    fontWeight: '600',
    boxShadow: '0 1px 3px rgba(15,23,42,0.12)',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: '#FEF2F2',
    color: '#991B1B',
    border: '1px solid #FCA5A5',
    borderRadius: '8px',
    padding: '0.85rem 1rem',
    marginBottom: '1.5rem',
    fontSize: '0.875rem',
  },
  retryBtn: {
    marginLeft: 'auto',
    backgroundColor: '#991B1B',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '4px',
    padding: '0.35rem 0.75rem',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.65rem',
    marginBottom: '1.5rem',
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.85rem',
    boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
    display: 'flex',
    flexDirection: 'column',
  },
  kpiTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  kpiLabel: {
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  kpiIconWrap: {
    width: '28px',
    height: '28px',
    borderRadius: '7px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontSize: '1.35rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.2rem 0',
  },
  kpiSub: {
    fontSize: '0.75rem',
    color: '#64748B',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '1.25rem 0.85rem',
    boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
    marginBottom: '1.5rem',
  },
  sectionCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1.5rem',
  },
  sectionTitle: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1.15rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 0.25rem 0',
  },
  sectionSub: {
    fontSize: '0.85rem',
    color: '#64748B',
    margin: 0,
  },
  chartContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  barChartWrapper: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: '240px',
    padding: '1rem 0.5rem',
    borderBottom: '2px solid #E2E8F0',
    gap: '0.75rem',
  },
  barCol: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barValueText: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: '0.4rem',
  },
  barTrack: {
    width: '100%',
    maxWidth: '48px',
    height: '160px',
    backgroundColor: '#F1F5F9',
    borderRadius: '6px 6px 0 0',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: '6px 6px 0 0',
    transition: 'height 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  barDayLabel: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A',
    marginTop: '0.6rem',
  },
  barDateLabel: {
    fontSize: '0.7rem',
    color: '#64748B',
  },
  chartLegendRow: {
    display: 'flex',
    gap: '1.5rem',
    justifyContent: 'center',
    marginTop: '0.5rem',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    fontSize: '0.8rem',
    color: '#475569',
  },
  legendDot: {
    width: '10px',
    height: '10px',
    borderRadius: '2px',
  },
  chartSkeleton: {
    height: '220px',
    backgroundColor: '#F1F5F9',
    borderRadius: '8px',
    animation: 'pulse 1.5s infinite',
  },
  emptyChartBox: {
    padding: '3rem 1rem',
    textAlign: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: '8px',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: '#64748B',
    margin: 0,
  },
  breakdownGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  breakdownItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.65rem 0',
    borderBottom: '1px solid #F1F5F9',
    fontSize: '0.9rem',
  },
  breakdownLabel: {
    color: '#475569',
  },
  breakdownVal: {
    fontWeight: '600',
    color: '#0F172A',
  },
  breakdownValPositive: {
    fontWeight: '700',
    color: '#16A34A',
  },
  breakdownValDeduct: {
    fontWeight: '700',
    color: '#DC2626',
  },
  breakdownItemTotal: {
    borderTop: '2px solid #0F172A',
    borderBottom: 'none',
    paddingTop: '0.85rem',
    marginTop: '0.5rem',
  },
  breakdownTotalLabel: {
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
  },
  breakdownTotalVal: {
    fontSize: '1.35rem',
    fontWeight: '800',
    color: '#16A34A',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  thRow: {
    backgroundColor: '#F8FAFC',
    borderBottom: '2px solid #E2E8F0',
  },
  th: {
    textAlign: 'left',
    padding: '0.75rem 1rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  thAction: {
    textAlign: 'right',
    padding: '0.75rem 1rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  tr: {
    borderBottom: '1px solid #F1F5F9',
  },
  td: {
    padding: '0.95rem 1rem',
    fontSize: '0.875rem',
    color: '#0F172A',
  },
  tdAction: {
    padding: '0.95rem 1rem',
    textAlign: 'right',
  },
  cycleBadge: {
    fontFamily: 'monospace',
    fontWeight: '700',
    fontSize: '0.8rem',
    backgroundColor: '#F1F5F9',
    color: '#0F172A',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    border: '1px solid #E2E8F0',
  },
  settleStatusBadge: {
    fontSize: '0.725rem',
    fontWeight: '800',
    padding: '0.2rem 0.55rem',
    borderRadius: '4px',
    letterSpacing: '0.03em',
  },
  settleSuccess: {
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
  },
  settlePending: {
    color: '#D97706',
    backgroundColor: '#FEF3C7',
  },
  viewReceiptBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    padding: '0.4rem 0.75rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  tableSkeleton: {
    height: '140px',
    backgroundColor: '#F1F5F9',
    borderRadius: '8px',
    animation: 'pulse 1.5s infinite',
  },
  emptySettlementBox: {
    padding: '3rem 1.5rem',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySettlementTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0.75rem 0 0.5rem 0',
  },
  emptySettlementDesc: {
    fontSize: '0.85rem',
    color: '#64748B',
    maxWidth: '460px',
    lineHeight: '1.5',
    margin: 0,
  },
  mobileSettlementCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginBottom: '1rem',
  },
  mobileCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mobilePeriodText: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#475569',
    margin: 0,
  },
  mobileAmountsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.5rem 0',
    borderTop: '1px solid #E2E8F0',
    borderBottom: '1px solid #E2E8F0',
  },
  mobileSubLabel: {
    fontSize: '0.7rem',
    color: '#64748B',
  },
  mobileSubVal: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#0F172A',
    margin: '0.1rem 0 0 0',
  },
  mobileNetVal: {
    fontSize: '0.95rem',
    fontWeight: '800',
    color: '#16A34A',
    margin: '0.1rem 0 0 0',
  },
  mobileReceiptBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    padding: '0.5rem',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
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
    zIndex: 9999,
    backdropFilter: 'blur(3px)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    maxWidth: '520px',
    width: '100%',
    padding: '1.75rem',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  modalTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  modalTitle: {
    fontSize: '1.2rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#64748B',
    cursor: 'pointer',
  },
  receiptBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  receiptTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  receiptLabel: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  receiptRef: {
    fontSize: '1.1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.15rem 0 0 0',
  },
  receiptStatusText: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#D97706',
    backgroundColor: '#FEF3C7',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    margin: '0.15rem 0 0 0',
  },
  receiptDivider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
  },
  receiptDetailGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  receiptRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
    color: '#475569',
  },
  receiptGrandRow: {
    borderTop: '2px solid #0F172A',
    paddingTop: '0.65rem',
    marginTop: '0.35rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  receiptGrandTotal: {
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#16A34A',
  },
  receiptDisclaimer: {
    fontSize: '0.725rem',
    color: '#94A3B8',
    lineHeight: '1.4',
    margin: 0,
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.75rem',
    marginTop: '0.5rem',
  },
  printReceiptBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    padding: '0.55rem 1rem',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  closeModalBtn: {
    backgroundColor: '#FFFFFF',
    color: '#64748B',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '0.55rem 1rem',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
};
