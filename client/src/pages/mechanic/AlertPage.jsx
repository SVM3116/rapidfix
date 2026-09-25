import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Timer, MapPin, IndianRupee, Check, X, ShieldAlert } from 'lucide-react';

export default function AlertPage() {
  const [secondsLeft, setSecondsLeft] = useState(30);
  const navigate = useNavigate();

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Countdown Header */}
        <div style={styles.timerCircle}>
          <span style={styles.timerText}>{secondsLeft}s</span>
        </div>

        <span style={styles.screenBadge}>Stitch Screen 10 • Day 33</span>
        <h1 style={styles.title}>Emergency Breakdown Dispatch</h1>
        <p style={styles.subtitle}>
          New customer request broadcasted to your device. Accept before timer expires.
        </p>

        {/* Dispatch Snapshot */}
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
            <span>Guaranteed Minimum Payout:</span>
            <span style={styles.payoutVal}>₹350</span>
          </div>
        </div>

        <div style={styles.actions}>
          <Link to="/mechanic/nav/test-req-1" style={styles.acceptButton}>
            <Check size={20} /> Accept Dispatch & Start Route
          </Link>
          <Link to="/mechanic/dashboard" style={styles.declineButton}>
            <X size={18} /> Decline Job (Pass to Next Mechanic)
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
    border: '2px solid #EA580C',
    padding: '2.5rem 2rem',
    maxWidth: '520px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 8px 24px rgba(234, 88, 12, 0.12)'
  },
  timerCircle: {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    backgroundColor: '#FFF7ED',
    border: '4px solid #EA580C',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
  },
  timerText: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.5rem',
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
  jobCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    padding: '1.25rem',
    border: '1px solid #E2E8F0',
    textAlign: 'left',
    marginBottom: '1.5rem'
  },
  jobRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
    marginBottom: '0.4rem'
  },
  jobLabel: {
    color: '#64748B',
    fontWeight: '500'
  },
  jobVal: {
    color: '#0F172A',
    fontWeight: '700'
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
    margin: '0.6rem 0'
  },
  payoutRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.95rem',
    fontWeight: '700',
    color: '#0F172A'
  },
  payoutVal: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.25rem',
    color: '#059669',
    fontWeight: '800'
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  acceptButton: {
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
  declineButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    width: '100%',
    padding: '0.65rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#EF4444',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};
