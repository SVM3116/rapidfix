/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/AlertPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is Stitch Screen 10 (Day 33) — 30-Second Emergency Breakdown Dispatch Alert.
 * When a stranded customer broadcasts a breakdown request within a 5km radius,
 * our WebSocket gateway pushes an urgent alert notification to nearby verified
 * mechanics. The mechanic has exactly 30 seconds to accept the job or it
 * automatically passes to the next nearest mechanic.
 *
 * WHY IS MULTI-DEVICE RESPONSIVENESS CRITICAL HERE?
 * 1. Mobile Phone (Mounted on Motorcycle Handlebar or In-Cab Phone Holder):
 *    - Service mechanics operate on smartphones in bright daylight, often wearing
 *      motorcycle gloves. Buttons MUST be prominent with 48px+ minimum touch targets,
 *      clear high-contrast fonts, and zero horizontal scrolling.
 * 2. Tablet / iPad (Workshop Operations Hub):
 *    - Garage mechanics reviewing broadcasts from a tablet mounted on a toolcart
 *      get a clean, comfortable elevated card with clear telemetry rows.
 * 3. Desktop / Laptop (Dispatch Monitoring / Simulation):
 *    - Clean centered card with high visual clarity and zero distorted layouts.
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Timer, MapPin, IndianRupee, Check, X, ShieldAlert, Navigation } from 'lucide-react';

export default function AlertPage() {
  const [secondsLeft, setSecondsLeft] = useState(30);
  const navigate = useNavigate();

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.alertCard}>
          {/* Countdown Header Ring */}
          <div style={styles.timerCircle}>
            <span style={styles.timerText}>{secondsLeft}s</span>
          </div>

          <span style={styles.screenBadge}>Stitch Screen 10 • Day 33</span>
          <h1 style={styles.title}>Emergency Breakdown Dispatch</h1>
          <p style={styles.subtitle}>
            New customer request broadcasted to your device. Accept before the 30-second timer expires.
          </p>

          {/* Dispatch Snapshot Telemetry Box */}
          <div style={styles.jobCard}>
            <div style={styles.jobRow}>
              <span style={styles.jobLabel}>Issue Category:</span>
              <span style={styles.jobBadge}>Flat Tyre Assistance</span>
            </div>
            <div style={styles.jobRow}>
              <span style={styles.jobLabel}>Vehicle:</span>
              <span style={styles.jobVal}>Hyundai Creta (KA-01-AB-1234)</span>
            </div>
            <div style={styles.jobRow}>
              <span style={styles.jobLabel}>Distance:</span>
              <span style={styles.jobVal}>2.4 km away (~8 mins)</span>
            </div>
            <div style={styles.jobRow}>
              <span style={styles.jobLabel}>Landmark:</span>
              <span style={styles.jobVal}>Near HP Petrol Pump, NH48</span>
            </div>
            <div style={styles.divider} />
            <div style={styles.payoutRow}>
              <span style={styles.payoutLabel}>Guaranteed Minimum Payout:</span>
              <span style={styles.payoutVal}>₹350</span>
            </div>
          </div>

          {/* Action Buttons (Responsive Button Group: Row on Desktop/Tablet, Full-width Stack on Mobile) */}
          <div className="responsive-button-group" style={styles.actions}>
            <Link to="/mechanic/nav/test-req-1" style={styles.acceptButton}>
              <Check size={20} /> Accept Dispatch & Start Route
            </Link>
            <Link to="/mechanic/dashboard" style={styles.declineButton}>
              <X size={18} /> Decline Job (Pass to Next)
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
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '2px solid #EA580C',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '620px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 8px 24px rgba(234, 88, 12, 0.12)'
  },
  timerCircle: {
    width: '68px',
    height: '68px',
    borderRadius: '50%',
    backgroundColor: '#FFF7ED',
    border: '4px solid #EA580C',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
  },
  timerText: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.4rem',
    fontWeight: '800',
    color: '#EA580C'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#EA580C',
    backgroundColor: '#FFF7ED',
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
    marginBottom: '1.25rem',
    lineHeight: '1.5'
  },
  jobCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    padding: 'clamp(1rem, 2.5vw, 1.25rem)',
    border: '1px solid #E2E8F0',
    textAlign: 'left',
    marginBottom: '1.5rem'
  },
  jobRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.85rem',
    marginBottom: '0.5rem',
    flexWrap: 'wrap',
    gap: '0.25rem'
  },
  jobLabel: {
    color: '#64748B',
    fontWeight: '500'
  },
  jobVal: {
    color: '#0F172A',
    fontWeight: '700',
    textAlign: 'right'
  },
  jobBadge: {
    color: '#EA580C',
    backgroundColor: '#FFF7ED',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    fontWeight: '700',
    fontSize: '0.75rem'
  },
  divider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '0.75rem 0'
  },
  payoutRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  payoutLabel: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#0F172A'
  },
  payoutVal: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.35rem',
    color: '#059669',
    fontWeight: '800'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  acceptButton: {
    flex: 1.3,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: '#059669',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.9rem',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)'
  },
  declineButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    minHeight: '48px',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#FEF2F2',
    color: '#EF4444',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: '12px',
    textDecoration: 'none',
    border: '1px solid #FECACA'
  }
};

