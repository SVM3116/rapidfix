import React from 'react';
import { Link } from 'react-router-dom';
import { Map, Table, Filter, ShieldAlert, ArrowLeft, RefreshCw } from 'lucide-react';

export default function AdminDispatchesPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Map size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 16 • Day 36</span>
        <h1 style={styles.title}>Live Citywide Dispatches Matrix</h1>
        <p style={styles.subtitle}>
          50/50 split interface: Real-time map on the left, live tabular dispatch operations grid on the right.
        </p>

        {/* Live Matrix Preview Table */}
        <div style={styles.tableBox}>
          <div style={styles.tableHeader}>
            <span>ID</span>
            <span>Issue</span>
            <span>Customer</span>
            <span>Mechanic</span>
            <span>Status</span>
          </div>
          <div style={styles.tableRow}>
            <span>#RF-8429</span>
            <span>Flat Tyre</span>
            <span>Aditi R.</span>
            <span>Raju M.</span>
            <span style={styles.statusEnRoute}>En Route (6m)</span>
          </div>
          <div style={styles.tableRow}>
            <span>#RF-8430</span>
            <span>Battery Jump</span>
            <span>Vikram S.</span>
            <span>Kiran D.</span>
            <span style={styles.statusActive}>In Progress</span>
          </div>
        </div>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Operations Center Features:</p>
          <ul style={styles.specList}>
            <li>Live WebSocket synchronization with active incident feed</li>
            <li>50/50 split map & tabular matrix layout</li>
            <li>Status filters: Assigned, En Route, In Progress, Critical SOS</li>
            <li>Emergency reassign and manual override dispatch buttons</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to="/invoice/test-req-1" style={styles.primaryButton}>
            View Sample IRDAI Tax Invoice Dossier
          </Link>
          <Link to="/admin" style={styles.secondaryButton}>
            <ArrowLeft size={16} /> Back to Overview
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
    fontSize: '1.4rem',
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
  tableBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    overflow: 'hidden',
    marginBottom: '1.25rem',
    fontSize: '0.75rem'
  },
  tableHeader: {
    display: 'grid',
    gridTemplateColumns: '1.2fr 1.5fr 1.2fr 1.2fr 1.8fr',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontWeight: '700',
    padding: '0.6rem 0.75rem',
    textAlign: 'left'
  },
  tableRow: {
    display: 'grid',
    gridTemplateColumns: '1.2fr 1.5fr 1.2fr 1.2fr 1.8fr',
    padding: '0.6rem 0.75rem',
    borderBottom: '1px solid #E2E8F0',
    textAlign: 'left',
    color: '#334155'
  },
  statusEnRoute: {
    color: '#D97706',
    fontWeight: '700'
  },
  statusActive: {
    color: '#059669',
    fontWeight: '700'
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
