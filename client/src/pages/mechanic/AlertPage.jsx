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
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AlertCircle, Timer, MapPin, IndianRupee, Check, X, ShieldAlert, Navigation, Camera, ShieldCheck } from 'lucide-react';

export default function AlertPage() {
  const [secondsLeft, setSecondsLeft] = useState(30);
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const state = routerLocation.state || {};

  const vehicleModel = state.vehicleModel || 'Vehicle in distress';
  const vehicleNumber = state.vehicleNumber || state.registrationNo || 'Plate Not Provided';
  const vehiclePlatePhoto = state.vehiclePlatePhoto || null;
  const issueTitle = state.serviceTitle || state.issueType || 'Flat Tyre Assistance';
  const address = state.address || '2.4 km away (~8 mins)';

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
              <span style={styles.jobBadge}>{issueTitle}</span>
            </div>
            <div style={styles.jobRow}>
              <span style={styles.jobLabel}>Vehicle & Plate:</span>
              <span style={styles.jobVal}>{vehicleModel} ({vehicleNumber})</span>
            </div>

            {/* Vehicle Spotting Photo Preview */}
            {vehiclePlatePhoto && (
              <div style={{ marginTop: '0.5rem', marginBottom: '0.5rem', padding: '8px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <ShieldCheck size={14} color="#16A34A" />
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#0F172A' }}>Vehicle Spotting Photo Attached</span>
                </div>
                <img
                  src={vehiclePlatePhoto}
                  alt="Customer vehicle with plate"
                  style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '6px', display: 'block' }}
                />
              </div>
            )}

            <div style={styles.jobRow}>
              <span style={styles.jobLabel}>Location:</span>
              <span style={styles.jobVal}>{address}</span>
            </div>
            <div style={styles.jobRow}>
              <span style={styles.jobLabel}>Landmark:</span>
              <span style={styles.jobVal}>{state.landmark || 'Near roadside breakdown point'}</span>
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
    backgroundColor: 'var(--canvas)'
  },
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-2xl)',
    border: '1px solid var(--border)',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '580px',
    width: '100%',
    textAlign: 'center',
    boxShadow: 'var(--shadow-sheet)'
  },
  timerCircle: {
    width: '68px',
    height: '68px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary-soft)',
    border: '3px solid var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
  },
  timerText: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.4rem',
    fontWeight: '800',
    color: 'var(--primary)'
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
    color: '#64748B',
    marginBottom: '1.25rem',
    lineHeight: '1.5'
  },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    padding: 'clamp(1rem, 2.5vw, 1.25rem)',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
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
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    fontWeight: '700',
    fontSize: '0.75rem'
  },
  divider: {
    height: '1px',
    backgroundColor: 'var(--border)',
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
    color: 'var(--success)',
    fontWeight: '800'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  acceptButton: {
    flex: 1.5,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: 'var(--success)',
    color: 'var(--success-foreground)',
    fontWeight: '700',
    fontSize: '0.9rem',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)'
  },
  declineButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    minHeight: '48px',
    padding: '0.75rem 1.25rem',
    backgroundColor: 'var(--muted)',
    color: 'var(--foreground)',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: '12px',
    textDecoration: 'none',
    border: '1px solid var(--border)'
  }
};

