/**
 * ============================================================================
 * FILE: client/src/pages/admin/AdminOverviewPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is Stitch Screen 14 (Day 25) — Admin Operations Command & KPI Overview.
 * Platform administrators and city operations directors oversee real-time demand,
 * active emergency dispatches, mechanic fleet availability, average response ETAs,
 * and Gross Merchandise Value (GMV) across municipal zones.
 *
 * WHY IS MULTI-DEVICE RESPONSIVENESS CRITICAL HERE?
 * 1. Desktop / Large Display (Operations Control Room / Wall Monitor):
 *    - 4-column KPI strip with clear metric typography and real-time live pulse.
 *    - 2-column feature breakdown covering WebSocket telemetry and demand rhythm.
 * 2. Tablet / iPad (Operations Manager on the Floor):
 *    - Balanced 2-column grid for KPIs and telemetry without awkward empty gaps.
 * 3. Mobile Phone (On-Call Admin / Incident Lead):
 *    - Zero horizontal overflow, stacked or 2-column KPI tiles, and responsive
 *      touch-friendly action buttons.
 * ============================================================================
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Users, ShieldCheck, IndianRupee, ArrowRight, Clock, Radio, BarChart3, BellRing } from 'lucide-react';

export default function AdminOverviewPage() {
  const kpis = [
    { label: 'Active Dispatches', val: '18 Live', color: 'var(--primary)', icon: Radio },
    { label: 'Mechanics Online', val: '42 Active', color: 'var(--success)', icon: Users },
    { label: 'Avg Response ETA', val: '9.4 Mins', color: 'var(--safety)', icon: Clock },
    { label: 'Platform GMV', val: '₹48,900', color: 'var(--primary)', icon: IndianRupee }
  ];

  const telemetryFeatures = [
    {
      icon: Radio,
      title: 'Live WebSocket Gateway',
      desc: 'Real-time telemetry pulse synchronizing customer rooms and mechanic GPS coordinates.'
    },
    {
      icon: BarChart3,
      title: '24-Hour Demand Rhythm',
      desc: 'Hourly breakdown tracking peak breakdown spikes across highways and arterial ring roads.'
    },
    {
      icon: Activity,
      title: 'Real-Time Incident Stream',
      desc: 'Instant event log capturing dispatches, arrival timestamps, and completion handshakes.'
    },
    {
      icon: BellRing,
      title: 'Moderation Queue Alerts',
      desc: 'Urgent flags for pending mechanic KYC applicants and document verification requests.'
    }
  ];

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.mainCard}>
          {/* Header Icon & Stitch Screen Badge */}
          <div style={styles.header}>
            <div style={styles.iconCircle}>
              <Activity size={28} color="var(--primary)" />
            </div>
            <span style={styles.screenBadge}>Stitch Screen 14 • Day 25</span>
            <h1 style={styles.title}>Admin Platform Overview & KPIs</h1>
            <p style={styles.subtitle}>
              Real-time operations command dashboard displaying citywide live KPIs,
              emergency dispatch volume, and fleet telemetry.
            </p>
          </div>

          {/* 4 KPI Grid (Responsive 4-Col Desktop, 2-Col Tablet, 2-Col Mobile) */}
          <div className="responsive-grid-4" style={{ marginBottom: '1.5rem', gap: '0.75rem' }}>
            {kpis.map((kpi, idx) => {
              const IconComp = kpi.icon;
              return (
                <div key={idx} style={styles.kpiCard}>
                  <div style={styles.kpiHeader}>
                    <span style={styles.kpiLabel}>{kpi.label}</span>
                    <IconComp size={14} color={kpi.color} />
                  </div>
                  <p style={{ ...styles.kpiVal, color: kpi.color }}>{kpi.val}</p>
                </div>
              );
            })}
          </div>

          {/* Telemetry Feature Cards (Responsive 2-Col Grid) */}
          <div className="responsive-grid-2" style={{ marginBottom: '1.5rem', gap: '0.75rem' }}>
            {telemetryFeatures.map((feat, idx) => {
              const IconComp = feat.icon;
              return (
                <div key={idx} style={styles.featCard}>
                  <div style={styles.featIconBox}>
                    <IconComp size={16} color="var(--primary)" />
                  </div>
                  <div>
                    <h4 style={styles.featTitle}>{feat.title}</h4>
                    <p style={styles.featDesc}>{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Buttons (Responsive Button Group: Row on Desktop/Tablet, Full-width Stack on Mobile) */}
          <div className="responsive-button-group" style={styles.actions}>
            <Link to="/admin/kyc" style={styles.primaryButton}>
              Open KYC Moderation Inspector (Screen 15) <ArrowRight size={18} />
            </Link>
            <Link to="/admin/dispatches" style={styles.secondaryButton}>
              View Live Dispatches Matrix (Screen 16)
            </Link>
          </div>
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
    backgroundColor: 'var(--canvas)'
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '860px',
    width: '100%',
    boxShadow: 'var(--shadow-soft)'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.5rem'
  },
  iconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    padding: '0.25rem 0.75rem',
    borderRadius: '9999px',
    marginBottom: '0.75rem'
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
    color: 'var(--muted-foreground)',
    maxWidth: '560px',
    margin: '0 auto',
    lineHeight: '1.5'
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding: '0.85rem',
    textAlign: 'left',
    boxShadow: 'var(--shadow-soft)'
  },
  kpiHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.35rem'
  },
  kpiLabel: {
    fontSize: '0.68rem',
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
  },
  kpiVal: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 'clamp(1.05rem, 2vw, 1.35rem)',
    fontWeight: '800',
    margin: 0
  },
  featCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.75rem',
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    padding: '0.85rem',
    textAlign: 'left',
    boxShadow: 'var(--shadow-soft)'
  },
  featIconBox: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: '2px'
  },
  featTitle: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 0.2rem'
  },
  featDesc: {
    fontSize: '0.75rem',
    color: 'var(--muted-foreground)',
    margin: 0,
    lineHeight: '1.35'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  primaryButton: {
    flex: 1.2,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: 'var(--radius-md)',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.12)'
  },
  secondaryButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border)',
    color: '#475569',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: 'var(--radius-md)',
    textDecoration: 'none'
  }
};

