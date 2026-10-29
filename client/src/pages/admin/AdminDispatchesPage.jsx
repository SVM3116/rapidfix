/**
 * ============================================================================
 * FILE: client/src/pages/admin/AdminDispatchesPage.jsx
 * ============================================================================
 * 
 * RAPIDFIX STITCH SCREEN 16 — LIVE CITYWIDE DISPATCHES MAP & TABULAR MATRIX
 * 
 * MILESTONE: Day 36 (Sprint 4)
 * 
 * ARCHITECTURAL REQUIREMENTS:
 * 1. 50/50 Desktop Split Interface:
 *    • Left 50%: Real-time city map with all active mechanics & customer incidents
 *    • Right 50%: Interactive live triage dispatch matrix with search & filters
 * 2. Status Filters:
 *    • All Incidents, assigned, en_route, in_progress, critical_sos, completed
 * 3. Operational Actions:
 *    • Contextual slide-over Incident Dossier
 *    • Privileged Emergency Reassign & Manual Override Dialog
 * 4. PWA Mobile-First Responsiveness:
 *    • Segmented 1-tap view switcher on small viewports [ 🗺️ Map ] | [ 📋 Queue ]
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { adminAPI } from '../../services/api';
import AdminLayout from '../../components/admin/AdminLayout';
import CitywideDispatchesMap from '../../components/admin/CitywideDispatchesMap';
import IncidentDossierDrawer from '../../components/admin/IncidentDossierDrawer';
import ReassignDispatchModal from '../../components/admin/ReassignDispatchModal';
import { formatVehicleName } from '../../utils/vehicleUtils';
import {
  Radio,
  Search,
  Filter,
  Eye,
  RotateCcw,
  AlertTriangle,
  Clock,
  Car,
  Wrench,
  User,
  MapPin,
  RefreshCw,
  Phone,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';

export default function AdminDispatchesPage() {
  // ── State Management ────────────────────────────────────────────────────────
  const [dispatches, setDispatches] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'assigned' | 'en_route' | 'in_progress' | 'critical_sos' | 'completed'
  const [searchQuery, setSearchQuery] = useState('');

  // Mobile View Toggle: 'map' | 'queue'
  const [mobileView, setMobileView] = useState('queue');

  // Modals & Drawers
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [reassignModalIncident, setReassignModalIncident] = useState(null);

  // ── 1. Data Fetching ────────────────────────────────────────────────────────
  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setIsLoading(true);
    setIsRefreshing(true);
    setErrorMsg(null);

    try {
      const [dispatchesRes, mechanicsRes, analyticsRes] = await Promise.all([
        adminAPI.getDispatches({ limit: 100 }),
        adminAPI.getAllMechanics({ limit: 100 }),
        adminAPI.getAnalytics(),
      ]);

      if (dispatchesRes && dispatchesRes.success) {
        setDispatches(dispatchesRes.dispatches || []);
      }
      if (mechanicsRes && mechanicsRes.success) {
        setMechanics(mechanicsRes.mechanics || []);
      }
      if (analyticsRes && analyticsRes.success) {
        setAnalytics(analyticsRes.analytics || null);
      }
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error('[AdminDispatches] Fetch error:', err);
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to retrieve dispatches telemetry.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Auto-refresh polling every 30 seconds
    const interval = setInterval(() => {
      loadData(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  // ── 2. Filter & Search Logic ────────────────────────────────────────────────
  const filteredDispatches = dispatches.filter((d) => {
    // Status filter
    if (statusFilter === 'critical_sos') {
      if (!d.isCriticalSos && d.status !== 'pending') return false;
    } else if (statusFilter === 'assigned') {
      if (d.status !== 'accepted' && d.status !== 'assigned') return false;
    } else if (statusFilter !== 'all') {
      if (d.status !== statusFilter) return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const ticketId = (d.serviceNumber || d._id?.slice(-6) || '').toLowerCase();
      const customerName = (d.userId?.name || d.user?.name || '').toLowerCase();
      const mechanicName = (d.mechanicId?.name || d.mechanic?.name || '').toLowerCase();
      const vehicleModel = (d.vehicle?.model || '').toLowerCase();
      const regNo = (d.vehicle?.registrationNo || '').toLowerCase();
      const address = (d.location?.address || '').toLowerCase();
      const issue = (d.issueType || '').toLowerCase();

      return (
        ticketId.includes(q) ||
        customerName.includes(q) ||
        mechanicName.includes(q) ||
        vehicleModel.includes(q) ||
        regNo.includes(q) ||
        address.includes(q) ||
        issue.includes(q)
      );
    }

    return true;
  });

  // Calculate live filter counts
  const countAssigned = dispatches.filter((d) => d.status === 'accepted' || d.status === 'assigned').length;
  const countEnRoute = dispatches.filter((d) => d.status === 'en_route').length;
  const countInProgress = dispatches.filter((d) => d.status === 'in_progress').length;
  const countCritical = dispatches.filter((d) => d.isCriticalSos || d.status === 'pending').length;

  const handleReassignSuccess = (updatedRequest) => {
    setDispatches((prev) =>
      prev.map((d) => (d._id === updatedRequest._id ? updatedRequest : d))
    );
    if (selectedIncident?._id === updatedRequest._id) {
      setSelectedIncident(updatedRequest);
    }
  };

  const getStatusBadgeStyle = (st) => {
    switch (st) {
      case 'completed':
        return { bg: '#F0FDF4', color: '#16A34A', border: '#DCFCE7' };
      case 'in_progress':
        return { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' };
      case 'en_route':
      case 'accepted':
        return { bg: '#EFF6FF', color: '#2563EB', border: '#DBEAFE' };
      case 'pending':
        return { bg: '#FEF2F2', color: '#DC2626', border: '#FEE2E2' };
      default:
        return { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
    }
  };

  return (
    <AdminLayout
      activeTab="command"
      telemetry={analytics || {}}
      isSyncing={isRefreshing}
      onSync={() => loadData(false)}
      lastSyncedAt={lastSyncedAt}
    >
      <div style={styles.pageContainer}>
        {/* ── TOP KPI TELEMETRY RIBBON ───────────────────────────────────────── */}
        <div style={styles.telemetryRibbon}>
          <div style={styles.kpiCard}>
            <div style={styles.kpiHeader}>
              <span style={styles.kpiLabel}>Active In-Flight</span>
              <Radio size={14} color="#2563EB" />
            </div>
            <div style={styles.kpiNumber}>{countEnRoute + countInProgress}</div>
            <div style={styles.kpiSub}>Roadside operations live</div>
          </div>

          <div style={styles.kpiCard}>
            <div style={styles.kpiHeader}>
              <span style={styles.kpiLabel}>En Route to Spot</span>
              <span style={styles.dotBlue} />
            </div>
            <div style={{ ...styles.kpiNumber, color: '#2563EB' }}>{countEnRoute}</div>
            <div style={styles.kpiSub}>Technicians travelling</div>
          </div>

          <div style={styles.kpiCard}>
            <div style={styles.kpiHeader}>
              <span style={styles.kpiLabel}>Under Active Repair</span>
              <span style={styles.dotAmber} />
            </div>
            <div style={{ ...styles.kpiNumber, color: '#D97706' }}>{countInProgress}</div>
            <div style={styles.kpiSub}>Diagnostic in progress</div>
          </div>

          <div style={styles.kpiCard}>
            <div style={styles.kpiHeader}>
              <span style={styles.kpiLabel}>Critical / Unassigned</span>
              <span style={styles.dotRed} />
            </div>
            <div style={{ ...styles.kpiNumber, color: '#DC2626' }}>{countCritical}</div>
            <div style={styles.kpiSub}>Requires immediate dispatch</div>
          </div>
        </div>

        {/* ── MOBILE SEGMENTED VIEW SWITCHER (< 992px) ───────────────────────── */}
        <div style={styles.mobileSegmentedBar} className="admin-mobile-segmented">
          <button
            type="button"
            onClick={() => setMobileView('queue')}
            style={{
              ...styles.segmentedBtn,
              ...(mobileView === 'queue' ? styles.segmentedBtnActive : {}),
            }}
          >
            <span>📋 Dispatches Queue ({filteredDispatches.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileView('map')}
            style={{
              ...styles.segmentedBtn,
              ...(mobileView === 'map' ? styles.segmentedBtnActive : {}),
            }}
          >
            <span>🗺️ City Map Radar</span>
          </button>
        </div>

        {/* ── 50/50 SPLIT COCKPIT WORKSPACE ──────────────────────────────────── */}
        <div style={styles.cockpitGrid}>
          {/* LEFT 50%: INTERACTIVE CITYWIDE MAP COCKPIT */}
          <div
            style={{
              ...styles.mapColumn,
              ...(mobileView === 'queue' ? styles.hideOnMobile : {}),
            }}
            className="admin-cockpit-map-col"
          >
            <CitywideDispatchesMap
              dispatches={dispatches}
              mechanics={mechanics}
              selectedIncident={selectedIncident}
              onSelectIncident={(inc) => setSelectedIncident(inc)}
              onSelectMechanic={(m) => { }}
              isRefreshing={isRefreshing}
            />
          </div>

          {/* RIGHT 50%: LIVE DISPATCH MATRIX & QUEUE */}
          <div
            style={{
              ...styles.queueColumn,
              ...(mobileView === 'map' ? styles.hideOnMobile : {}),
            }}
            className="admin-cockpit-queue-col"
          >
            <div style={styles.queueCard}>
              {/* Filter & Search Header */}
              <div style={styles.filterDeck}>
                <div style={styles.searchBox}>
                  <Search size={14} color="#64748B" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ticket #, plate no, customer, address..."
                    style={styles.searchInput}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      style={styles.clearSearchBtn}
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* Status Filter Chips */}
                <div style={styles.statusChips}>
                  {[
                    { id: 'all', label: 'All', count: dispatches.length },
                    { id: 'critical_sos', label: 'Critical SOS', count: countCritical, isRed: true },
                    { id: 'assigned', label: 'Assigned', count: countAssigned },
                    { id: 'en_route', label: 'En Route', count: countEnRoute },
                    { id: 'in_progress', label: 'In Progress', count: countInProgress },
                    { id: 'completed', label: 'Completed' },
                  ].map((chip) => {
                    const isActive = statusFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setStatusFilter(chip.id)}
                        style={{
                          ...styles.chipBtn,
                          ...(isActive ? styles.chipBtnActive : {}),
                          ...(chip.isRed && isActive ? styles.chipBtnRedActive : {}),
                        }}
                      >
                        <span>{chip.label}</span>
                        {chip.count !== undefined && (
                          <span
                            style={{
                              ...styles.chipBadge,
                              ...(isActive ? styles.chipBadgeActive : {}),
                            }}
                          >
                            {chip.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dispatches List / Table */}
              <div style={styles.listContainer}>
                {filteredDispatches.length === 0 ? (
                  <div style={styles.emptyState}>
                    <AlertTriangle size={24} color="#94A3B8" />
                    <div style={styles.emptyTitle}>No Matching Roadside Dispatches</div>
                    <div style={styles.emptySub}>
                      {searchQuery
                        ? 'Try clearing the search query or changing status filters.'
                        : 'No breakdown tickets currently in this status.'}
                    </div>
                  </div>
                ) : (
                  filteredDispatches.map((d) => {
                    const isSelected = selectedIncident?._id === d._id;
                    const ticketId = d.serviceNumber || d._id?.slice(-6).toUpperCase();
                    const customer = d.userId || d.user || {};
                    const mechanic = d.mechanicId || d.mechanic || {};
                    const vehicle = d.vehicle || {};
                    const badge = getStatusBadgeStyle(d.status);
                    const isSOS = d.isCriticalSos || d.status === 'pending';

                    return (
                      <div
                        key={d._id}
                        onClick={() => setSelectedIncident(d)}
                        style={{
                          ...styles.incidentCard,
                          ...(isSelected ? styles.incidentCardSelected : {}),
                          ...(isSOS ? styles.incidentCardSOS : {}),
                        }}
                      >
                        <div style={styles.cardHeader}>
                          <div style={styles.cardHeaderLeft}>
                            <span style={styles.ticketBadge}>#{ticketId}</span>
                            <span style={styles.issueText}>
                              {d.issueType?.replace('_', ' ')}
                            </span>
                            {isSOS && (
                              <span style={styles.sosPill}>CRITICAL</span>
                            )}
                          </div>
                          <span
                            style={{
                              ...styles.statusPill,
                              backgroundColor: badge.bg,
                              color: badge.color,
                              borderColor: badge.border,
                            }}
                          >
                            {d.status?.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>

                        <div style={styles.cardBody}>
                          <div style={styles.cardInfoCol}>
                            <span style={styles.cardLabel}>Driver / Vehicle</span>
                            <strong style={styles.cardVal}>
                              {customer.name || 'Customer'} • {formatVehicleName(vehicle, 'Vehicle')} ({vehicle.registrationNo || 'No Plate'})
                            </strong>
                          </div>

                          <div style={styles.cardInfoCol}>
                            <span style={styles.cardLabel}>Assigned Technician</span>
                            <span style={styles.cardValTechnician}>
                              {mechanic.name ? (
                                <>
                                  <Wrench size={11} />
                                  <span>{mechanic.name} ({mechanic.workshopName || 'Mobile Fleet'})</span>
                                </>
                              ) : (
                                <span style={{ color: '#DC2626', fontWeight: '700' }}>Waiting Assignment</span>
                              )}
                            </span>
                          </div>

                          {d.location?.address && (
                            <div style={styles.cardAddress}>
                              <MapPin size={11} color="#64748B" style={{ flexShrink: 0 }} />
                              <span style={styles.addressText}>{d.location.address}</span>
                            </div>
                          )}
                        </div>

                        <div style={styles.cardFooter}>
                          <span style={styles.timeAgoText}>
                            <Clock size={11} />
                            {new Date(d.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </span>

                          <div style={styles.cardActions}>
                            {['pending', 'accepted', 'en_route', 'arrived', 'in_progress'].includes(d.status) && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setReassignModalIncident(d);
                                }}
                                style={styles.reassignActionBtn}
                                title="Emergency manual reassignment"
                              >
                                <RotateCcw size={11} />
                                <span>Reassign</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedIncident(d);
                              }}
                              style={styles.inspectBtn}
                              title="Inspect full incident telemetry"
                            >
                              <Eye size={12} />
                              <span>Inspect</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── CONTEXTUAL INCIDENT DOSSIER SLIDE-OVER DRAWER ─────────────────── */}
        {selectedIncident && (
          <IncidentDossierDrawer
            incident={selectedIncident}
            onClose={() => setSelectedIncident(null)}
            onOpenReassign={(inc) => setReassignModalIncident(inc)}
          />
        )}

        {/* ── EMERGENCY REASSIGNMENT MODAL ──────────────────────────────────── */}
        {reassignModalIncident && (
          <ReassignDispatchModal
            incident={reassignModalIncident}
            mechanics={mechanics}
            onClose={() => setReassignModalIncident(null)}
            onReassignedSuccess={handleReassignSuccess}
          />
        )}
      </div>
    </AdminLayout>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  pageContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    height: '100%',
  },
  telemetryRibbon: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '0.85rem',
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    padding: '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  },
  kpiHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.25rem',
  },
  kpiLabel: {
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  kpiNumber: {
    fontSize: '1.45rem',
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 1.1,
  },
  kpiSub: {
    fontSize: '0.68rem',
    color: '#94A3B8',
    marginTop: '0.2rem',
  },
  dotBlue: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: '#2563EB',
  },
  dotAmber: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: '#D97706',
  },
  dotRed: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: '#DC2626',
  },
  mobileSegmentedBar: {
    display: 'none', // Handled via CSS media query
    gap: '0.5rem',
    backgroundColor: '#E2E8F0',
    padding: '0.25rem',
    borderRadius: '10px',
  },
  segmentedBtn: {
    flex: 1,
    padding: '0.55rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#475569',
    fontSize: '0.78rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  segmentedBtnActive: {
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  cockpitGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1rem',
    flex: 1,
    minHeight: '600px',
  },
  mapColumn: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '450px',
  },
  queueColumn: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '450px',
  },
  hideOnMobile: {
    // Overridden by responsive CSS
  },
  queueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
  },
  filterDeck: {
    padding: '0.85rem 1rem',
    borderBottom: '1px solid #E2E8F0',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.45rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  searchInput: {
    flex: 1,
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: '0.80rem',
    color: '#0F172A',
    outline: 'none',
  },
  clearSearchBtn: {
    border: 'none',
    backgroundColor: 'transparent',
    color: '#94A3B8',
    cursor: 'pointer',
    fontSize: '1rem',
    lineHeight: 1,
  },
  statusChips: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    overflowX: 'auto',
    paddingBottom: '0.2rem',
  },
  chipBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.3rem 0.6rem',
    borderRadius: '9999px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    color: '#475569',
    fontSize: '0.72rem',
    fontWeight: '600',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s ease',
  },
  chipBtnActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
    color: '#FFFFFF',
  },
  chipBtnRedActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
    color: '#FFFFFF',
  },
  chipBadge: {
    fontSize: '0.65rem',
    fontWeight: '700',
    padding: '0.05rem 0.35rem',
    borderRadius: '9999px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
  },
  chipBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    color: '#FFFFFF',
  },
  listContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '0.75rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
  },
  incidentCard: {
    padding: '0.85rem',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  incidentCardSelected: {
    borderColor: '#0F172A',
    boxShadow: '0 0 0 1.5px #0F172A',
    backgroundColor: '#F8FAFC',
  },
  incidentCardSOS: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FFFBFB',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeaderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
  },
  ticketBadge: {
    fontSize: '0.72rem',
    fontWeight: '800',
    color: '#0F172A',
    fontFamily: 'monospace',
  },
  issueText: {
    fontSize: '0.76rem',
    fontWeight: '700',
    color: '#334155',
    textTransform: 'capitalize',
  },
  sosPill: {
    fontSize: '0.62rem',
    fontWeight: '800',
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
    border: '1px solid #FEE2E2',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px',
  },
  statusPill: {
    fontSize: '0.65rem',
    fontWeight: '800',
    padding: '0.15rem 0.5rem',
    borderRadius: '9999px',
    border: '1px solid',
  },
  cardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  cardInfoCol: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '0.45rem',
  },
  cardLabel: {
    fontSize: '0.65rem',
    color: '#64748B',
    minWidth: '90px',
  },
  cardVal: {
    fontSize: '0.76rem',
    color: '#0F172A',
  },
  cardValTechnician: {
    fontSize: '0.76rem',
    color: '#2563EB',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    fontWeight: '600',
  },
  cardAddress: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.70rem',
    color: '#64748B',
  },
  addressText: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  cardFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: '0.4rem',
    borderTop: '1px solid #F1F5F9',
  },
  timeAgoText: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    fontSize: '0.68rem',
    color: '#94A3B8',
  },
  cardActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
  },
  reassignActionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.25rem 0.55rem',
    borderRadius: '6px',
    border: '1px solid #FCA5A5',
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
    fontSize: '0.70rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  inspectBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.25rem 0.6rem',
    borderRadius: '6px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    fontSize: '0.70rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  emptyState: {
    padding: '2.5rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#0F172A',
    marginTop: '0.5rem',
  },
  emptySub: {
    fontSize: '0.72rem',
    color: '#64748B',
    maxWidth: '240px',
    marginTop: '0.2rem',
  },
};
