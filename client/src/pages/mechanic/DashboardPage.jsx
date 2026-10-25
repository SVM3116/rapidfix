/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/DashboardPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the MECHANIC PARTNER SHIFT DASHBOARD & DUTY CONSOLE (Stitch Screen 9).
 * Built for RapidFix Day 23.
 *
 * ARCHITECTURAL SPECIFICATIONS (DAY 23):
 * ┌────────────────────────────────────────────────────────────────────────────┐
 * │ 1. Online / Offline Duty Switcher → Sliding toggle calling PATCH /status   │
 * │ 2. 4-Card Shift Statistics        → Today's Earnings, Jobs, Hours, Trust   │
 * │ 3. Real-Time Radar Scanner        → Live pulsating discovery radar         │
 * │ 4. Geographic Demand Hotspot      → Live demand density or truthful notice │
 * │ 5. Verification / KYC Alert Gate  → Direct link to /mechanic/kyc           │
 * │ 6. Recent Job History Summary     → Real database jobs with empty states   │
 * │ 7. Master Design System           → Midnight Slate, Mint Green, Canvas     │
 * └────────────────────────────────────────────────────────────────────────────┘
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Power, 
  TrendingUp, 
  Clock, 
  Star, 
  Radio, 
  ArrowRight, 
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Car,
  Wrench,
  MapPin,
  RefreshCw,
  IndianRupee,
  Calendar,
  AlertTriangle,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mechanicAPI } from '../../services/api';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, login } = useAuth();

  // Primary State
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Duty Toggle Interactive State
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState(null);
  const [localOnline, setLocalOnline] = useState(user?.isOnline ?? false);

  /**
   * Fetch authenticated mechanic dashboard metrics from backend
   */
  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await mechanicAPI.getDashboard();
      if (res && res.success && res.data) {
        setDashboardData(res.data);
        setLocalOnline(Boolean(res.data.mechanic?.isOnline));
      } else {
        setFetchError(res?.message || 'Unable to retrieve live shift dashboard metrics.');
      }
    } catch (err) {
      console.warn('Dashboard fetch fallback:', err);
      setFetchError(err.response?.data?.message || err.message || 'Unable to connect to shift telemetry.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  /**
   * Interactive Duty Switcher (Calls PATCH /api/mechanics/status)
   * Uses optimistic UI update with reliable rollback on error.
   */
  const handleToggleDuty = async () => {
    if (isToggling) return;

    const previousOnline = localOnline;
    const targetOnline = !previousOnline;
    const currentVerification = dashboardData?.mechanic?.verificationStatus || user?.verificationStatus || 'pending';

    // Client-side verification gate before sending network request
    if (targetOnline && currentVerification !== 'approved') {
      setToggleError(`Cannot go online. Profile verification status is '${currentVerification}'. Documents must be approved by an administrator before accepting jobs.`);
      return;
    }

    // Optimistic Update
    setLocalOnline(targetOnline);
    setIsToggling(true);
    setToggleError(null);

    try {
      const res = await mechanicAPI.toggleStatus(targetOnline);
      if (res && res.success) {
        const confirmedOnline = Boolean(res.isOnline !== undefined ? res.isOnline : targetOnline);
        setLocalOnline(confirmedOnline);
        
        // Update local dashboard data
        setDashboardData(prev => prev ? {
          ...prev,
          mechanic: {
            ...prev.mechanic,
            isOnline: confirmedOnline
          }
        } : null);

        // Synchronize auth context if available
        if (user) {
          login({ ...user, isOnline: confirmedOnline }, localStorage.getItem('rapidfix_token'));
        }
      } else {
        // Rollback
        setLocalOnline(previousOnline);
        setToggleError(res?.message || 'Server rejected duty toggle. Please retry.');
      }
    } catch (err) {
      console.error('Duty toggle error:', err);
      // Rollback
      setLocalOnline(previousOnline);
      setToggleError(err.response?.data?.message || err.message || 'Network error while switching duty.');
    } finally {
      setIsToggling(false);
    }
  };

  const mechanic = dashboardData?.mechanic || user || {};
  const stats = dashboardData?.stats || {};
  const hotspot = dashboardData?.hotspot || {};
  const recentJobs = dashboardData?.recentJobs || [];

  const verificationStatus = mechanic.verificationStatus || 'pending';
  const isApproved = verificationStatus === 'approved';

  return (
    <div style={styles.pageContainer}>
      {/* Component Specific Keyframe Animations */}
      <style>{`
        @keyframes rfRadarPulse {
          0% { transform: scale(0.85); opacity: 0.9; }
          50% { transform: scale(1.4); opacity: 0.35; }
          100% { transform: scale(1.9); opacity: 0; }
        }
        @keyframes rfRadarSweep {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes rfPulseBeacon {
          0% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.92); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      <div style={styles.screenWrapper}>

        {/* ─── 1. TOP APP BAR & SHIFT STATUS TOGGLE ───────────────────────────── */}
        <div style={styles.topControlCard}>
          <div style={styles.mechanicProfileRow}>
            <div style={styles.avatarWrap}>
              <span style={styles.avatarInitial}>
                {(mechanic.name || 'Mechanic').charAt(0).toUpperCase()}
              </span>
              <span style={{
                ...styles.statusBadgeDot,
                backgroundColor: localOnline ? '#16A34A' : '#94A3B8'
              }} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={styles.nameRow}>
                <h1 style={styles.mechanicName}>{mechanic.name || 'Mechanic Partner'}</h1>
                {isApproved ? (
                  <span style={styles.verifiedTag}>
                    <CheckCircle2 size={12} color="#16A34A" /> VERIFIED
                  </span>
                ) : (
                  <span style={styles.pendingTag}>
                    <ShieldAlert size={12} color="#D97706" /> {verificationStatus.toUpperCase()}
                  </span>
                )}
              </div>
              <p style={styles.workshopSub}>
                {mechanic.shopName || mechanic.workshopName || 'RapidFix Partner Workshop'} • {mechanic.phone || '+91 Contact'}
              </p>
            </div>

            {/* Refresh Metrics Action */}
            <button 
              onClick={loadDashboard} 
              disabled={isLoading}
              style={styles.refreshBtn}
              title="Refresh Shift Telemetry"
            >
              <RefreshCw size={16} color="#64748B" style={isLoading ? { animation: 'rfRadarSweep 1s linear infinite' } : {}} />
            </button>
          </div>

          {/* Toggle Banner Row */}
          <div style={{
            ...styles.toggleBar,
            backgroundColor: localOnline ? '#F0FDF4' : '#F8FAFC',
            borderColor: localOnline ? '#BBF7D0' : '#E2E8F0'
          }}>
            <div style={styles.toggleStatusInfo}>
              <span style={{
                ...styles.statusPulseDot,
                backgroundColor: localOnline ? '#16A34A' : '#94A3B8',
                animation: localOnline ? 'rfPulseBeacon 2s infinite ease-in-out' : 'none'
              }} />
              <div>
                <p style={{
                  ...styles.dutyStatusTitle,
                  color: localOnline ? '#15803D' : '#475569'
                }}>
                  {localOnline ? 'YOU ARE ONLINE • READY FOR DISPATCH' : 'YOU ARE OFFLINE • DUTY PAUSED'}
                </p>
                <p style={styles.dutyStatusHint}>
                  {localOnline 
                    ? 'Broadcasting live GPS to stranded motorists within 10km' 
                    : 'Switch online to start receiving nearby emergency alerts'}
                </p>
              </div>
            </div>

            {/* Sliding Toggle Control */}
            <button
              onClick={handleToggleDuty}
              disabled={isToggling}
              style={{
                ...styles.dutySwitchButton,
                backgroundColor: localOnline ? '#16A34A' : '#0F172A',
                opacity: isToggling ? 0.7 : 1,
                cursor: isToggling ? 'not-allowed' : 'pointer'
              }}
            >
              <Power size={15} color="#FFFFFF" />
              <span>
                {isToggling ? 'Updating...' : localOnline ? 'Go Offline' : 'Go Online'}
              </span>
            </button>
          </div>

          {/* Error Notice */}
          {toggleError && (
            <div style={styles.toggleErrorCard}>
              <AlertTriangle size={15} color="#DC2626" style={{ flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={styles.errorText}>{toggleError}</p>
                {!isApproved && (
                  <Link to="/mechanic/kyc" style={styles.errorKycLink}>
                    Go to KYC Document Verification <ChevronRight size={12} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ─── 2. KYC / VERIFICATION NOTICE CARD ─────────────────────────────── */}
        {!isApproved && (
          <div style={styles.kycWarningCard}>
            <div style={styles.kycWarningHeader}>
              <ShieldAlert size={20} color="#D97706" style={{ flexShrink: 0 }} />
              <div>
                <h4 style={styles.kycWarningTitle}>Identity Verification Pending</h4>
                <p style={styles.kycWarningText}>
                  Your trade certificate and identity documents are under review by RapidFix Administration. 
                  Document verification is required before going online.
                </p>
              </div>
            </div>
            <Link to="/mechanic/kyc" style={styles.kycReviewBtn}>
              Complete / Review Documents <ArrowRight size={14} />
            </Link>
          </div>
        )}

        {/* ─── 3. FOUR SHIFT-STATISTIC CARDS ─────────────────────────────────── */}
        <div style={styles.statsSection}>
          <h2 style={styles.sectionHeaderTitle}>Shift Performance Telemetry</h2>
          <div style={styles.statsGrid}>

            {/* Card 1: Today's Payout */}
            <div style={styles.statCard}>
              <div style={styles.statIconBadge}>
                <IndianRupee size={16} color="#16A34A" />
              </div>
              <p style={styles.statLabel}>Today's Earnings</p>
              <p style={styles.statValue}>
                {isLoading ? '...' : `₹${(stats.todayEarnings || 0).toLocaleString('en-IN')}`}
              </p>
              <p style={styles.statFootnote}>
                {isLoading ? 'Loading ledger...' : `₹${(stats.lifetimeEarnings || 0).toLocaleString('en-IN')} lifetime`}
              </p>
            </div>

            {/* Card 2: Completed Jobs */}
            <div style={styles.statCard}>
              <div style={styles.statIconBadge}>
                <Wrench size={16} color="#0284C7" />
              </div>
              <p style={styles.statLabel}>Completed Jobs</p>
              <p style={styles.statValue}>
                {isLoading ? '...' : (stats.todayJobsCompleted || 0)}
              </p>
              <p style={styles.statFootnote}>
                {isLoading ? 'Loading...' : `${stats.totalJobsCompleted || 0} total serviced`}
              </p>
            </div>

            {/* Card 3: Active Shift Hours */}
            <div style={styles.statCard}>
              <div style={styles.statIconBadge}>
                <Clock size={16} color="#D97706" />
              </div>
              <p style={styles.statLabel}>Active Shift</p>
              <p style={styles.statValue}>
                {localOnline ? 'On Duty' : 'Standby'}
              </p>
              <p style={styles.statFootnote}>
                {localOnline ? 'Continuous shift active' : 'Duty paused'}
              </p>
            </div>

            {/* Card 4: Trust Rating */}
            <div style={styles.statCard}>
              <div style={styles.statIconBadge}>
                <Star size={16} color="#EAB308" />
              </div>
              <p style={styles.statLabel}>Trust Score</p>
              <p style={{ ...styles.statValue, color: '#16A34A' }}>
                {isLoading ? '...' : `${Number(stats.trustRating || 5.0).toFixed(1)} ★`}
              </p>
              <p style={styles.statFootnote}>
                {stats.trustLevel || 'Gold'} • {stats.totalRatings || 0} reviews
              </p>
            </div>

          </div>
        </div>

        {/* ─── 4. RADAR & ROADSIDE DISCOVERY SCANNER ─────────────────────────── */}
        <div style={styles.radarCard}>
          <div style={styles.radarGraphicSection}>
            <div style={styles.radarCircleContainer}>
              {localOnline && (
                <>
                  <div style={{ ...styles.radarWave, animation: 'rfRadarPulse 2.4s infinite ease-out' }} />
                  <div style={{ ...styles.radarWave, animation: 'rfRadarPulse 2.4s infinite ease-out 0.8s' }} />
                  <div style={{ ...styles.radarWave, animation: 'rfRadarPulse 2.4s infinite ease-out 1.6s' }} />
                </>
              )}
              
              <div style={{
                ...styles.radarCenterPin,
                backgroundColor: localOnline ? '#16A34A' : '#64748B'
              }}>
                <Radio size={22} color="#FFFFFF" />
              </div>
            </div>

            <div style={styles.radarTextContent}>
              <div style={styles.radarBadgeRow}>
                <span style={{
                  ...styles.radarStatusPill,
                  backgroundColor: localOnline ? '#DCFCE7' : '#F1F5F9',
                  color: localOnline ? '#15803D' : '#64748B'
                }}>
                  {localOnline ? 'RADAR DISCOVERY ACTIVE' : 'RADAR STANDBY'}
                </span>
                <span style={styles.radiusPill}>10 KM RADIUS</span>
              </div>

              <h3 style={styles.radarHeading}>
                {localOnline ? 'Scanning Roadside Breakdown Sector' : 'Radar Discovery Inactive'}
              </h3>
              <p style={styles.radarDescription}>
                {localOnline
                  ? 'Your high-accuracy GPS telemetry is actively monitored by the RapidFix dispatch server. Stranded motorists within 10km will trigger instant alert modals.'
                  : 'Turn your duty status Online to enable roadside radio discovery and receive emergency dispatch requests.'}
              </p>
            </div>
          </div>

          {/* Quick Simulation Link for Testing Screen 10 */}
          <div style={styles.radarActionsRow}>
            <Link to="/mechanic/alert" style={styles.simAlertLink}>
              Simulate Incoming Emergency Alert (Screen 10) <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* ─── 5. GEOGRAPHIC DEMAND HOTSPOT ───────────────────────────────────── */}
        <div style={styles.hotspotCard}>
          <div style={styles.hotspotHeaderRow}>
            <div style={styles.hotspotIconBox}>
              <TrendingUp size={18} color="#D97706" />
            </div>
            <div>
              <h4 style={styles.hotspotTitle}>Roadside Breakdown Demand Sector</h4>
              <p style={styles.hotspotSubtitle}>Aggregated highway incident monitoring</p>
            </div>
          </div>
          <div style={styles.hotspotBody}>
            <p style={styles.hotspotText}>
              {hotspot.description || 'Demand insights will appear when sufficient breakdown request volume is active in your coverage zone.'}
            </p>
          </div>
        </div>

        {/* ─── 6. RECENT JOB-HISTORY SUMMARY ─────────────────────────────────── */}
        <div style={styles.historySection}>
          <div style={styles.sectionHeaderRow}>
            <div>
              <h2 style={styles.sectionHeaderTitle}>Recent Breakdown Dispatches</h2>
              <p style={styles.sectionHeaderSub}>Recent roadside assistance requests serviced</p>
            </div>
            <Link to="/mechanic/earnings" style={styles.viewLedgerLink}>
              View Ledger <ChevronRight size={14} />
            </Link>
          </div>

          {isLoading ? (
            <div style={styles.loadingSkeletonCard}>
              <RefreshCw size={20} color="#94A3B8" style={{ animation: 'rfRadarSweep 1s linear infinite' }} />
              <p style={styles.loadingText}>Fetching recent job telemetry from database...</p>
            </div>
          ) : recentJobs.length === 0 ? (
            <div style={styles.emptyJobsCard}>
              <div style={styles.emptyIconCircle}>
                <Wrench size={24} color="#94A3B8" />
              </div>
              <h4 style={styles.emptyJobsTitle}>No Breakdown Jobs Serviced Today</h4>
              <p style={styles.emptyJobsSub}>
                Stay online with active GPS lock to receive immediate dispatch broadcasts from stranded motorists nearby.
              </p>
            </div>
          ) : (
            <div style={styles.jobsList}>
              {recentJobs.map((job) => (
                <div key={job._id} style={styles.jobItemCard}>
                  <div style={styles.jobItemLeft}>
                    <div style={styles.jobVehicleIcon}>
                      <Car size={18} color="#0F172A" />
                    </div>
                    <div>
                      <div style={styles.jobTitleRow}>
                        <h4 style={styles.jobServiceTitle}>{job.serviceTitle || job.issueType}</h4>
                        <span style={{
                          ...styles.jobStatusTag,
                          backgroundColor: job.status === 'completed' ? '#DCFCE7' : job.status === 'in_progress' ? '#E0F2FE' : '#FEF3C7',
                          color: job.status === 'completed' ? '#15803D' : job.status === 'in_progress' ? '#0369A1' : '#B45309'
                        }}>
                          {job.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <p style={styles.jobLocationText}>
                        <MapPin size={12} color="#64748B" style={{ display: 'inline', marginRight: '4px' }} />
                        {job.address}
                      </p>
                      <p style={styles.jobVehicleDetail}>
                        {job.vehicle?.make || 'Vehicle'} • {job.vehicle?.registrationNo || 'Plate Spotting'}
                      </p>
                    </div>
                  </div>

                  <div style={styles.jobItemRight}>
                    <p style={styles.jobFareText}>₹{Number(job.totalFare || 0).toLocaleString('en-IN')}</p>
                    <p style={styles.jobDateText}>
                      {new Date(job.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ─── 7. FOOTER ACTIONS ─────────────────────────────────────────────── */}
        <div style={styles.footerActionRow}>
          <Link to="/mechanic/kyc" style={styles.footerLinkBtn}>
            <ShieldCheck size={16} /> Manage KYC & Trade Documents
          </Link>
          <Link to="/mechanic/earnings" style={styles.footerLinkBtn}>
            <IndianRupee size={16} /> 7-Day Performance & Payouts
          </Link>
        </div>

      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MASTER DESIGN TOKENS (Midnight Slate, Canvas, Pure White, Mint Green)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  pageContainer: {
    backgroundColor: '#F8FAFC',
    minHeight: '100vh',
    padding: '1.25rem 1rem 3rem',
    boxSizing: 'border-box',
    display: 'flex',
    justifyContent: 'center',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  },
  screenWrapper: {
    width: '100%',
    maxWidth: '960px',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem'
  },
  topControlCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '1.25rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  mechanicProfileRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.85rem'
  },
  avatarWrap: {
    position: 'relative',
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    backgroundColor: '#0F172A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: '1.15rem'
  },
  statusBadgeDot: {
    position: 'absolute',
    bottom: '-1px',
    right: '-1px',
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    border: '2px solid #FFFFFF'
  },
  nameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap'
  },
  mechanicName: {
    margin: 0,
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.02em'
  },
  verifiedTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    backgroundColor: '#DCFCE7',
    color: '#15803D',
    fontSize: '0.68rem',
    fontWeight: '700',
    padding: '0.2rem 0.5rem',
    borderRadius: '9999px',
    letterSpacing: '0.04em'
  },
  pendingTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    backgroundColor: '#FEF3C7',
    color: '#B45309',
    fontSize: '0.68rem',
    fontWeight: '700',
    padding: '0.2rem 0.5rem',
    borderRadius: '9999px'
  },
  workshopSub: {
    margin: '0.15rem 0 0',
    fontSize: '0.8rem',
    color: '#64748B',
    fontWeight: '500'
  },
  refreshBtn: {
    background: 'none',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    padding: '0.5rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  toggleBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.85rem 1rem',
    borderRadius: '12px',
    border: '1px solid',
    gap: '0.75rem',
    flexWrap: 'wrap'
  },
  toggleStatusInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  statusPulseDot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    flexShrink: 0
  },
  dutyStatusTitle: {
    margin: 0,
    fontSize: '0.85rem',
    fontWeight: '800',
    letterSpacing: '0.02em'
  },
  dutyStatusHint: {
    margin: '0.15rem 0 0',
    fontSize: '0.75rem',
    color: '#64748B',
    fontWeight: '500'
  },
  dutySwitchButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.55rem 1.15rem',
    borderRadius: '10px',
    border: 'none',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.82rem',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.1)'
  },
  toggleErrorCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.5rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '10px',
    padding: '0.65rem 0.85rem'
  },
  errorText: {
    margin: 0,
    fontSize: '0.78rem',
    color: '#991B1B',
    fontWeight: '600'
  },
  errorKycLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    marginTop: '0.35rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#DC2626',
    textDecoration: 'none'
  },
  kycWarningCard: {
    backgroundColor: '#FFFBEB',
    border: '1px solid #FDE68A',
    borderRadius: '14px',
    padding: '1rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    flexWrap: 'wrap'
  },
  kycWarningHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
    flex: 1,
    minWidth: '240px'
  },
  kycWarningTitle: {
    margin: 0,
    fontSize: '0.9rem',
    fontWeight: '800',
    color: '#92400E'
  },
  kycWarningText: {
    margin: '0.2rem 0 0',
    fontSize: '0.78rem',
    color: '#B45309',
    lineHeight: '1.4'
  },
  kycReviewBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#D97706',
    color: '#FFFFFF',
    padding: '0.5rem 0.9rem',
    borderRadius: '8px',
    fontSize: '0.78rem',
    fontWeight: '700',
    textDecoration: 'none',
    flexShrink: 0
  },
  statsSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem'
  },
  sectionHeaderTitle: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.01em'
  },
  sectionHeaderSub: {
    margin: '0.15rem 0 0',
    fontSize: '0.78rem',
    color: '#64748B'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '0.85rem'
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '14px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
  },
  statIconBadge: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '0.25rem'
  },
  statLabel: {
    margin: 0,
    fontSize: '0.72rem',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
  },
  statValue: {
    margin: 0,
    fontSize: '1.45rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.02em'
  },
  statFootnote: {
    margin: 0,
    fontSize: '0.72rem',
    color: '#64748B',
    fontWeight: '500'
  },
  radarCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '1.25rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  radarGraphicSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
    flexWrap: 'wrap'
  },
  radarCircleContainer: {
    position: 'relative',
    width: '80px',
    height: '80px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  radarWave: {
    position: 'absolute',
    width: '70px',
    height: '70px',
    borderRadius: '50%',
    border: '2px solid #16A34A',
    pointerEvents: 'none'
  },
  radarCenterPin: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
    zIndex: 2
  },
  radarTextContent: {
    flex: 1,
    minWidth: '240px',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem'
  },
  radarBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  radarStatusPill: {
    fontSize: '0.68rem',
    fontWeight: '800',
    padding: '0.2rem 0.55rem',
    borderRadius: '9999px',
    letterSpacing: '0.04em'
  },
  radiusPill: {
    fontSize: '0.68rem',
    fontWeight: '700',
    color: '#475569',
    backgroundColor: '#F1F5F9',
    padding: '0.2rem 0.5rem',
    borderRadius: '9999px'
  },
  radarHeading: {
    margin: 0,
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  radarDescription: {
    margin: 0,
    fontSize: '0.8rem',
    color: '#64748B',
    lineHeight: '1.45'
  },
  radarActionsRow: {
    borderTop: '1px solid #F1F5F9',
    paddingTop: '0.75rem',
    display: 'flex',
    justifyContent: 'flex-end'
  },
  simAlertLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A',
    textDecoration: 'none',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    padding: '0.45rem 0.85rem',
    borderRadius: '8px'
  },
  hotspotCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '14px',
    padding: '1rem',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem'
  },
  hotspotHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem'
  },
  hotspotIconBox: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#FEF3C7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  hotspotTitle: {
    margin: 0,
    fontSize: '0.88rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  hotspotSubtitle: {
    margin: '0.1rem 0 0',
    fontSize: '0.72rem',
    color: '#64748B'
  },
  hotspotBody: {
    backgroundColor: '#F8FAFC',
    borderRadius: '8px',
    padding: '0.65rem 0.85rem'
  },
  hotspotText: {
    margin: 0,
    fontSize: '0.8rem',
    color: '#334155',
    fontWeight: '500',
    lineHeight: '1.4'
  },
  historySection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  sectionHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem'
  },
  viewLedgerLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.2rem',
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#0F172A',
    textDecoration: 'none'
  },
  loadingSkeletonCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '14px',
    padding: '2.5rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem'
  },
  loadingText: {
    margin: 0,
    fontSize: '0.8rem',
    color: '#64748B'
  },
  emptyJobsCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '14px',
    padding: '2rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: '0.5rem'
  },
  emptyIconCircle: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '0.25rem'
  },
  emptyJobsTitle: {
    margin: 0,
    fontSize: '0.95rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  emptyJobsSub: {
    margin: 0,
    fontSize: '0.8rem',
    color: '#64748B',
    maxWidth: '420px',
    lineHeight: '1.4'
  },
  jobsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem'
  },
  jobItemCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.85rem 1rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)'
  },
  jobItemLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flex: 1,
    minWidth: 0
  },
  jobVehicleIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  jobTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    flexWrap: 'wrap'
  },
  jobServiceTitle: {
    margin: 0,
    fontSize: '0.88rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  jobStatusTag: {
    fontSize: '0.65rem',
    fontWeight: '700',
    padding: '0.15rem 0.45rem',
    borderRadius: '6px'
  },
  jobLocationText: {
    margin: '0.15rem 0 0',
    fontSize: '0.75rem',
    color: '#64748B',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '340px'
  },
  jobVehicleDetail: {
    margin: '0.1rem 0 0',
    fontSize: '0.7rem',
    color: '#94A3B8',
    fontWeight: '500'
  },
  jobItemRight: {
    textAlign: 'right',
    flexShrink: 0
  },
  jobFareText: {
    margin: 0,
    fontSize: '0.95rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  jobDateText: {
    margin: '0.15rem 0 0',
    fontSize: '0.7rem',
    color: '#64748B'
  },
  footerActionRow: {
    display: 'flex',
    gap: '0.85rem',
    flexWrap: 'wrap',
    marginTop: '0.5rem'
  },
  footerLinkBtn: {
    flex: 1,
    minWidth: '220px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    fontSize: '0.82rem',
    fontWeight: '700',
    color: '#0F172A',
    textDecoration: 'none',
    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)'
  }
};
