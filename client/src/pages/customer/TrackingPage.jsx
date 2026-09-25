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
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Navigation size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 5 • Day 32</span>
        <h1 style={styles.title}>Customer Live Tracking</h1>
        <p style={styles.subtitle}>
          Live map polyline, driving ETA, milestone stepper, and in-app dynamic handshake PIN.
        </p>

        {/* Dynamic PIN Display Box */}
        <div style={styles.pinContainer}>
          <p style={styles.pinLabel}>YOUR HANDSHAKE PIN</p>
          <div style={styles.pinBoxes}>
            <div style={styles.pinBox}>4</div>
            <div style={styles.pinBox}>8</div>
            <div style={styles.pinBox}>2</div>
            <div style={styles.pinBox}>9</div>
          </div>
          <p style={styles.pinWarning}>
            Share with mechanic only upon physical arrival to unlock repair.
          </p>
        </div>

        {/* Quick Chat Chips */}
        <div style={styles.chipContainer}>
          <p style={styles.chipHeader}>One-Tap Quick Chat Chips:</p>
          <div style={styles.chips}>
            <span style={styles.chip}>"Parked near toll booth"</span>
            <span style={styles.chip}>"Hazard lights are ON"</span>
            <span style={styles.chip}>"Call when at landmark"</span>
          </div>
        </div>

        <div style={styles.actions}>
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
  pinContainer: {
    backgroundColor: '#F8FAFC',
    border: '2px dashed #93C5FD',
    borderRadius: '14px',
    padding: '1.25rem',
    marginBottom: '1.25rem'
  },
  pinLabel: {
    fontSize: '0.75rem',
    fontWeight: '800',
    letterSpacing: '0.08em',
    color: '#1D4ED8',
    marginBottom: '0.75rem'
  },
  pinBoxes: {
    display: 'flex',
    justifyContent: 'center',
    gap: '0.75rem',
    marginBottom: '0.75rem'
  },
  pinBox: {
    width: '46px',
    height: '52px',
    backgroundColor: '#FFFFFF',
    border: '2px solid #2563EB',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#0F172A',
    boxShadow: '0 2px 6px rgba(37, 99, 235, 0.15)'
  },
  pinWarning: {
    fontSize: '0.75rem',
    color: '#64748B',
    margin: 0
  },
  chipContainer: {
    textAlign: 'left',
    marginBottom: '1.5rem'
  },
  chipHeader: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#475569',
    marginBottom: '0.5rem'
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  chip: {
    fontSize: '0.75rem',
    color: '#1D4ED8',
    backgroundColor: '#EFF6FF',
    border: '1px solid #BFDBFE',
    padding: '0.35rem 0.65rem',
    borderRadius: '9999px',
    fontWeight: '500'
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
