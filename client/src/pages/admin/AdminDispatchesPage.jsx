/**
 * ============================================================================
 * FILE: client/src/pages/admin/AdminDispatchesPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is Stitch Screen 16 (Day 36) — Live Citywide Dispatches Matrix.
 * Operations command dispatchers monitor ongoing roadside emergency missions
 * in real-time: matching status, customer identifiers, assigned mechanics,
 * vehicle models, and live ETA countdowns across all municipal sectors.
 *
 * WHY IS MULTI-DEVICE RESPONSIVENESS CRITICAL HERE?
 * 1. Mobile Phone (Incident Field Supervisor):
 *    - Matrix tables have multiple columns (ID, Issue, Customer, Mechanic, Status).
 *    - Wrapped inside `.responsive-table-wrapper` with an inner 540px minimum width,
 *      allowing clean horizontal finger-swiping with ZERO page-level overflow.
 * 2. Tablet / iPad (Operations Desk):
 *    - Full table visibility with comfortable font hierarchy and status badges.
 * 3. Desktop / Wall Display (Central Operations Center):
 *    - Expansive 880px wide card with 2-column feature breakdown and quick-action links.
 * ============================================================================
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Map, Table, Filter, ShieldAlert, ArrowLeft, RefreshCw, Radio, Layers, AlertTriangle } from 'lucide-react';

export default function AdminDispatchesPage() {
  const operationsFeatures = [
    {
      icon: Radio,
      title: 'Live WebSocket Synchronization',
      desc: 'Instant state transition pushes as mechanics accept alerts and arrive on site.'
    },
    {
      icon: Layers,
      title: '50/50 Map & Matrix Split',
      desc: 'Dual-pane command interface with geospatial clustering on left, tabular grid on right.'
    },
    {
      icon: Filter,
      title: 'Multi-Status Filter Pipeline',
      desc: 'Instantly isolate dispatches by Assigned, En Route, In Progress, or Completed.'
    },
    {
      icon: AlertTriangle,
      title: 'Emergency Reassignment',
      desc: 'Manual dispatcher override to pass stalled requests to the next nearest mechanic.'
    }
  ];

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.mainCard}>
          {/* Header Icon & Stitch Screen Badge */}
          <div style={styles.header}>
            <div style={styles.iconCircle}>
              <Map size={28} color="#1D4ED8" />
            </div>
            <span style={styles.screenBadge}>Stitch Screen 16 • Day 36</span>
            <h1 style={styles.title}>Live Citywide Dispatches Matrix</h1>
            <p style={styles.subtitle}>
              Real-time dispatch operations console with live GPS tracking,
              incident status streams, and dispatcher manual override controls.
            </p>
          </div>

          {/* Live Matrix Preview Table with Responsive Touch-Scroll Wrapper */}
          <div className="responsive-table-wrapper" style={{ marginBottom: '1.5rem' }}>
            <div style={styles.tableInnerBox}>
              <div style={styles.tableHeader}>
                <span>Dispatch ID</span>
                <span>Issue Category</span>
                <span>Customer</span>
                <span>Mechanic</span>
                <span>Live Status</span>
              </div>
              <div style={styles.tableRow}>
                <span style={styles.monoId}>#RF-8429</span>
                <span>Flat Tyre (4W)</span>
                <span>Aditi R.</span>
                <span>Raju M.</span>
                <span style={styles.statusEnRoute}>En Route (6m)</span>
              </div>
              <div style={styles.tableRow}>
                <span style={styles.monoId}>#RF-8430</span>
                <span>Battery Jumpstart</span>
                <span>Vikram S.</span>
                <span>Kiran D.</span>
                <span style={styles.statusActive}>In Progress</span>
              </div>
              <div style={{ ...styles.tableRow, borderBottom: 'none' }}>
                <span style={styles.monoId}>#RF-8431</span>
                <span>Engine Overheating</span>
                <span>Deepak K.</span>
                <span>Manjunath S.</span>
                <span style={styles.statusEnRoute}>Dispatched (9m)</span>
              </div>
            </div>
          </div>

          {/* Operations Features (Responsive 2-Col Grid) */}
          <div className="responsive-grid-2" style={{ marginBottom: '1.5rem', gap: '0.75rem' }}>
            {operationsFeatures.map((feat, idx) => {
              const IconComp = feat.icon;
              return (
                <div key={idx} style={styles.featCard}>
                  <div style={styles.featIconBox}>
                    <IconComp size={16} color="#1D4ED8" />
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
            <Link to="/invoice/test-req-1" style={styles.primaryButton}>
              View Sample IRDAI Tax Invoice Dossier
            </Link>
            <Link to="/admin" style={styles.secondaryButton}>
              <ArrowLeft size={16} /> Back to Overview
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
    backgroundColor: '#FAF8FF'
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '880px',
    width: '100%',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.5rem'
  },
  iconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: '#EFF6FF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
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
    fontSize: 'clamp(1.25rem, 2.5vw, 1.6rem)',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: 'clamp(0.8rem, 1.8vw, 0.9rem)',
    color: '#64748B',
    maxWidth: '580px',
    margin: '0 auto',
    lineHeight: '1.5'
  },
  tableInnerBox: {
    minWidth: '540px',
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    overflow: 'hidden',
    fontSize: '0.8rem'
  },
  tableHeader: {
    display: 'grid',
    gridTemplateColumns: '1.2fr 1.5fr 1.2fr 1.2fr 1.8fr',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontWeight: '700',
    padding: '0.75rem 1rem',
    textAlign: 'left'
  },
  tableRow: {
    display: 'grid',
    gridTemplateColumns: '1.2fr 1.5fr 1.2fr 1.2fr 1.8fr',
    alignItems: 'center',
    padding: '0.75rem 1rem',
    borderBottom: '1px solid #E2E8F0',
    textAlign: 'left',
    color: '#334155'
  },
  monoId: {
    fontFamily: 'monospace',
    fontWeight: '700',
    color: '#1D4ED8'
  },
  statusEnRoute: {
    color: '#D97706',
    fontWeight: '700',
    backgroundColor: '#FEF3C7',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    display: 'inline-block',
    fontSize: '0.75rem'
  },
  statusActive: {
    color: '#059669',
    fontWeight: '700',
    backgroundColor: '#ECFDF5',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    display: 'inline-block',
    fontSize: '0.75rem'
  },
  featCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.75rem',
    backgroundColor: '#F8FAFC',
    borderRadius: '10px',
    border: '1px solid #E2E8F0',
    padding: '0.85rem',
    textAlign: 'left'
  },
  featIconBox: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#EFF6FF',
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
    color: '#64748B',
    margin: 0,
    lineHeight: '1.35'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  primaryButton: {
    flex: 1.4,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: '#1D4ED8',
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(29, 78, 216, 0.25)'
  },
  secondaryButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};

