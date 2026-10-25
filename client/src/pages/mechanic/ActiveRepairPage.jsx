/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/ActiveRepairPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is Stitch Screen 12 (Day 34) — Mechanic Active Repair & Handshake Verification.
 * Once the mechanic physically arrives at the customer's breakdown coordinates,
 * physical safety protocol dictates that work CANNOT begin until the customer
 * provides their secret 4-digit Handshake PIN. This prevents fraud and accidental
 * work on the wrong vehicle. Once verified, the active repair stopwatch begins,
 * tracking labor duration and consumed parts.
 *
 * WHY IS MULTI-DEVICE RESPONSIVENESS CRITICAL HERE?
 * 1. Mobile Phone (Mechanic by the Roadside with Tools):
 *    - Mechanic holds phone in one hand while inspecting tire/battery.
 *    - Large, legible PIN input with wide touch targets.
 *    - 100% fluid card width with zero horizontal clipping.
 * 2. Tablet / iPad (Workshop Technician Screen):
 *    - Two-column dashboard split: Live stopwatch & labor clock on left,
 *      consumed spare parts & consumables ledger on right.
 * 3. Desktop / Laptop (Job Evaluation & Billing Audit):
 *    - Clear centered card layout with high-contrast emerald/amber status accents.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { KeyRound, Timer, Plus, CheckCircle2, ArrowRight, Package, ShieldCheck } from 'lucide-react';

export default function ActiveRepairPage() {
  const { id } = useParams();
  const [pinVerified, setPinVerified] = useState(false);
  const [pinInput, setPinInput] = useState('');

  const handleVerify = (e) => {
    e.preventDefault();
    if (pinInput.length === 4) {
      setPinVerified(true);
    }
  };

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.repairCard}>
          {/* Header Icon & Stitch Screen Badge */}
          <div style={styles.header}>
            <div style={{
              ...styles.iconCircle,
              backgroundColor: pinVerified ? 'var(--success-soft)' : 'var(--primary-soft)'
            }}>
              <KeyRound size={28} color={pinVerified ? 'var(--success)' : 'var(--primary)'} />
            </div>
            <span style={{
              ...styles.screenBadge,
              color: pinVerified ? 'var(--success)' : 'var(--primary)',
              backgroundColor: pinVerified ? 'var(--success-soft)' : 'var(--primary-soft)'
            }}>
              Stitch Screen 12 • Day 34
            </span>
            <h1 style={styles.title}>
              {pinVerified ? 'Active Roadside Repair in Progress' : 'Physical Handshake PIN Verification'}
            </h1>
            <p style={styles.subtitle}>
              {pinVerified 
                ? 'Labor stopwatch running. Add any consumables or replacement parts used during repair.'
                : 'Ask the stranded vehicle owner for their 4-digit Handshake PIN to authorize and begin repair.'}
            </p>
          </div>

          {!pinVerified ? (
            /* Phase 1: PIN Input Form (Fluid, touch-optimized) */
            <form onSubmit={handleVerify} style={styles.pinForm}>
              <label style={styles.pinLabel}>Customer's 4-Digit Handshake PIN:</label>
              <input 
                type="text" 
                maxLength="4" 
                placeholder="4829" 
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                style={styles.pinInput}
                inputMode="numeric"
                autoFocus
              />
              <button 
                type="submit" 
                disabled={pinInput.length !== 4}
                style={{
                  ...styles.verifyButton,
                  opacity: pinInput.length === 4 ? 1 : 0.6,
                  cursor: pinInput.length === 4 ? 'pointer' : 'not-allowed'
                }}
              >
                <ShieldCheck size={18} /> Verify Handshake PIN & Start Job
              </button>
            </form>
          ) : (
            /* Phase 2: Active Repair Dashboard (Responsive 2-Col Grid on Tablet/Desktop, 1-Col on Mobile) */
            <div style={styles.activeJobContainer}>
              <div style={styles.verifiedBanner}>
                <CheckCircle2 size={18} color="var(--success)" />
                <span>HANDSHAKE PIN VERIFIED • VEHICLE & OWNER AUTHENTICATED ✓</span>
              </div>

              <div className="responsive-grid-2" style={{ gap: '1rem', marginBottom: '1.5rem' }}>
                {/* Left Column: Active Stopwatch Telemetry */}
                <div style={styles.stopwatchBox}>
                  <div style={styles.stopwatchHeader}>
                    <Timer size={18} color="var(--safety)" />
                    <span style={styles.stopwatchLabel}>ACTIVE LABOR DURATION</span>
                  </div>
                  <p style={styles.stopwatchClock}>00:14:35</p>
                  <p style={styles.stopwatchSub}>Elapsed time tracked for transparent billing</p>
                </div>

                {/* Right Column: Consumables & Parts Tracker */}
                <div style={styles.consumablesBox}>
                  <div style={styles.consumablesHeader}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Package size={16} color="var(--primary)" />
                      <span style={styles.consumablesTitle}>Extra Consumables</span>
                    </div>
                    <button type="button" style={styles.addPartBtn}>
                      <Plus size={14} /> Add Part
                    </button>
                  </div>
                  <div style={styles.partItem}>
                    <span>2x Tubeless Puncture Strips</span>
                    <span style={styles.partPrice}>+₹100</span>
                  </div>
                  <div style={styles.partItem}>
                    <span>CO2 High-Pressure Inflation</span>
                    <span style={styles.partPrice}>+₹50</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons (Responsive Button Group: Row on Desktop/Tablet, Full-width Stack on Mobile) */}
          <div className="responsive-button-group" style={styles.actions}>
            {pinVerified && (
              <Link to="/mechanic/earnings" style={styles.primaryButton}>
                Complete Repair & Finalize Bill <ArrowRight size={18} />
              </Link>
            )}
            <Link to="/mechanic/dashboard" style={styles.secondaryButton}>
              Back to Dashboard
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
  repairCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '720px',
    width: '100%',
    textAlign: 'center',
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
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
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
    maxWidth: '540px',
    margin: '0 auto',
    lineHeight: '1.5'
  },
  pinForm: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1.5rem',
    width: '100%',
    maxWidth: '380px',
    margin: '0 auto 1.5rem'
  },
  pinLabel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#475569'
  },
  pinInput: {
    width: '100%',
    maxWidth: '220px',
    height: '54px',
    fontSize: '1.75rem',
    fontWeight: '800',
    fontFamily: "'Plus Jakarta Sans', monospace",
    textAlign: 'center',
    letterSpacing: '0.4rem',
    borderRadius: 'var(--radius-md)',
    border: '2px solid var(--border)',
    color: 'var(--foreground)',
    backgroundColor: '#FFFFFF',
    outline: 'none',
    boxSizing: 'border-box',
    boxShadow: 'var(--shadow-soft)'
  },
  verifyButton: {
    width: '100%',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.9rem',
    borderRadius: 'var(--radius-md)',
    border: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.15)',
    transition: 'all 0.15s ease'
  },
  activeJobContainer: {
    textAlign: 'left',
    marginBottom: '1.5rem'
  },
  verifiedBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    backgroundColor: 'var(--success-soft)',
    border: '1px solid #A7F3D0',
    borderRadius: 'var(--radius-md)',
    padding: '0.65rem 1rem',
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#065F46',
    marginBottom: '1.25rem',
    textAlign: 'center'
  },
  stopwatchBox: {
    backgroundColor: 'var(--primary)',
    borderRadius: 'var(--radius-lg)',
    padding: '1.25rem',
    textAlign: 'center',
    color: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.12)'
  },
  stopwatchHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    marginBottom: '0.25rem'
  },
  stopwatchLabel: {
    fontSize: '0.68rem',
    fontWeight: '800',
    color: '#93C5FD',
    letterSpacing: '0.05em'
  },
  stopwatchClock: {
    fontFamily: "'Plus Jakarta Sans', monospace",
    fontSize: 'clamp(1.75rem, 3.5vw, 2.25rem)',
    fontWeight: '800',
    color: '#FFFFFF',
    margin: '0.25rem 0'
  },
  stopwatchSub: {
    fontSize: '0.72rem',
    color: '#94A3B8',
    margin: 0
  },
  consumablesBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-lg)',
    border: '1px solid var(--border)',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    boxShadow: 'var(--shadow-soft)'
  },
  consumablesHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem'
  },
  consumablesTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#0F172A'
  },
  addPartBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.3rem 0.6rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    backgroundColor: 'var(--primary-soft)',
    color: 'var(--primary)',
    border: '1px solid #BFDBFE',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  partItem: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
    color: '#475569',
    padding: '0.4rem 0',
    borderBottom: '1px dashed var(--border)'
  },
  partPrice: {
    fontWeight: '700',
    color: '#0F172A'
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
    gap: '0.5rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: 'var(--success)',
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: '0.9rem',
    borderRadius: 'var(--radius-md)',
    textDecoration: 'none',
    boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)'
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
