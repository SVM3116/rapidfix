import React from 'react';
import { Link } from 'react-router-dom';
import { Wallet, BarChart3, TrendingUp, Download, ArrowLeft } from 'lucide-react';

export default function EarningsPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Wallet size={32} color="#059669" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 13 • Day 26</span>
        <h1 style={styles.title}>Earnings & Performance Ledger</h1>
        <p style={styles.subtitle}>
          7-day daily earnings bar chart, performance breakdown, and weekly bank settlements.
        </p>

        {/* Earnings KPI Banner */}
        <div style={styles.earningsSummary}>
          <div style={styles.summaryItem}>
            <p style={styles.summaryLabel}>WEEKLY EARNINGS</p>
            <p style={styles.summaryVal}>₹8,450</p>
          </div>
          <div style={styles.summaryDivider} />
          <div style={styles.summaryItem}>
            <p style={styles.summaryLabel}>NEXT PAYOUT</p>
            <p style={styles.summaryValDate}>Monday (Auto)</p>
          </div>
        </div>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Ledger Breakdown & Charts:</p>
          <ul style={styles.specList}>
            <li>7-day daily earnings interactive bar chart</li>
            <li>Base labor revenue vs Consumable parts markup</li>
            <li>Customer tip allocations (100% passed to mechanic)</li>
            <li>Platform commission deduction transparent ledger (15%)</li>
            <li>Download weekly PDF settlement statement</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to="/mechanic/dashboard" style={styles.primaryButton}>
            Back to Shift Dashboard
          </Link>
          <Link to="/" style={styles.secondaryButton}>
            <ArrowLeft size={16} /> Home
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
    maxWidth: '520px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)'
  },
  iconCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#ECFDF5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#059669',
    backgroundColor: '#ECFDF5',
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
  earningsSummary: {
    display: 'flex',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: '14px',
    padding: '1.25rem',
    marginBottom: '1.25rem'
  },
  summaryItem: {
    display: 'flex',
    flexDirection: 'column'
  },
  summaryLabel: {
    fontSize: '0.65rem',
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: '0.05em',
    margin: '0 0 0.25rem'
  },
  summaryVal: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#22C55E',
    margin: 0
  },
  summaryValDate: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#F8FAFC',
    margin: 0
  },
  summaryDivider: {
    width: '1px',
    height: '36px',
    backgroundColor: '#334155'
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
    width: '100%',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#059669',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)'
  },
  secondaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    width: '100%',
    padding: '0.65rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontWeight: '500',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};
