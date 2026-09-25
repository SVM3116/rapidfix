import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Users, ShieldCheck, IndianRupee, ArrowRight } from 'lucide-react';

export default function AdminOverviewPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Activity size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 14 • Day 25</span>
        <h1 style={styles.title}>Admin Platform Overview & KPIs</h1>
        <p style={styles.subtitle}>
          Real-time operations command dashboard displaying citywide live KPIs and demand volume.
        </p>

        {/* 4 KPI Preview Grid */}
        <div style={styles.kpiGrid}>
          <div style={styles.kpiCard}>
            <p style={styles.kpiLabel}>Active Dispatches</p>
            <p style={styles.kpiVal}>18 Live</p>
          </div>
          <div style={styles.kpiCard}>
            <p style={styles.kpiLabel}>Mechanics Online</p>
            <p style={styles.kpiVal}>42 Online</p>
          </div>
          <div style={styles.kpiCard}>
            <p style={styles.kpiLabel}>Avg Response ETA</p>
            <p style={{ ...styles.kpiVal, color: '#059669' }}>9.4 Mins</p>
          </div>
          <div style={styles.kpiCard}>
            <p style={styles.kpiLabel}>Platform GMV</p>
            <p style={styles.kpiVal}>₹48,900</p>
          </div>
        </div>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Admin Telemetry Controls:</p>
          <ul style={styles.specList}>
            <li>WebSocket live connection pulse & auto-sync telemetry</li>
            <li>Hourly 24h demand volume rhythm chart</li>
            <li>Real-time incident stream with instant status tags</li>
            <li>Quick-action moderation alerts for pending applicants</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to="/admin/kyc" style={styles.primaryButton}>
            Open KYC Moderation Inspector (Screen 15) <ArrowRight size={18} />
          </Link>
          <Link to="/admin/dispatches" style={styles.secondaryButton}>
            View Live Citywide Dispatches Matrix (Screen 16)
          </Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: 'calc(100vh - 70px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem 1rem',
    backgroundColor: '#FAF8FF'
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '2.5rem 2rem',
    maxWidth: '560px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)'
  },
  iconCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#EFF6FF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#1D4ED8',
    backgroundColor: '#EFF6FF',
    padding: '0.25rem 0.75rem',
    borderRadius: '9999px',
    marginBottom: '0.75rem'
  },
  title: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: '0.875rem',
    color: '#64748B',
    marginBottom: '1.25rem',
    lineHeight: '1.5'
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '0.75rem',
    marginBottom: '1.25rem'
  },
  kpiCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '0.75rem 0.5rem',
    textAlign: 'center'
  },
  kpiLabel: {
    fontSize: '0.65rem',
    fontWeight: '600',
    color: '#64748B',
    margin: '0 0 0.25rem',
    textTransform: 'uppercase'
  },
  kpiVal: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0
  },
  specBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    padding: '1rem',
    textAlign: 'left',
    marginBottom: '1.5rem',
    border: '1px solid #E2E8F0'
  },
  specTitle: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#334155',
    marginBottom: '0.5rem'
  },
  specList: {
    fontSize: '0.8rem',
    color: '#64748B',
    paddingLeft: '1.2rem',
    margin: 0,
    lineHeight: '1.6'
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#1D4ED8',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(29, 78, 216, 0.25)'
  },
  secondaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: '0.65rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontWeight: '500',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};
