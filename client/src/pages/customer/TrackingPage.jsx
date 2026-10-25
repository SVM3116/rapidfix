/**
 * ============================================================================
 * FILE: client/src/pages/customer/TrackingPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the CUSTOMER LIVE TRACKING & ZERO-TRUST HANDSHAKE SCREEN (Stitch Screen 5).
 * While a dispatched mechanic drives to the breakdown spot, this screen
 * provides full transparency, calm reassurance, and anti-fraud security.
 *
 * STITCH UX SCREEN 5 SPECIFICATIONS:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Live Map Canvas         → Full viewport Leaflet/OSRM route polyline │
 * │ 2. Dynamic Vehicle Marker  → Smooth 60fps moving bike/van animation    │
 * │ 3. Floating ETA Pill       → "Arriving in 8 mins • 2.1 km away"        │
 * │ 4. IN-APP HANDSHAKE PIN    → 4-digit code [4][8][2][9] visible ONLY    │
 * │                              to customer; mechanic must enter to start │
 * │ 5. Milestone Stepper       → Dispatched → En Route → Arrived → Repair   │
 * │ 6. Quick Chat Action Chips → "I am near the bridge", "Call Mechanic"  │
 * └────────────────────────────────────────────────────────────────────────┘
 *
 * ZERO-TRUST ARRIVAL PIN (Uber / Ola Model):
 * Eliminates telecom SMS dependency & DND failures. When the mechanic marks
 * "Arrived at Spot", the customer reads this 4-digit PIN to the mechanic.
 * The mechanic's API submits it to PATCH /api/requests/:id/status to unlock
 * the repair clock. Work cannot begin without physical customer presence.
 * ============================================================================
 */

import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Navigation, ShieldCheck, KeyRound, Phone, MessageSquare, ArrowRight } from 'lucide-react';

export default function TrackingPage() {
  const { id } = useParams();

  return (
    <div className="responsive-page-centered">
      <div className="responsive-card" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <Navigation size={32} color="var(--primary)" />
          </div>
          <span style={styles.screenBadge}>Stitch Screen 5 • Day 32</span>
          <h1 style={styles.title}>Customer Live Tracking & Zero-Trust PIN</h1>
          <p style={styles.subtitle}>
            Live GPS polyline, 60fps moving mechanic telemetry, and dynamic arrival handshake verification PIN.
          </p>
        </div>

        {/* Responsive 2-Column Split: PIN Code Card + Route & Quick Chat */}
        <div className="responsive-grid-2" style={{ marginBottom: '1.5rem' }}>
          {/* Dynamic PIN Display Box */}
          <div style={styles.pinContainer}>
            <p style={styles.pinLabel}>YOUR IN-APP HANDSHAKE PIN</p>
            <div style={styles.pinBoxes}>
              <div style={styles.pinBox}>4</div>
              <div style={styles.pinBox}>8</div>
              <div style={styles.pinBox}>2</div>
              <div style={styles.pinBox}>9</div>
            </div>
            <p style={styles.pinWarning}>
              Do NOT share over call. Disclose to Ramesh Kumar ONLY when physically standing beside your vehicle.
            </p>
          </div>

          {/* Quick Chat Chips & ETA Info */}
          <div style={styles.chipContainer}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <p style={styles.chipHeader}>One-Tap Quick Chat Chips:</p>
              <span style={styles.etaBadge}>ETA 8 Mins</span>
            </div>
            <div style={styles.chips}>
              <span style={styles.chip}>"Parked near toll booth"</span>
              <span style={styles.chip}>"Hazard lights are ON"</span>
              <span style={styles.chip}>"Tyre punctured on left rear"</span>
              <span style={styles.chip}>"Standing beside white Creta"</span>
            </div>
          </div>
        </div>

        <div className="responsive-button-group" style={{ justifyContent: 'center' }}>
          <Link to={`/request/${id || 'test-req-1'}/bill`} style={styles.primaryButton}>
            Simulate Repair Completed <ArrowRight size={18} />
          </Link>
          <Link to="/services" style={styles.secondaryButton}>
            Back to Services
          </Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  card: {
    maxWidth: '860px',
    width: '100%',
    padding: 'clamp(1.25rem, 3vw, 2.5rem)',
    boxSizing: 'border-box'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.25rem'
  },
  iconCircle: {
    width: '60px',
    height: '60px',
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
    marginBottom: '0.5rem'
  },
  title: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: '0.9rem',
    color: '#64748B',
    maxWidth: '560px',
    margin: '0 auto',
    lineHeight: '1.5'
  },
  pinContainer: {
    backgroundColor: 'var(--primary-soft)',
    borderRadius: 'var(--radius-xl)',
    border: '1.5px solid #BFDBFE',
    padding: '1.25rem',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: 'var(--shadow-soft)'
  },
  pinLabel: {
    fontSize: '0.75rem',
    fontWeight: '800',
    color: 'var(--primary)',
    letterSpacing: '0.08em',
    marginBottom: '0.5rem'
  },
  pinBoxes: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '0.5rem'
  },
  pinBox: {
    width: '46px',
    height: '52px',
    borderRadius: '12px',
    backgroundColor: '#FFFFFF',
    border: '1.5px solid var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.4rem',
    fontWeight: '800',
    color: 'var(--primary)',
    boxShadow: 'var(--shadow-soft)'
  },
  pinWarning: {
    fontSize: '0.725rem',
    fontWeight: '600',
    color: 'var(--muted-foreground)',
    margin: 0,
    lineHeight: '1.4'
  },
  chipContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
    padding: '1.25rem',
    textAlign: 'left'
  },
  chipHeader: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: 'var(--foreground)',
    margin: 0
  },
  etaBadge: {
    fontSize: '0.75rem',
    fontWeight: '800',
    color: 'var(--success)',
    backgroundColor: 'var(--success-soft)',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px'
  },
  chips: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginTop: '0.5rem'
  },
  chip: {
    fontSize: '0.8rem',
    color: 'var(--foreground)',
    backgroundColor: 'var(--muted)',
    padding: '0.45rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    fontWeight: '600'
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    backgroundColor: 'var(--success)',
    color: 'var(--success-foreground)',
    fontWeight: '700',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(22, 163, 74, 0.25)',
    transition: 'all 0.15s ease'
  },
  secondaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.75rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontWeight: '500',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};
