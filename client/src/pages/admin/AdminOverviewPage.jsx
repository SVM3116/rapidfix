/**
 * ============================================================================
 * FILE: client/src/pages/admin/AdminOverviewPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * Stitch Screen 14 & Operations HQ (Day 25) — Unified 5-Tab Operations Command Center.
 * Authoritative, executive governance dashboard for RapidFix platform directors.
 *
 * 100% RESPONSIVE & ZERO-HORIZONTAL-SCROLL POLICY:
 * - Fluid Desktop Tables (>= 900px) with NO min-width overflow.
 * - Native Operations Incident & Partner Cards on Mobile & Tablet (< 900px).
 * - Zero horizontal scrollbars across all screen sizes (Smartphones, Tablets, Laptops).
 * - Authoritative MongoDB Atlas telemetry with zero static mockups.
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { adminAPI } from '../../services/api';
import AdminKYCPage from './AdminKYCPage';
import {
  Activity,
  Radio,
  Users,
  ShieldCheck,
  ShieldAlert,
  IndianRupee,
  RefreshCw,
  Search,
  Eye,
  CheckCircle2,
  AlertCircle,
  Car,
  Wrench,
  FileText,
  Layers,
  ExternalLink,
  Lock,
  Unlock,
  X,
  TrendingUp,
  CreditCard,
  Download,
} from 'lucide-react';
import { downloadInvoicePdf } from '../../utils/generateInvoicePdf';

export default function AdminOverviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'command';

  // ── Global Analytics State ──────────────────────────────────────────────────
  const [analytics, setAnalytics] = useState(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [globalError, setGlobalError] = useState(null);

  // ── Tab 1 & Tab 4: Dispatches State ─────────────────────────────────────────
  const [dispatches, setDispatches] = useState([]);
  const [dispatchFilter, setDispatchFilter] = useState('all');
  const [dispatchSearch, setDispatchSearch] = useState('');
  const [isDispatchesLoading, setIsDispatchesLoading] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);

  // ── Tab 3: Mechanics Fleet State ───────────────────────────────────────────
  const [mechanics, setMechanics] = useState([]);
  const [mechanicStatusFilter, setMechanicStatusFilter] = useState('all');
  const [mechanicDutyFilter, setMechanicDutyFilter] = useState('all');
  const [mechanicSearch, setMechanicSearch] = useState('');
  const [isMechanicsLoading, setIsMechanicsLoading] = useState(false);
  const [suspensionModal, setSuspensionModal] = useState({ isOpen: false, mechanic: null, action: 'suspend', reason: '' });
  const [isSubmittingSuspension, setIsSubmittingSuspension] = useState(false);

  // ── Tab 5: Financials State ─────────────────────────────────────────────────
  const [financials, setFinancials] = useState(null);
  const [isFinancialsLoading, setIsFinancialsLoading] = useState(false);

  // ── Feedback Toast ──────────────────────────────────────────────────────────
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (message, type = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => setToastMessage(null), 4500);
  };

  /**
   * 1. Load Executive Platform Analytics
   */
  const loadAnalytics = useCallback(async () => {
    setIsAnalyticsLoading(true);
    setGlobalError(null);
    try {
      const res = await adminAPI.getAnalytics();
      if (res && res.success && res.analytics) {
        setAnalytics(res.analytics);
        setLastRefreshed(new Date());
      } else {
        throw new Error(res?.message || 'Failed to retrieve telemetry payload.');
      }
    } catch (err) {
      console.error('Telemetry fetch error:', err);
      setGlobalError(err.response?.data?.message || err.message || 'Unable to retrieve platform metrics.');
    } finally {
      setIsAnalyticsLoading(false);
    }
  }, []);

  /**
   * 2. Load Dispatches Matrix (Tab 1 & 4)
   */
  const loadDispatches = useCallback(async () => {
    setIsDispatchesLoading(true);
    try {
      const params = {};
      if (dispatchFilter !== 'all') params.status = dispatchFilter;
      if (dispatchSearch.trim()) params.search = dispatchSearch.trim();
      params.limit = 50;

      const res = await adminAPI.getDispatches(params);
      if (res && res.success) {
        setDispatches(res.dispatches || []);
      }
    } catch (err) {
      console.error('Dispatches fetch error:', err);
    } finally {
      setIsDispatchesLoading(false);
    }
  }, [dispatchFilter, dispatchSearch]);

  /**
   * 3. Load Mechanics Fleet Directory (Tab 3)
   */
  const loadMechanics = useCallback(async () => {
    setIsMechanicsLoading(true);
    try {
      const params = {};
      if (mechanicStatusFilter !== 'all') params.status = mechanicStatusFilter;
      if (mechanicDutyFilter !== 'all') params.duty = mechanicDutyFilter;
      if (mechanicSearch.trim()) params.search = mechanicSearch.trim();
      params.limit = 50;

      const res = await adminAPI.getAllMechanics(params);
      if (res && res.success) {
        setMechanics(res.mechanics || []);
      }
    } catch (err) {
      console.error('Mechanics fetch error:', err);
    } finally {
      setIsMechanicsLoading(false);
    }
  }, [mechanicStatusFilter, mechanicDutyFilter, mechanicSearch]);

  /**
   * 4. Load Financial & GST Ledger (Tab 5)
   */
  const loadFinancials = useCallback(async () => {
    setIsFinancialsLoading(true);
    try {
      const res = await adminAPI.getFinancials();
      if (res && res.success && res.ledger) {
        setFinancials(res.ledger);
      }
    } catch (err) {
      console.error('Financials fetch error:', err);
    } finally {
      setIsFinancialsLoading(false);
    }
  }, []);

  // ── Initial and Reactive Tab Load ──────────────────────────────────────────
  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    if (currentTab === 'command' || currentTab === 'dispatches' || currentTab === 'requests') {
      loadDispatches();
    }
    if (currentTab === 'fleet') {
      loadMechanics();
    }
    if (currentTab === 'revenue') {
      loadFinancials();
    }
  }, [currentTab, loadDispatches, loadMechanics, loadFinancials]);

  // Tab switch handler
  const handleSelectTab = (tabKey) => {
    setSearchParams({ tab: tabKey });
  };

  /**
   * Handle Partner Account Suspension / Reactivation
   */
  const handleToggleSuspension = async () => {
    const { mechanic, action, reason } = suspensionModal;
    if (!mechanic) return;

    if (action === 'suspend' && !reason.trim()) {
      alert('Please provide a compliance reason for partner suspension.');
      return;
    }

    setIsSubmittingSuspension(true);
    try {
      const res = await adminAPI.suspendMechanic(mechanic._id, action, reason.trim());
      if (res && res.success) {
        showToast(`Mechanic ${mechanic.name || mechanic.phone} successfully ${action === 'suspend' ? 'suspended' : 'reactivated'}.`);
        setSuspensionModal({ isOpen: false, mechanic: null, action: 'suspend', reason: '' });
        await loadMechanics();
        await loadAnalytics();
      } else {
        throw new Error(res?.message || 'Failed to update partner suspension status.');
      }
    } catch (err) {
      console.error('Suspension action error:', err);
      alert(err.response?.data?.message || err.message || 'Failed to update account status.');
    } finally {
      setIsSubmittingSuspension(false);
    }
  };

  // ── Real telemetry numbers ─────────────────────────────────────────────────
  const activeDispatches = analytics?.requests?.active ?? 0;
  const onlineMechanics = analytics?.mechanics?.online ?? 0;
  const totalMechanics = analytics?.mechanics?.total ?? 0;
  const pendingKYC = analytics?.mechanics?.pending ?? 0;
  const approvedMechanics = analytics?.mechanics?.approved ?? 0;
  const totalRequests = analytics?.requests?.total ?? 0;
  const completedRequests = analytics?.requests?.completed ?? 0;
  const platformGMV = analytics?.financials?.totalGMV ?? 0;

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div style={{ maxWidth: '1240px', margin: '0 auto', width: '100%' }}>

        {/* ── Toast Feedback Notification ──────────────────────────────────── */}
        {toastMessage && (
          <div style={{
            ...styles.toastNotification,
            backgroundColor: toastMessage.type === 'error' ? '#FEF2F2' : '#F0FDF4',
            borderColor: toastMessage.type === 'error' ? '#FECACA' : '#BBF7D0',
            color: toastMessage.type === 'error' ? '#991B1B' : '#166534',
          }}>
            {toastMessage.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            <span style={{ fontSize: '0.88rem', fontWeight: '600' }}>{toastMessage.message}</span>
          </div>
        )}

        {/* ── Master Command Header Card ────────────────────────────────────── */}
        <div className="responsive-card" style={styles.headerCard}>
          <div style={styles.headerRow}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={styles.headerIconBox}>
                <Activity size={24} color="var(--primary, #E11D48)" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h1 style={styles.title}>RapidFix Operations Command HQ</h1>
                  <span style={styles.liveBeacon}>
                    <span style={styles.pulseDot} /> MONGODB LIVE
                  </span>
                </div>
                <p style={styles.subtitle}>
                  Citywide roadside assistance governance, live dispatches matrix & statutory ledger.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {lastRefreshed && (
                <span style={styles.syncTimestamp}>
                  Synced: {lastRefreshed.toLocaleTimeString('en-IN')}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  loadAnalytics();
                  if (currentTab === 'command' || currentTab === 'dispatches' || currentTab === 'requests') loadDispatches();
                  if (currentTab === 'fleet') loadMechanics();
                  if (currentTab === 'revenue') loadFinancials();
                }}
                disabled={isAnalyticsLoading}
                style={styles.refreshBtn}
                title="Refresh real-time data from MongoDB"
              >
                <RefreshCw size={14} style={isAnalyticsLoading ? styles.spinIcon : {}} />
                <span>{isAnalyticsLoading ? 'Updating...' : 'Sync Telemetry'}</span>
              </button>
            </div>
          </div>

          {/* ── Global 5-Tab Navigation Bar (Zero-Scroll Responsive Flex Wrap) ── */}
          <div className="admin-tab-bar-wrap" style={styles.tabBarWrapper}>
            <button
              type="button"
              className="admin-tab-btn-responsive"
              onClick={() => handleSelectTab('command')}
              style={{
                ...styles.tabItem,
                ...(currentTab === 'command' || currentTab === 'dispatches' ? styles.tabItemActive : {}),
              }}
            >
              <Radio size={15} />
              <span>Live Dispatches</span>
              {activeDispatches > 0 && (
                <span style={styles.tabBadgeActive}>{activeDispatches}</span>
              )}
            </button>

            <button
              type="button"
              className="admin-tab-btn-responsive"
              onClick={() => handleSelectTab('kyc')}
              style={{
                ...styles.tabItem,
                ...(currentTab === 'kyc' ? styles.tabItemActive : {}),
              }}
            >
              <ShieldCheck size={15} />
              <span>KYC Moderation</span>
              {pendingKYC > 0 && (
                <span style={styles.tabBadgeWarning}>{pendingKYC}</span>
              )}
            </button>

            <button
              type="button"
              className="admin-tab-btn-responsive"
              onClick={() => handleSelectTab('fleet')}
              style={{
                ...styles.tabItem,
                ...(currentTab === 'fleet' ? styles.tabItemActive : {}),
              }}
            >
              <Wrench size={15} />
              <span>Mechanics Fleet</span>
              <span style={styles.tabBadgeNeutral}>{totalMechanics}</span>
            </button>

            <button
              type="button"
              className="admin-tab-btn-responsive"
              onClick={() => handleSelectTab('requests')}
              style={{
                ...styles.tabItem,
                ...(currentTab === 'requests' ? styles.tabItemActive : {}),
              }}
            >
              <Layers size={15} />
              <span>Incident Audit</span>
              <span style={styles.tabBadgeNeutral}>{totalRequests}</span>
            </button>

            <button
              type="button"
              className="admin-tab-btn-responsive"
              onClick={() => handleSelectTab('revenue')}
              style={{
                ...styles.tabItem,
                ...(currentTab === 'revenue' ? styles.tabItemActive : {}),
              }}
            >
              <IndianRupee size={15} />
              <span>Revenue & GST</span>
            </button>
          </div>
        </div>

        {/* Global Error Banner */}
        {globalError && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} color="#DC2626" style={{ flexShrink: 0 }} />
            <span style={styles.errorText}>{globalError}</span>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* TAB 1: LIVE OPERATIONS COMMAND & REAL-TIME DISPATCHES MATRIX        */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        {(currentTab === 'command' || currentTab === 'dispatches') && (
          <div>
            {/* Top 4 KPI Metrics */}
            <div style={styles.kpiGrid}>
              <div className="responsive-card" style={styles.kpiCard}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiLabel}>Active Roadside Dispatches</span>
                  <div style={{ ...styles.kpiIconWrap, backgroundColor: '#EFF6FF' }}>
                    <Radio size={16} color="var(--primary, #E11D48)" />
                  </div>
                </div>
                <p style={styles.kpiVal}>{isAnalyticsLoading ? '...' : activeDispatches}</p>
                <span style={styles.kpiSub}>
                  {activeDispatches > 0 ? `${activeDispatches} in-flight roadside missions` : 'Zero in-flight emergencies'}
                </span>
              </div>

              <div className="responsive-card" style={styles.kpiCard}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiLabel}>Mechanics On Shift</span>
                  <div style={{ ...styles.kpiIconWrap, backgroundColor: '#DCFCE7' }}>
                    <Users size={16} color="#16A34A" />
                  </div>
                </div>
                <p style={{ ...styles.kpiVal, color: '#16A34A' }}>
                  {isAnalyticsLoading ? '...' : onlineMechanics}
                </p>
                <span style={styles.kpiSub}>
                  Out of {totalMechanics} total registered ({approvedMechanics} approved)
                </span>
              </div>

              <div className="responsive-card" style={styles.kpiCard}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiLabel}>Pending KYC Vetting</span>
                  <div style={{ ...styles.kpiIconWrap, backgroundColor: '#FEF3C7' }}>
                    <ShieldAlert size={16} color="#D97706" />
                  </div>
                </div>
                <p style={{ ...styles.kpiVal, color: pendingKYC > 0 ? '#D97706' : '#0F172A' }}>
                  {isAnalyticsLoading ? '...' : pendingKYC}
                </p>
                <span style={styles.kpiSub}>
                  {pendingKYC > 0 ? 'Applicants awaiting document review' : 'All partner files processed'}
                </span>
              </div>

              <div className="responsive-card" style={styles.kpiCard}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiLabel}>Platform GMV</span>
                  <div style={{ ...styles.kpiIconWrap, backgroundColor: '#EFF6FF' }}>
                    <IndianRupee size={16} color="var(--primary, #E11D48)" />
                  </div>
                </div>
                <p style={styles.kpiVal}>
                  {isAnalyticsLoading ? '...' : `₹${platformGMV.toLocaleString('en-IN')}`}
                </p>
                <span style={styles.kpiSub}>
                  From {completedRequests} completed requests
                </span>
              </div>
            </div>

            {/* Live Citywide Dispatches Matrix Card */}
            <div className="responsive-card" style={{ ...styles.sectionCard, marginTop: '1.25rem' }}>
              <div style={styles.sectionHeaderRow}>
                <div>
                  <h2 style={styles.sectionTitle}>Live Citywide Dispatches Matrix</h2>
                  <p style={styles.sectionSubtitle}>
                    Real-time status stream of customer breakdown tickets, assigned mechanics, and live GPS handshakes.
                  </p>
                </div>
                <div style={styles.filterBar}>
                  <div style={styles.searchBox}>
                    <Search size={15} color="#94A3B8" />
                    <input
                      type="text"
                      placeholder="Search vehicle, reg no, address..."
                      value={dispatchSearch}
                      onChange={(e) => setDispatchSearch(e.target.value)}
                      style={styles.searchInput}
                    />
                    {dispatchSearch && (
                      <button onClick={() => setDispatchSearch('')} style={styles.clearBtn}>
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Chips Filter */}
              <div style={styles.statusChipsRow}>
                {['all', 'active', 'pending', 'en_route', 'arrived', 'in_progress', 'completed', 'cancelled'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setDispatchFilter(st)}
                    style={{
                      ...styles.filterChip,
                      ...(dispatchFilter === st ? styles.filterChipActive : {}),
                    }}
                  >
                    {st === 'all' ? 'All Incidents' : st.replace('_', ' ').toUpperCase()}
                  </button>
                ))}
              </div>

              {/* 1. Desktop Fluid Table View (>= 900px) */}
              <div className="admin-desktop-table-view" style={{ marginTop: '1rem' }}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeadRow}>
                      <th style={styles.th}>Incident ID</th>
                      <th style={styles.th}>Issue / Vehicle</th>
                      <th style={styles.th}>Customer</th>
                      <th style={styles.th}>Assigned Mechanic</th>
                      <th style={styles.th}>Breakdown Location</th>
                      <th style={styles.th}>Status</th>
                      <th style={styles.th}>Fare</th>
                      <th style={styles.thAction}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isDispatchesLoading ? (
                      <tr>
                        <td colSpan="8" style={styles.emptyTd}>
                          <RefreshCw size={18} style={{ ...styles.spinIcon, margin: '0 auto 8px' }} />
                          <span>Loading dispatches from MongoDB Atlas...</span>
                        </td>
                      </tr>
                    ) : dispatches.length === 0 ? (
                      <tr>
                        <td colSpan="8" style={styles.emptyTd}>
                          <Radio size={24} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                          <p style={{ fontWeight: '600', color: '#0F172A', margin: 0 }}>No matching dispatches found.</p>
                          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                            {dispatchSearch ? 'Try a different search query or clear the filter.' : 'Zero incidents recorded for this status.'}
                          </span>
                        </td>
                      </tr>
                    ) : (
                      dispatches.map((req) => {
                        const statusColor = getStatusColor(req.status);
                        const customer = req.user || req.userId;
                        const customerName = customer?.name || customer?.phone || 'Customer';
                        const mechanic = req.mechanic || req.mechanicId;
                        const mechanicName = mechanic?.name || 'Searching nearby...';

                        return (
                          <tr key={req._id} style={styles.tableRow}>
                            <td style={styles.td}>
                              <span style={styles.monoId}>
                                #{req.serviceNumber || req._id.slice(-6).toUpperCase()}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <strong style={{ fontSize: '0.85rem', color: '#0F172A' }}>
                                  {req.issueType ? req.issueType.replace('_', ' ') : 'Roadside Assistance'}
                                </strong>
                                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                                  {req.vehicle?.model || req.vehicle?.type || 'Standard Vehicle'}
                                  {req.vehicle?.registrationNo ? ` • ${req.vehicle.registrationNo}` : ''}
                                </span>
                              </div>
                            </td>
                            <td style={styles.td}>
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#0F172A' }}>
                                  {customerName}
                                </span>
                                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                                  {customer?.phone || '—'}
                                </span>
                              </div>
                            </td>
                            <td style={styles.td}>
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: '600', color: mechanic ? '#0F172A' : '#D97706' }}>
                                  {mechanicName}
                                </span>
                                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                                  {mechanic?.phone || (mechanic ? 'Partner on mission' : 'Radar active')}
                                </span>
                              </div>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontSize: '0.8rem', color: '#475569', maxWidth: '200px', display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={req.location?.address}>
                                {req.location?.address || 'GPS Coordinates Stored'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{
                                ...styles.statusBadge,
                                backgroundColor: statusColor.bg,
                                color: statusColor.text,
                                borderColor: statusColor.border,
                              }}>
                                <span style={{ ...styles.miniDot, backgroundColor: statusColor.dot }} />
                                {req.status.replace('_', ' ').toUpperCase()}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <strong style={{ fontSize: '0.88rem', color: '#0F172A' }}>
                                ₹{req.fare?.finalFare || req.fare?.estimatedFare || 0}
                              </strong>
                            </td>
                            <td style={styles.tdAction}>
                              <button
                                type="button"
                                onClick={() => setSelectedIncident(req)}
                                style={styles.inspectBtn}
                                title="Inspect incident telemetry and handshake"
                              >
                                <Eye size={14} />
                                <span>Inspect</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* 2. Mobile Responsive Incident Cards (< 900px, ZERO Horizontal Scroll) */}
              <div className="admin-mobile-card-view" style={{ marginTop: '1rem' }}>
                {isDispatchesLoading ? (
                  <div style={styles.emptyCardBox}>
                    <RefreshCw size={18} style={{ ...styles.spinIcon, margin: '0 auto 8px' }} />
                    <span>Loading dispatches from MongoDB Atlas...</span>
                  </div>
                ) : dispatches.length === 0 ? (
                  <div style={styles.emptyCardBox}>
                    <Radio size={24} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                    <p style={{ fontWeight: '600', color: '#0F172A', margin: 0 }}>No matching dispatches found.</p>
                  </div>
                ) : (
                  dispatches.map((req) => {
                    const statusColor = getStatusColor(req.status);
                    const customer = req.user || req.userId;
                    const customerName = customer?.name || customer?.phone || 'Customer';
                    const mechanic = req.mechanic || req.mechanicId;
                    const mechanicName = mechanic?.name || 'Searching nearby...';

                    return (
                      <div key={req._id} style={styles.mobileCard}>
                        <div style={styles.mobileCardHeader}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={styles.monoId}>
                              #{req.serviceNumber || req._id.slice(-6).toUpperCase()}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                              {req.createdAt ? new Date(req.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                          </div>
                          <span style={{
                            ...styles.statusBadge,
                            backgroundColor: statusColor.bg,
                            color: statusColor.text,
                            borderColor: statusColor.border,
                          }}>
                            <span style={{ ...styles.miniDot, backgroundColor: statusColor.dot }} />
                            {req.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>

                        <div style={styles.mobileCardBody}>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Issue:</span>
                            <strong style={styles.mobileCardVal}>
                              {req.issueType ? req.issueType.replace('_', ' ') : 'Roadside Help'}
                            </strong>
                          </div>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Customer:</span>
                            <span style={styles.mobileCardVal}>{customerName} ({customer?.phone || '—'})</span>
                          </div>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Mechanic:</span>
                            <span style={{ ...styles.mobileCardVal, color: mechanic ? '#0F172A' : '#D97706' }}>
                              {mechanicName}
                            </span>
                          </div>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Location:</span>
                            <span style={{ ...styles.mobileCardVal, maxWidth: '65%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={req.location?.address}>
                              {req.location?.address || 'GPS Stored'}
                            </span>
                          </div>
                        </div>

                        <div style={styles.mobileCardFooter}>
                          <div>
                            <span style={{ fontSize: '0.7rem', color: '#64748B', display: 'block' }}>Total Fare</span>
                            <strong style={{ fontSize: '0.95rem', color: '#0F172A' }}>
                              ₹{req.fare?.finalFare || req.fare?.estimatedFare || 0}
                            </strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedIncident(req)}
                            style={styles.mobileInspectBtn}
                          >
                            <Eye size={13} />
                            <span>Inspect Dossier</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* TAB 2: KYC MODERATION INSPECTOR                                     */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        {currentTab === 'kyc' && (
          <div style={{ marginTop: '0.5rem' }}>
            <AdminKYCPage isEmbedded={true} />
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* TAB 3: MECHANICS & FLEET DIRECTORY                                  */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        {currentTab === 'fleet' && (
          <div className="responsive-card" style={styles.sectionCard}>
            <div style={styles.sectionHeaderRow}>
              <div>
                <h2 style={styles.sectionTitle}>Mechanics & Fleet Directory</h2>
                <p style={styles.sectionSubtitle}>
                  Authorized partner mechanics, vehicle specialization, shift duty, and compliance suspension controls.
                </p>
              </div>

              <div style={styles.filterBar}>
                <div style={styles.searchBox}>
                  <Search size={15} color="#94A3B8" />
                  <input
                    type="text"
                    placeholder="Search mechanic, phone, shop, vehicle..."
                    value={mechanicSearch}
                    onChange={(e) => setMechanicSearch(e.target.value)}
                    style={styles.searchInput}
                  />
                  {mechanicSearch && (
                    <button onClick={() => setMechanicSearch('')} style={styles.clearBtn}>
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Filter Controls Row */}
            <div style={styles.filterControlsRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#64748B' }}>Verification:</span>
                {['all', 'approved', 'pending', 'suspended', 'rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setMechanicStatusFilter(st)}
                    style={{
                      ...styles.filterChip,
                      ...(mechanicStatusFilter === st ? styles.filterChipActive : {}),
                    }}
                  >
                    {st === 'all' ? 'All' : st.toUpperCase()}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#64748B' }}>Duty:</span>
                {['all', 'online', 'offline'].map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    onClick={() => setMechanicDutyFilter(dt)}
                    style={{
                      ...styles.filterChip,
                      ...(mechanicDutyFilter === dt ? styles.filterChipActive : {}),
                    }}
                  >
                    {dt === 'all' ? 'All' : dt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* 1. Desktop View (>= 900px) */}
            <div className="admin-desktop-table-view" style={{ marginTop: '1rem' }}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeadRow}>
                    <th style={styles.th}>Partner Name</th>
                    <th style={styles.th}>Workshop / Shop</th>
                    <th style={styles.th}>Fleet Vehicles</th>
                    <th style={styles.th}>Verification</th>
                    <th style={styles.th}>Shift Status</th>
                    <th style={styles.th}>Jobs Done</th>
                    <th style={styles.th}>Rating</th>
                    <th style={styles.thAction}>Admin Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isMechanicsLoading ? (
                    <tr>
                      <td colSpan="8" style={styles.emptyTd}>
                        <RefreshCw size={18} style={{ ...styles.spinIcon, margin: '0 auto 8px' }} />
                        <span>Loading mechanics directory from MongoDB...</span>
                      </td>
                    </tr>
                  ) : mechanics.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={styles.emptyTd}>
                        <Users size={24} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                        <p style={{ fontWeight: '600', color: '#0F172A', margin: 0 }}>No mechanics matching criteria.</p>
                      </td>
                    </tr>
                  ) : (
                    mechanics.map((m) => {
                      const isSuspended = m.verificationStatus === 'suspended';
                      const isApproved = m.verificationStatus === 'approved';
                      const isPending = m.verificationStatus === 'pending';
                      const vehicleFleet = Array.isArray(m.ownVehicleTypes) && m.ownVehicleTypes.length > 0
                        ? m.ownVehicleTypes.join(', ')
                        : (m.ownVehicleType || 'Standard');

                      return (
                        <tr key={m._id} style={styles.tableRow}>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <strong style={{ fontSize: '0.88rem', color: '#0F172A' }}>
                                {m.name || 'Partner Profile'}
                              </strong>
                              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                                {m.phone}
                              </span>
                            </div>
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontSize: '0.85rem', color: '#0F172A' }}>
                                {m.workshopName || m.shopName || 'Independent Mobile Fleet'}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                                {m.shopAddress?.city || m.address?.city || 'Bangalore'}
                              </span>
                            </div>
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontSize: '0.8rem', fontWeight: '600', color: '#0F172A' }}>
                                {vehicleFleet}
                              </span>
                              {m.ownVehicleNumber && (
                                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                                  {m.ownVehicleNumber} ({m.ownVehicleModel || 'Service Unit'})
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={styles.td}>
                            <span style={{
                              ...styles.statusBadge,
                              backgroundColor: isApproved ? '#DCFCE7' : isPending ? '#FEF3C7' : isSuspended ? '#FEF2F2' : '#F1F5F9',
                              color: isApproved ? '#166534' : isPending ? '#92400E' : isSuspended ? '#991B1B' : '#475569',
                              borderColor: isApproved ? '#BBF7D0' : isPending ? '#FDE68A' : isSuspended ? '#FECACA' : '#E2E8F0',
                            }}>
                              <span style={{
                                ...styles.miniDot,
                                backgroundColor: isApproved ? '#16A34A' : isPending ? '#D97706' : isSuspended ? '#DC2626' : '#94A3B8',
                              }} />
                              {m.verificationStatus ? m.verificationStatus.toUpperCase() : 'UNKNOWN'}
                            </span>
                          </td>
                          <td style={styles.td}>
                            <span style={{
                              ...styles.dutyBadge,
                              backgroundColor: m.isOnline ? '#DCFCE7' : '#F1F5F9',
                              color: m.isOnline ? '#166534' : '#64748B',
                              borderColor: m.isOnline ? '#BBF7D0' : '#E2E8F0',
                            }}>
                              <span style={{
                                ...styles.miniDot,
                                backgroundColor: m.isOnline ? '#16A34A' : '#94A3B8',
                              }} />
                              {m.isOnline ? 'ONLINE' : 'OFFLINE'}
                            </span>
                          </td>
                          <td style={styles.td}>
                            <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#0F172A' }}>
                              {m.totalJobsCompleted || 0}
                            </span>
                          </td>
                          <td style={styles.td}>
                            <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#D97706' }}>
                              {m.ratings?.average ? `${Number(m.ratings.average).toFixed(1)} ★` : '—'}
                            </span>
                          </td>
                          <td style={styles.tdAction}>
                            <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'flex-end' }}>
                              {isPending && (
                                <button
                                  type="button"
                                  onClick={() => handleSelectTab('kyc')}
                                  style={styles.reviewKycBtn}
                                  title="Inspect KYC documents"
                                >
                                  <ShieldCheck size={13} />
                                  <span>Review KYC</span>
                                </button>
                              )}

                              {isSuspended ? (
                                <button
                                  type="button"
                                  onClick={() => setSuspensionModal({
                                    isOpen: true,
                                    mechanic: m,
                                    action: 'reactivate',
                                    reason: '',
                                  })}
                                  style={styles.reactivateBtn}
                                  title="Reactivate mechanic account"
                                >
                                  <Unlock size={13} />
                                  <span>Reactivate</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setSuspensionModal({
                                    isOpen: true,
                                    mechanic: m,
                                    action: 'suspend',
                                    reason: '',
                                  })}
                                  style={styles.suspendBtn}
                                  title="Suspend mechanic account"
                                >
                                  <Lock size={13} />
                                  <span>Suspend</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* 2. Mobile Responsive Partner Cards (< 900px, ZERO Horizontal Scroll) */}
            <div className="admin-mobile-card-view" style={{ marginTop: '1rem' }}>
              {isMechanicsLoading ? (
                <div style={styles.emptyCardBox}>
                  <RefreshCw size={18} style={{ ...styles.spinIcon, margin: '0 auto 8px' }} />
                  <span>Loading mechanics directory...</span>
                </div>
              ) : mechanics.length === 0 ? (
                <div style={styles.emptyCardBox}>
                  <Users size={24} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                  <p style={{ fontWeight: '600', color: '#0F172A', margin: 0 }}>No mechanics found.</p>
                </div>
              ) : (
                mechanics.map((m) => {
                  const isSuspended = m.verificationStatus === 'suspended';
                  const isApproved = m.verificationStatus === 'approved';
                  const isPending = m.verificationStatus === 'pending';
                  const vehicleFleet = Array.isArray(m.ownVehicleTypes) && m.ownVehicleTypes.length > 0
                    ? m.ownVehicleTypes.join(', ')
                    : (m.ownVehicleType || 'Standard');

                  return (
                    <div key={m._id} style={styles.mobileCard}>
                      <div style={styles.mobileCardHeader}>
                        <div>
                          <strong style={{ fontSize: '0.9rem', color: '#0F172A', display: 'block' }}>
                            {m.name || 'Partner Profile'}
                          </strong>
                          <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{m.phone}</span>
                        </div>
                        <span style={{
                          ...styles.statusBadge,
                          backgroundColor: isApproved ? '#DCFCE7' : isPending ? '#FEF3C7' : isSuspended ? '#FEF2F2' : '#F1F5F9',
                          color: isApproved ? '#166534' : isPending ? '#92400E' : isSuspended ? '#991B1B' : '#475569',
                          borderColor: isApproved ? '#BBF7D0' : isPending ? '#FDE68A' : isSuspended ? '#FECACA' : '#E2E8F0',
                        }}>
                          {m.verificationStatus ? m.verificationStatus.toUpperCase() : 'UNKNOWN'}
                        </span>
                      </div>

                      <div style={styles.mobileCardBody}>
                        <div style={styles.mobileCardRow}>
                          <span style={styles.mobileCardLabel}>Workshop:</span>
                          <span style={styles.mobileCardVal}>{m.workshopName || m.shopName || 'Mobile Fleet'}</span>
                        </div>
                        <div style={styles.mobileCardRow}>
                          <span style={styles.mobileCardLabel}>Fleet:</span>
                          <span style={styles.mobileCardVal}>{vehicleFleet}</span>
                        </div>
                        <div style={styles.mobileCardRow}>
                          <span style={styles.mobileCardLabel}>Shift Duty:</span>
                          <span style={{
                            ...styles.dutyBadge,
                            backgroundColor: m.isOnline ? '#DCFCE7' : '#F1F5F9',
                            color: m.isOnline ? '#166534' : '#64748B',
                          }}>
                            {m.isOnline ? 'ONLINE' : 'OFFLINE'}
                          </span>
                        </div>
                        <div style={styles.mobileCardRow}>
                          <span style={styles.mobileCardLabel}>Rating & Jobs:</span>
                          <span style={styles.mobileCardVal}>
                            {m.ratings?.average ? `${Number(m.ratings.average).toFixed(1)} ★` : '—'} • {m.totalJobsCompleted || 0} Jobs
                          </span>
                        </div>
                      </div>

                      <div style={styles.mobileCardFooter}>
                        {isPending && (
                          <button
                            type="button"
                            onClick={() => handleSelectTab('kyc')}
                            style={styles.reviewKycBtn}
                          >
                            <ShieldCheck size={13} /> Review KYC
                          </button>
                        )}
                        {isSuspended ? (
                          <button
                            type="button"
                            onClick={() => setSuspensionModal({ isOpen: true, mechanic: m, action: 'reactivate', reason: '' })}
                            style={styles.reactivateBtn}
                          >
                            <Unlock size={13} /> Reactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSuspensionModal({ isOpen: true, mechanic: m, action: 'suspend', reason: '' })}
                            style={styles.suspendBtn}
                          >
                            <Lock size={13} /> Suspend
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* TAB 4: SERVICE REQUESTS HISTORICAL AUDIT LEDGER                     */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        {currentTab === 'requests' && (
          <div className="responsive-card" style={styles.sectionCard}>
            <div style={styles.sectionHeaderRow}>
              <div>
                <h2 style={styles.sectionTitle}>Service Requests Historical Audit Ledger</h2>
                <p style={styles.sectionSubtitle}>
                  Forensic audit trail of all customer roadside assistance tickets, OTP handshakes, and fare breakdowns.
                </p>
              </div>

              <div style={styles.filterBar}>
                <div style={styles.searchBox}>
                  <Search size={15} color="#94A3B8" />
                  <input
                    type="text"
                    placeholder="Search incident, registration, user..."
                    value={dispatchSearch}
                    onChange={(e) => setDispatchSearch(e.target.value)}
                    style={styles.searchInput}
                  />
                  {dispatchSearch && (
                    <button onClick={() => setDispatchSearch('')} style={styles.clearBtn}>
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Status Filter */}
            <div style={styles.statusChipsRow}>
              {['all', 'completed', 'active', 'cancelled', 'pending'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setDispatchFilter(st)}
                  style={{
                    ...styles.filterChip,
                    ...(dispatchFilter === st ? styles.filterChipActive : {}),
                  }}
                >
                  {st === 'all' ? 'All Requests' : st.toUpperCase()}
                </button>
              ))}
            </div>

            {/* 1. Desktop View (>= 900px) */}
            <div className="admin-desktop-table-view" style={{ marginTop: '1rem' }}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.tableHeadRow}>
                    <th style={styles.th}>Date & ID</th>
                    <th style={styles.th}>Customer</th>
                    <th style={styles.th}>Mechanic</th>
                    <th style={styles.th}>Issue Type</th>
                    <th style={styles.th}>Handshake OTP</th>
                    <th style={styles.th}>Final Fare</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.thAction}>Audit Details</th>
                  </tr>
                </thead>
                <tbody>
                  {isDispatchesLoading ? (
                    <tr>
                      <td colSpan="8" style={styles.emptyTd}>
                        <RefreshCw size={18} style={{ ...styles.spinIcon, margin: '0 auto 8px' }} />
                        <span>Querying request audit records from MongoDB...</span>
                      </td>
                    </tr>
                  ) : dispatches.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={styles.emptyTd}>
                        <FileText size={24} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                        <p style={{ fontWeight: '600', color: '#0F172A', margin: 0 }}>Zero service requests found.</p>
                      </td>
                    </tr>
                  ) : (
                    dispatches.map((req) => {
                      const statusColor = getStatusColor(req.status);
                      const customer = req.user || req.userId;
                      const customerName = customer?.name || customer?.phone || 'Customer';
                      const mechanic = req.mechanic || req.mechanicId;
                      const mechanicName = mechanic?.name || 'Unassigned';
                      const createdDate = req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      }) : '—';

                      return (
                        <tr key={req._id} style={styles.tableRow}>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={styles.monoId}>
                                #{req.serviceNumber || req._id.slice(-6).toUpperCase()}
                              </span>
                              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                                {createdDate}
                              </span>
                            </div>
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <strong style={{ fontSize: '0.85rem', color: '#0F172A' }}>
                                {customerName}
                              </strong>
                              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                                {customer?.phone || '—'}
                              </span>
                            </div>
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <strong style={{ fontSize: '0.85rem', color: '#0F172A' }}>
                                {mechanicName}
                              </strong>
                              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                                {mechanic?.workshopName || '—'}
                              </span>
                            </div>
                          </td>
                          <td style={styles.td}>
                            <span style={{ fontSize: '0.82rem', fontWeight: '600', color: '#0F172A' }}>
                              {req.issueType ? req.issueType.replace('_', ' ') : 'General Assistance'}
                            </span>
                          </td>
                          <td style={styles.td}>
                            {req.arrivalOtp ? (
                              <span style={styles.otpPill}>
                                OTP: <strong>{req.arrivalOtp}</strong>
                              </span>
                            ) : (
                              <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Verified / N/A</span>
                            )}
                          </td>
                          <td style={styles.td}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <strong style={{ fontSize: '0.88rem', color: '#0F172A' }}>
                                ₹{req.fare?.finalFare || req.fare?.estimatedFare || 0}
                              </strong>
                              {req.fare?.platformFee > 0 && (
                                <span style={{ fontSize: '0.7rem', color: '#16A34A' }}>
                                  Fee: ₹{req.fare.platformFee}
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={styles.td}>
                            <span style={{
                              ...styles.statusBadge,
                              backgroundColor: statusColor.bg,
                              color: statusColor.text,
                              borderColor: statusColor.border,
                            }}>
                              {req.status.toUpperCase()}
                            </span>
                          </td>
                          <td style={styles.tdAction}>
                            <button
                              type="button"
                              onClick={() => setSelectedIncident(req)}
                              style={styles.inspectBtn}
                              title="Audit incident log"
                            >
                              <FileText size={14} />
                              <span>Dossier</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* 2. Mobile Responsive Audit Cards (< 900px, ZERO Horizontal Scroll) */}
            <div className="admin-mobile-card-view" style={{ marginTop: '1rem' }}>
              {isDispatchesLoading ? (
                <div style={styles.emptyCardBox}>
                  <RefreshCw size={18} style={{ ...styles.spinIcon, margin: '0 auto 8px' }} />
                  <span>Loading audit log...</span>
                </div>
              ) : dispatches.length === 0 ? (
                <div style={styles.emptyCardBox}>
                  <FileText size={24} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                  <p style={{ fontWeight: '600', color: '#0F172A', margin: 0 }}>No records found.</p>
                </div>
              ) : (
                dispatches.map((req) => {
                  const statusColor = getStatusColor(req.status);
                  const customer = req.user || req.userId;
                  const customerName = customer?.name || customer?.phone || 'Customer';
                  const mechanic = req.mechanic || req.mechanicId;
                  const mechanicName = mechanic?.name || 'Unassigned';

                  return (
                    <div key={req._id} style={styles.mobileCard}>
                      <div style={styles.mobileCardHeader}>
                        <div>
                          <span style={styles.monoId}>
                            #{req.serviceNumber || req._id.slice(-6).toUpperCase()}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: '#64748B', marginLeft: '6px' }}>
                            {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : ''}
                          </span>
                        </div>
                        <span style={{
                          ...styles.statusBadge,
                          backgroundColor: statusColor.bg,
                          color: statusColor.text,
                          borderColor: statusColor.border,
                        }}>
                          {req.status.toUpperCase()}
                        </span>
                      </div>

                      <div style={styles.mobileCardBody}>
                        <div style={styles.mobileCardRow}>
                          <span style={styles.mobileCardLabel}>Customer:</span>
                          <span style={styles.mobileCardVal}>{customerName}</span>
                        </div>
                        <div style={styles.mobileCardRow}>
                          <span style={styles.mobileCardLabel}>Mechanic:</span>
                          <span style={styles.mobileCardVal}>{mechanicName}</span>
                        </div>
                        <div style={styles.mobileCardRow}>
                          <span style={styles.mobileCardLabel}>Issue:</span>
                          <strong style={styles.mobileCardVal}>{req.issueType || 'General'}</strong>
                        </div>
                        {req.arrivalOtp && (
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Handshake OTP:</span>
                            <span style={styles.otpPill}>{req.arrivalOtp}</span>
                          </div>
                        )}
                      </div>

                      <div style={styles.mobileCardFooter}>
                        <div>
                          <span style={{ fontSize: '0.7rem', color: '#64748B' }}>Final Fare</span>
                          <strong style={{ fontSize: '0.95rem', color: '#0F172A', display: 'block' }}>
                            ₹{req.fare?.finalFare || req.fare?.estimatedFare || 0}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedIncident(req)}
                          style={styles.mobileInspectBtn}
                        >
                          <FileText size={13} />
                          <span>Audit Dossier</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* TAB 5: REVENUE, PLATFORM COMMISSION & STATUTORY GST 18% LEDGER      */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        {currentTab === 'revenue' && (
          <div>
            {/* Financial Metrics Cards */}
            <div style={styles.kpiGrid}>
              <div className="responsive-card" style={styles.kpiCard}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiLabel}>Gross Merchandise Value (GMV)</span>
                  <div style={{ ...styles.kpiIconWrap, backgroundColor: '#EFF6FF' }}>
                    <IndianRupee size={16} color="var(--primary, #E11D48)" />
                  </div>
                </div>
                <p style={styles.kpiVal}>
                  ₹{(financials?.summary?.totalGMV || 0).toLocaleString('en-IN')}
                </p>
                <span style={styles.kpiSub}>
                  Total roadside assistance billing completed
                </span>
              </div>

              <div className="responsive-card" style={styles.kpiCard}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiLabel}>Platform Convenience Fees</span>
                  <div style={{ ...styles.kpiIconWrap, backgroundColor: '#DCFCE7' }}>
                    <TrendingUp size={16} color="#16A34A" />
                  </div>
                </div>
                <p style={{ ...styles.kpiVal, color: '#16A34A' }}>
                  ₹{(financials?.summary?.totalPlatformFees || 0).toLocaleString('en-IN')}
                </p>
                <span style={styles.kpiSub}>
                  Net platform revenue collected (7%–12% take rate)
                </span>
              </div>

              <div className="responsive-card" style={styles.kpiCard}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiLabel}>GST 18% Compliance Ledger</span>
                  <div style={{ ...styles.kpiIconWrap, backgroundColor: '#FEF3C7' }}>
                    <CreditCard size={16} color="#D97706" />
                  </div>
                </div>
                <p style={{ ...styles.kpiVal, color: '#D97706' }}>
                  ₹{(financials?.summary?.totalGst || 0).toLocaleString('en-IN')}
                </p>
                <span style={styles.kpiSub}>
                  Statutory GST collected for government filing
                </span>
              </div>

              <div className="responsive-card" style={styles.kpiCard}>
                <div style={styles.kpiHeader}>
                  <span style={styles.kpiLabel}>Partner Payouts Disbursed</span>
                  <div style={{ ...styles.kpiIconWrap, backgroundColor: '#EFF6FF' }}>
                    <Wrench size={16} color="#2563EB" />
                  </div>
                </div>
                <p style={{ ...styles.kpiVal, color: '#2563EB' }}>
                  ₹{(financials?.summary?.netPartnerPayout || 0).toLocaleString('en-IN')}
                </p>
                <span style={styles.kpiSub}>
                  Disbursed to mechanics across {financials?.summary?.completedJobsCount || 0} jobs
                </span>
              </div>
            </div>

            {/* Recent Completed Transactions */}
            <div className="responsive-card" style={{ ...styles.sectionCard, marginTop: '1.25rem' }}>
              <div style={styles.sectionHeaderRow}>
                <div>
                  <h2 style={styles.sectionTitle}>Completed Roadside Transactions Ledger</h2>
                  <p style={styles.sectionSubtitle}>
                    Itemized billing records, convenience fee deduction, and tax breakdown for auditing.
                  </p>
                </div>
                <span style={styles.ledgerCountBadge}>
                  {financials?.recentTransactions?.length || 0} Recent Audits
                </span>
              </div>

              {/* 1. Desktop View (>= 900px) */}
              <div className="admin-desktop-table-view" style={{ marginTop: '1rem' }}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeadRow}>
                      <th style={styles.th}>Job ID</th>
                      <th style={styles.th}>Customer</th>
                      <th style={styles.th}>Partner Mechanic</th>
                      <th style={styles.th}>Labor Bill</th>
                      <th style={styles.th}>Platform Fee</th>
                      <th style={styles.th}>GST (18%)</th>
                      <th style={styles.th}>Total GMV</th>
                      <th style={styles.th}>Partner Payout</th>
                      <th style={styles.thAction}>Invoice</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isFinancialsLoading ? (
                      <tr>
                        <td colSpan="9" style={styles.emptyTd}>
                          <RefreshCw size={18} style={{ ...styles.spinIcon, margin: '0 auto 8px' }} />
                          <span>Aggregating ledger from MongoDB Atlas...</span>
                        </td>
                      </tr>
                    ) : !financials?.recentTransactions || financials.recentTransactions.length === 0 ? (
                      <tr>
                        <td colSpan="9" style={styles.emptyTd}>
                          <IndianRupee size={24} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                          <p style={{ fontWeight: '600', color: '#0F172A', margin: 0 }}>No completed billing transactions yet.</p>
                          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                            Once jobs are finished and settled, itemized records will appear here.
                          </span>
                        </td>
                      </tr>
                    ) : (
                      financials.recentTransactions.map((tx) => {
                        const totalFare = tx.fare?.finalFare || 0;
                        const platformFee = tx.fare?.platformFee || tx.fare?.fareBreakdown?.convenienceFee || 0;
                        const gst = tx.fare?.gst || 0;
                        const labor = tx.fare?.fareBreakdown?.laborCharge || 0;
                        const partnerPayout = Math.max(0, totalFare - platformFee - gst);
                        const customer = tx.user || tx.userId;
                        const mechanic = tx.mechanic || tx.mechanicId;

                        return (
                          <tr key={tx._id} style={styles.tableRow}>
                            <td style={styles.td}>
                              <span style={styles.monoId}>
                                #{tx.serviceNumber || tx._id.slice(-6).toUpperCase()}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#0F172A' }}>
                                {customer?.name || customer?.phone || 'Customer'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontSize: '0.85rem', color: '#0F172A' }}>
                                {mechanic?.name || 'Assigned Partner'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontSize: '0.85rem', color: '#475569' }}>
                                ₹{labor}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#16A34A' }}>
                                ₹{platformFee}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontSize: '0.85rem', color: '#D97706' }}>
                                ₹{gst}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <strong style={{ fontSize: '0.88rem', color: '#0F172A' }}>
                                ₹{totalFare}
                              </strong>
                            </td>
                            <td style={styles.td}>
                              <strong style={{ fontSize: '0.88rem', color: '#2563EB' }}>
                                ₹{partnerPayout}
                              </strong>
                            </td>
                            <td style={styles.tdAction}>
                              <button
                                type="button"
                                onClick={() => downloadInvoicePdf(tx._id)}
                                style={styles.invoiceLinkBtn}
                                title="Download statutory IRDAI Tax Invoice (PDF)"
                              >
                                <Download size={13} />
                                <span>Tax Bill (PDF)</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* 2. Mobile Responsive Transaction Cards (< 900px, ZERO Horizontal Scroll) */}
              <div className="admin-mobile-card-view" style={{ marginTop: '1rem' }}>
                {isFinancialsLoading ? (
                  <div style={styles.emptyCardBox}>
                    <RefreshCw size={18} style={{ ...styles.spinIcon, margin: '0 auto 8px' }} />
                    <span>Aggregating ledger...</span>
                  </div>
                ) : !financials?.recentTransactions || financials.recentTransactions.length === 0 ? (
                  <div style={styles.emptyCardBox}>
                    <IndianRupee size={24} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                    <p style={{ fontWeight: '600', color: '#0F172A', margin: 0 }}>No completed billing transactions yet.</p>
                  </div>
                ) : (
                  financials.recentTransactions.map((tx) => {
                    const totalFare = tx.fare?.finalFare || 0;
                    const platformFee = tx.fare?.platformFee || tx.fare?.fareBreakdown?.convenienceFee || 0;
                    const gst = tx.fare?.gst || 0;
                    const partnerPayout = Math.max(0, totalFare - platformFee - gst);
                    const customer = tx.user || tx.userId;
                    const mechanic = tx.mechanic || tx.mechanicId;

                    return (
                      <div key={tx._id} style={styles.mobileCard}>
                        <div style={styles.mobileCardHeader}>
                          <span style={styles.monoId}>
                            #{tx.serviceNumber || tx._id.slice(-6).toUpperCase()}
                          </span>
                          <strong style={{ fontSize: '1rem', color: '#0F172A' }}>
                            ₹{totalFare}
                          </strong>
                        </div>

                        <div style={styles.mobileCardBody}>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Customer:</span>
                            <span style={styles.mobileCardVal}>{customer?.name || 'Customer'}</span>
                          </div>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Partner:</span>
                            <span style={styles.mobileCardVal}>{mechanic?.name || 'Partner'}</span>
                          </div>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Platform Fee (Rev):</span>
                            <span style={{ ...styles.mobileCardVal, color: '#16A34A' }}>₹{platformFee}</span>
                          </div>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>GST (18%):</span>
                            <span style={{ ...styles.mobileCardVal, color: '#D97706' }}>₹{gst}</span>
                          </div>
                          <div style={styles.mobileCardRow}>
                            <span style={styles.mobileCardLabel}>Net Partner Payout:</span>
                            <strong style={{ ...styles.mobileCardVal, color: '#2563EB' }}>₹{partnerPayout}</strong>
                          </div>
                        </div>

                        <div style={styles.mobileCardFooter}>
                          <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Status: Settled</span>
                          <button
                            type="button"
                            onClick={() => downloadInvoicePdf(tx._id)}
                            style={styles.invoiceLinkBtn}
                            title="Download statutory IRDAI Tax Invoice (PDF)"
                          >
                            <Download size={13} />
                            <span>Tax Bill (PDF)</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* INCIDENT AUDIT / TELEMETRY INSPECTION MODAL DRAWER                     */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {selectedIncident && (
        <div style={styles.modalOverlay} onClick={() => setSelectedIncident(null)}>
          <div style={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={styles.modalHeaderIcon}>
                  <FileText size={20} color="var(--primary, #E11D48)" />
                </div>
                <div>
                  <h3 style={styles.modalTitle}>
                    Incident Dossier #{selectedIncident.serviceNumber || selectedIncident._id.slice(-6).toUpperCase()}
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    Created: {new Date(selectedIncident.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                style={styles.modalCloseBtn}
              >
                <X size={18} />
              </button>
            </div>

            <div style={styles.modalBody}>
              {/* Status Header Pill */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#475569' }}>
                  Lifecycle Status:
                </span>
                <span style={{
                  ...styles.statusBadge,
                  ...getStatusColor(selectedIncident.status),
                }}>
                  {selectedIncident.status.toUpperCase()}
                </span>
              </div>

              {/* 2-Column Incident Summary */}
              <div style={styles.modalGrid}>
                {/* Customer Details */}
                <div style={styles.modalSectionBox}>
                  <h4 style={styles.boxTitle}>
                    <Users size={15} color="var(--primary, #E11D48)" /> Customer Record
                  </h4>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Name:</span>
                    <strong style={styles.infoVal}>
                      {(selectedIncident.user || selectedIncident.userId)?.name || 'Customer'}
                    </strong>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Phone:</span>
                    <strong style={styles.infoVal}>
                      {(selectedIncident.user || selectedIncident.userId)?.phone || '—'}
                    </strong>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Email:</span>
                    <strong style={styles.infoVal}>
                      {(selectedIncident.user || selectedIncident.userId)?.email || '—'}
                    </strong>
                  </div>
                </div>

                {/* Mechanic Details */}
                <div style={styles.modalSectionBox}>
                  <h4 style={styles.boxTitle}>
                    <Wrench size={15} color="#2563EB" /> Assigned Partner
                  </h4>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Mechanic:</span>
                    <strong style={styles.infoVal}>
                      {(selectedIncident.mechanic || selectedIncident.mechanicId)?.name || 'Searching...'}
                    </strong>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Workshop:</span>
                    <strong style={styles.infoVal}>
                      {(selectedIncident.mechanic || selectedIncident.mechanicId)?.workshopName || 'Mobile Fleet'}
                    </strong>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.infoLabel}>Phone:</span>
                    <strong style={styles.infoVal}>
                      {(selectedIncident.mechanic || selectedIncident.mechanicId)?.phone || '—'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Vehicle & Breakdown Details */}
              <div style={{ ...styles.modalSectionBox, marginTop: '1rem' }}>
                <h4 style={styles.boxTitle}>
                  <Car size={15} color="#D97706" /> Breakdown & Vehicle Telemetry
                </h4>
                <div style={styles.modalGrid}>
                  <div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Category:</span>
                      <strong style={styles.infoVal}>{selectedIncident.vehicle?.type || 'Standard'}</strong>
                    </div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Model:</span>
                      <strong style={styles.infoVal}>{selectedIncident.vehicle?.model || '—'}</strong>
                    </div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Reg No:</span>
                      <strong style={styles.infoVal}>{selectedIncident.vehicle?.registrationNo || '—'}</strong>
                    </div>
                  </div>
                  <div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Issue Type:</span>
                      <strong style={styles.infoVal}>{selectedIncident.issueType || 'General'}</strong>
                    </div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Arrival OTP:</span>
                      <strong style={{ ...styles.infoVal, color: 'var(--primary, #E11D48)' }}>
                        {selectedIncident.arrivalOtp || 'Verified / N/A'}
                      </strong>
                    </div>
                    <div style={styles.infoRow}>
                      <span style={styles.infoLabel}>Coordinates:</span>
                      <strong style={{ ...styles.infoVal, fontSize: '0.75rem' }}>
                        {selectedIncident.location?.coordinates ? `${selectedIncident.location.coordinates[1]}, ${selectedIncident.location.coordinates[0]}` : '—'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={styles.infoLabel}>Address:</span>
                  <p style={{ fontSize: '0.85rem', color: '#0F172A', marginTop: '3px', lineHeight: '1.4' }}>
                    {selectedIncident.location?.address || 'No address text available'}
                  </p>
                </div>

                {selectedIncident.issueDescription && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <span style={styles.infoLabel}>Problem Description:</span>
                    <p style={{ fontSize: '0.85rem', color: '#0F172A', marginTop: '3px', fontStyle: 'italic' }}>
                      "{selectedIncident.issueDescription}"
                    </p>
                  </div>
                )}
              </div>

              {/* Itemized Financial Breakdown */}
              <div style={{ ...styles.modalSectionBox, marginTop: '1rem' }}>
                <h4 style={styles.boxTitle}>
                  <IndianRupee size={15} color="#16A34A" /> Itemized Financial Settlement
                </h4>
                <div style={styles.statList}>
                  <div style={styles.statRow}>
                    <span style={styles.statLabel}>Base Dispatch Charge</span>
                    <strong>₹{selectedIncident.fare?.fareBreakdown?.baseFare || 0}</strong>
                  </div>
                  <div style={styles.statRow}>
                    <span style={styles.statLabel}>Labor & Repair Work</span>
                    <strong>₹{selectedIncident.fare?.fareBreakdown?.laborCharge || 0}</strong>
                  </div>
                  <div style={styles.statRow}>
                    <span style={styles.statLabel}>Parts & Consumables</span>
                    <strong>₹{selectedIncident.fare?.fareBreakdown?.partsCharge || 0}</strong>
                  </div>
                  <div style={styles.statRow}>
                    <span style={styles.statLabel}>Platform Convenience Fee</span>
                    <strong style={{ color: '#16A34A' }}>₹{selectedIncident.fare?.platformFee || selectedIncident.fare?.fareBreakdown?.convenienceFee || 0}</strong>
                  </div>
                  <div style={styles.statRow}>
                    <span style={styles.statLabel}>Statutory GST (18%)</span>
                    <strong style={{ color: '#D97706' }}>₹{selectedIncident.fare?.gst || 0}</strong>
                  </div>
                  <div style={{ ...styles.statRow, borderTop: '2px solid #E2E8F0', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.95rem', fontWeight: '800', color: '#0F172A' }}>Final Settled Amount</span>
                    <strong style={{ fontSize: '1.05rem', fontWeight: '800', color: 'var(--primary, #E11D48)' }}>
                      ₹{selectedIncident.fare?.finalFare || selectedIncident.fare?.estimatedFare || 0}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div style={styles.modalFooter}>
              <button
                type="button"
                onClick={() => downloadInvoicePdf(selectedIncident)}
                style={styles.invoiceModalBtn}
                title="Download statutory IRDAI Tax Invoice (PDF)"
              >
                <Download size={14} />
                <span>Download Tax Invoice (PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                style={styles.modalDismissBtn}
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* PARTNER SUSPENSION / REACTIVATION MODAL                               */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {suspensionModal.isOpen && (
        <div style={styles.modalOverlay} onClick={() => !isSubmittingSuspension && setSuspensionModal({ isOpen: false, mechanic: null, action: 'suspend', reason: '' })}>
          <div style={{ ...styles.modalContainer, maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{
                  ...styles.modalHeaderIcon,
                  backgroundColor: suspensionModal.action === 'suspend' ? '#FEF2F2' : '#F0FDF4',
                }}>
                  {suspensionModal.action === 'suspend' ? <Lock size={18} color="#DC2626" /> : <Unlock size={18} color="#16A34A" />}
                </div>
                <div>
                  <h3 style={styles.modalTitle}>
                    {suspensionModal.action === 'suspend' ? 'Suspend Partner Account' : 'Reactivate Partner Account'}
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    {suspensionModal.mechanic?.name} ({suspensionModal.mechanic?.phone})
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSuspensionModal({ isOpen: false, mechanic: null, action: 'suspend', reason: '' })}
                style={styles.modalCloseBtn}
                disabled={isSubmittingSuspension}
              >
                <X size={18} />
              </button>
            </div>

            <div style={styles.modalBody}>
              <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: '1.5' }}>
                {suspensionModal.action === 'suspend'
                  ? 'Suspending this mechanic will immediately force them offline, revoke dispatch alerts, and prevent login until administrative review clears them.'
                  : 'Reactivating this mechanic will restore their verified partner status and permit them to toggle on-duty shifts for live dispatches.'}
              </p>

              {suspensionModal.action === 'suspend' && (
                <div style={{ marginTop: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#0F172A', marginBottom: '0.35rem' }}>
                    Compliance / Suspension Reason *
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter compliance breach or audit reason (e.g., Customer pricing dispute, document expiry)..."
                    value={suspensionModal.reason}
                    onChange={(e) => setSuspensionModal({ ...suspensionModal, reason: e.target.value })}
                    style={styles.modalTextarea}
                  />
                </div>
              )}
            </div>

            <div style={styles.modalFooter}>
              <button
                type="button"
                onClick={() => setSuspensionModal({ isOpen: false, mechanic: null, action: 'suspend', reason: '' })}
                disabled={isSubmittingSuspension}
                style={styles.modalCancelBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleToggleSuspension}
                disabled={isSubmittingSuspension}
                style={{
                  ...styles.modalActionConfirmBtn,
                  backgroundColor: suspensionModal.action === 'suspend' ? '#DC2626' : '#16A34A',
                }}
              >
                {isSubmittingSuspension ? (
                  <RefreshCw size={14} style={styles.spinIcon} />
                ) : suspensionModal.action === 'suspend' ? (
                  <Lock size={14} />
                ) : (
                  <Unlock size={14} />
                )}
                <span>
                  {isSubmittingSuspension
                    ? 'Processing...'
                    : suspensionModal.action === 'suspend'
                    ? 'Confirm Suspension'
                    : 'Confirm Reactivation'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: STATUS COLOR RESOLVER
// ─────────────────────────────────────────────────────────────────────────────
function getStatusColor(status) {
  switch (status) {
    case 'completed':
      return { bg: '#DCFCE7', text: '#166534', border: '#BBF7D0', dot: '#16A34A' };
    case 'in_progress':
    case 'arrived':
      return { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', dot: '#2563EB' };
    case 'en_route':
    case 'accepted':
      return { bg: '#FEF3C7', text: '#92400E', border: '#FDE68A', dot: '#D97706' };
    case 'pending':
      return { bg: '#FFF1F2', text: '#9F1239', border: '#FECDD3', dot: '#E11D48' };
    case 'cancelled':
      return { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0', dot: '#94A3B8' };
    default:
      return { bg: '#F8FAFC', text: '#334155', border: '#E2E8F0', dot: '#64748B' };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN TOKENS & STYLES (Strict index.css Master System)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  pageWrapper: {
    minHeight: 'calc(100vh - 65px)',
    backgroundColor: 'var(--canvas, #F8FAFC)',
    padding: 'clamp(1rem, 2.5vw, 2.25rem) 1rem',
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.25rem 1.5rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
    marginBottom: '1.25rem',
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  headerIconBox: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    backgroundColor: 'rgba(225, 29, 72, 0.08)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontSize: 'clamp(1.15rem, 2.2vw, 1.4rem)',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.82rem',
    color: '#64748B',
    marginTop: '2px',
    margin: 0,
  },
  liveBeacon: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: '#FEF2F2',
    color: '#991B1B',
    fontSize: '0.68rem',
    fontWeight: '800',
    padding: '2px 8px',
    borderRadius: '9999px',
    border: '1px solid #FECACA',
    letterSpacing: '0.04em',
  },
  pulseDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#DC2626',
    boxShadow: '0 0 0 2px rgba(220, 38, 38, 0.25)',
  },
  syncTimestamp: {
    fontSize: '0.75rem',
    color: '#64748B',
    fontWeight: '600',
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.45rem 0.85rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.78rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  spinIcon: {
    animation: 'spin 1s linear infinite',
  },

  // Tab Navigation Bar
  tabBarWrapper: {
    borderTop: '1px solid #F1F5F9',
    marginTop: '1.15rem',
    paddingTop: '0.85rem',
  },
  tabItem: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.5rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid transparent',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontSize: '0.8rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  tabItemActive: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderColor: '#0F172A',
  },
  tabBadgeActive: {
    backgroundColor: 'var(--primary, #E11D48)',
    color: '#FFFFFF',
    fontSize: '0.68rem',
    fontWeight: '800',
    padding: '1px 6px',
    borderRadius: '9999px',
  },
  tabBadgeWarning: {
    backgroundColor: '#D97706',
    color: '#FFFFFF',
    fontSize: '0.68rem',
    fontWeight: '800',
    padding: '1px 6px',
    borderRadius: '9999px',
  },
  tabBadgeNeutral: {
    backgroundColor: '#E2E8F0',
    color: '#334155',
    fontSize: '0.68rem',
    fontWeight: '800',
    padding: '1px 6px',
    borderRadius: '9999px',
  },

  // KPI Grid
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
    gap: '1rem',
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    padding: '1.15rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  },
  kpiHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.5rem',
  },
  kpiLabel: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  kpiIconWrap: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiVal: {
    fontSize: 'clamp(1.35rem, 2.5vw, 1.7rem)',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.25rem',
    lineHeight: 1.1,
  },
  kpiSub: {
    fontSize: '0.75rem',
    color: '#64748B',
  },

  // Section Card
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.25rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  },
  sectionHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '0.85rem',
    marginBottom: '0.85rem',
  },
  sectionTitle: {
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  sectionSubtitle: {
    fontSize: '0.8rem',
    color: '#64748B',
    marginTop: '2px',
    margin: 0,
  },

  // Filters & Search
  filterBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.4rem 0.65rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    minWidth: '220px',
  },
  searchInput: {
    border: 'none',
    backgroundColor: 'transparent',
    outline: 'none',
    fontSize: '0.82rem',
    color: '#0F172A',
    width: '100%',
  },
  clearBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#94A3B8',
    padding: 0,
    display: 'flex',
  },
  statusChipsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    flexWrap: 'wrap',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid #F1F5F9',
  },
  filterControlsRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '0.85rem',
    paddingBottom: '0.75rem',
    borderBottom: '1px solid #F1F5F9',
  },
  filterChip: {
    padding: '0.3rem 0.7rem',
    borderRadius: '9999px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    color: '#475569',
    fontSize: '0.72rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  filterChipActive: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderColor: '#0F172A',
  },

  // Desktop Table Styles (No min-width, fluid 100%)
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
  },
  tableHeadRow: {
    borderBottom: '1px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  th: {
    padding: '0.7rem 0.8rem',
    fontSize: '0.72rem',
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  thAction: {
    padding: '0.7rem 0.8rem',
    fontSize: '0.72rem',
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    textAlign: 'right',
  },
  tableRow: {
    borderBottom: '1px solid #F1F5F9',
    transition: 'background-color 0.15s ease',
  },
  td: {
    padding: '0.8rem 0.8rem',
    verticalAlign: 'middle',
  },
  tdAction: {
    padding: '0.8rem 0.8rem',
    verticalAlign: 'middle',
    textAlign: 'right',
  },
  emptyTd: {
    padding: '2.5rem 1rem',
    textAlign: 'center',
    color: '#64748B',
    fontSize: '0.85rem',
  },
  monoId: {
    fontFamily: 'monospace',
    fontWeight: '700',
    fontSize: '0.82rem',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    padding: '2px 6px',
    borderRadius: '4px',
  },

  // Mobile Incident & Partner Card Styles (< 900px)
  mobileCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.95rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  },
  mobileCardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: '0.5rem',
    borderBottom: '1px solid #F1F5F9',
  },
  mobileCardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  mobileCardRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
  },
  mobileCardLabel: {
    color: '#64748B',
    fontWeight: '600',
    flexShrink: 0,
  },
  mobileCardVal: {
    color: '#0F172A',
    fontWeight: '700',
    textAlign: 'right',
  },
  mobileCardFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: '0.55rem',
    borderTop: '1px solid #F1F5F9',
  },
  mobileInspectBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.45rem 0.9rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  emptyCardBox: {
    padding: '2.5rem 1rem',
    textAlign: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px dashed #CBD5E1',
    color: '#64748B',
  },

  // Status Badges
  statusBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 8px',
    borderRadius: '9999px',
    fontSize: '0.7rem',
    fontWeight: '800',
    letterSpacing: '0.03em',
    border: '1px solid transparent',
  },
  dutyBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '2px 8px',
    borderRadius: '9999px',
    fontSize: '0.7rem',
    fontWeight: '800',
    border: '1px solid transparent',
  },
  miniDot: {
    width: '5px',
    height: '5px',
    borderRadius: '50%',
  },
  otpPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#FEF2F2',
    color: '#991B1B',
    fontSize: '0.72rem',
    fontWeight: '700',
    padding: '2px 6px',
    borderRadius: '4px',
    border: '1px solid #FECACA',
  },

  // Buttons
  inspectBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.75rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#0F172A',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  reviewKycBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.65rem',
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    borderRadius: '6px',
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#92400E',
    cursor: 'pointer',
  },
  suspendBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.65rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '6px',
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#DC2626',
    cursor: 'pointer',
  },
  reactivateBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.65rem',
    backgroundColor: '#DCFCE7',
    border: '1px solid #BBF7D0',
    borderRadius: '6px',
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#166534',
    cursor: 'pointer',
  },
  invoiceLinkBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.65rem',
    backgroundColor: '#EFF6FF',
    border: '1px solid #BFDBFE',
    borderRadius: '6px',
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#1D4ED8',
    cursor: 'pointer',
    textDecoration: 'none',
  },
  ledgerCountBadge: {
    fontSize: '0.75rem',
    fontWeight: '700',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    padding: '3px 8px',
    borderRadius: '6px',
  },

  // Modal & Drawer
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(3px)',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '680px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
    overflow: 'hidden',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 1.25rem',
    borderBottom: '1px solid #E2E8F0',
  },
  modalHeaderIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    backgroundColor: 'rgba(225, 29, 72, 0.08)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#64748B',
    padding: '4px',
    borderRadius: '6px',
    display: 'flex',
  },
  modalBody: {
    padding: '1.25rem',
    overflowY: 'auto',
    flex: 1,
  },
  modalGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '0.85rem',
  },
  modalSectionBox: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.85rem',
  },
  boxTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    fontSize: '0.82rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.65rem',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.25rem 0',
    fontSize: '0.8rem',
  },
  infoLabel: {
    color: '#64748B',
  },
  infoVal: {
    color: '#0F172A',
    fontWeight: '700',
  },
  statList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  statRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.82rem',
    color: '#0F172A',
  },
  statLabel: {
    color: '#64748B',
  },
  modalFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '0.65rem',
    padding: '0.85rem 1.25rem',
    borderTop: '1px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  modalDismissBtn: {
    padding: '0.5rem 1rem',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A',
    cursor: 'pointer',
  },
  modalCancelBtn: {
    padding: '0.5rem 1rem',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#475569',
    cursor: 'pointer',
  },
  modalActionConfirmBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.5rem 1rem',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  invoiceModalBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.5rem 1rem',
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    border: '1px solid #BFDBFE',
    borderRadius: '8px',
    fontSize: '0.8rem',
    fontWeight: '700',
    cursor: 'pointer',
    textDecoration: 'none',
  },
  modalTextarea: {
    width: '100%',
    padding: '0.65rem',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    fontSize: '0.82rem',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    resize: 'vertical',
  },

  // Toast
  toastNotification: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    padding: '0.75rem 1rem',
    borderRadius: '10px',
    border: '1px solid transparent',
    marginBottom: '1rem',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '10px',
    padding: '0.75rem 1rem',
    marginBottom: '1rem',
  },
  errorText: {
    fontSize: '0.85rem',
    color: '#991B1B',
    fontWeight: '600',
  },
};
