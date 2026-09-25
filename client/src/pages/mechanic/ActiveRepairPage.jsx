import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { KeyRound, Timer, Plus, CheckCircle2, ArrowRight } from 'lucide-react';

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
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <KeyRound size={32} color={pinVerified ? '#059669' : '#EA580C'} />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 12 • Day 34</span>
        <h1 style={styles.title}>
          {pinVerified ? 'Active Repair in Progress' : 'Handshake PIN Verification'}
        </h1>
        <p style={styles.subtitle}>
          {pinVerified 
            ? 'Repair stopwatch clock running. Add any extra consumable parts used.'
            : 'Ask the vehicle owner for their 4-digit Handshake PIN to begin repair.'}
        </p>

        {!pinVerified ? (
          /* PIN Input Form */
          <form onSubmit={handleVerify} style={styles.pinForm}>
            <label style={styles.pinLabel}>Enter Customer's 4-Digit Handshake PIN:</label>
            <input 
              type="text" 
              maxLength="4" 
              placeholder="e.g. 4829" 
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              style={styles.pinInput}
            />
            <button type="submit" style={styles.verifyButton}>
              Verify Handshake PIN & Start Job
            </button>
          </form>
        ) : (
          /* Active Repair Stopwatch View */
          <div style={styles.activeJobContainer}>
            <div style={styles.verifiedBadge}>
              <CheckCircle2 size={16} color="#059669" />
              <span>PIN MATCHED & VERIFIED ✓</span>
            </div>

            <div style={styles.stopwatchBox}>
              <p style={styles.stopwatchLabel}>ACTIVE REPAIR DURATION</p>
              <p style={styles.stopwatchClock}>00:14:35</p>
            </div>

            <div style={styles.consumablesBox}>
              <div style={styles.consumablesHeader}>
                <span style={styles.consumablesTitle}>Extra Consumables Used</span>
                <button type="button" style={styles.addPartBtn}>
                  <Plus size={14} /> Add Part
                </button>
              </div>
              <p style={styles.consumableItem}>• 2x Puncture Tubeless Strips (+₹100)</p>
            </div>
          </div>
        )}

        <div style={styles.actions}>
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
    backgroundColor: '#FFF7ED',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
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
    fontSize: '1.4rem',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: '0.875rem',
    color: '#64748B',
    marginBottom: '1.5rem',
    lineHeight: '1.5'
  },
  pinForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginBottom: '1.5rem'
  },
  pinLabel: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#334155',
    textAlign: 'left'
  },
  pinInput: {
    fontSize: '1.75rem',
    fontWeight: '800',
    letterSpacing: '0.4em',
    textAlign: 'center',
    padding: '0.75rem',
    borderRadius: '12px',
    border: '2px solid #E2E8F0',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    color: '#0F172A'
  },
  verifyButton: {
    padding: '0.85rem',
    backgroundColor: '#EA580C',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '12px',
    fontWeight: '700',
    cursor: 'pointer'
  },
  activeJobContainer: {
    marginBottom: '1.5rem'
  },
  verifiedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#ECFDF5',
    border: '1px solid #A7F3D0',
    color: '#059669',
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.35rem 0.75rem',
    borderRadius: '9999px',
    marginBottom: '1rem'
  },
  stopwatchBox: {
    backgroundColor: '#0F172A',
    borderRadius: '14px',
    padding: '1.25rem',
    marginBottom: '1rem'
  },
  stopwatchLabel: {
    fontSize: '0.7rem',
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: '0.05em',
    margin: '0 0 0.35rem'
  },
  stopwatchClock: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '2.25rem',
    fontWeight: '800',
    color: '#22C55E',
    margin: 0,
    letterSpacing: '0.05em'
  },
  consumablesBox: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.85rem 1rem',
    textAlign: 'left'
  },
  consumablesHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem'
  },
  consumablesTitle: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#334155'
  },
  addPartBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.2rem',
    fontSize: '0.7rem',
    fontWeight: '600',
    color: '#1D4ED8',
    background: 'none',
    border: 'none',
    cursor: 'pointer'
  },
  consumableItem: {
    fontSize: '0.8rem',
    color: '#64748B',
    margin: 0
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
    padding: '0.85rem 1.25rem',
    backgroundColor: '#059669',
    color: '#FFFFFF',
    fontWeight: '700',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)'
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
