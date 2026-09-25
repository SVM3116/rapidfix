import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, AlertCircle, WifiOff, ArrowRight } from 'lucide-react';

export default function ConfirmPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <MapPin size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 3 • Day 22</span>
        <h1 style={styles.title}>Breakdown Confirmation Sheet</h1>
        <p style={styles.subtitle}>
          Slide-up sheet with vehicle selector, reverse-geocoded GPS, landmark note, and urgency chips.
        </p>

        {/* Offline Fallback Banner */}
        <div style={styles.offlineBanner}>
          <WifiOff size={18} color="#D97706" />
          <span>Low-Network Highway Fallback: Offline queue enabled if data drops</span>
        </div>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Components & Form Controls:</p>
          <ul style={styles.specList}>
            <li>Vehicle selector dropdown (e.g., Hyundai Creta - KA-01-AB-1234)</li>
            <li>Live location card with edit pin & reverse geocoding</li>
            <li>Landmark note input ("Near Toll Plaza, NH48")</li>
            <li>3-Tier Urgency selector (Standard, Urgent, Critical SOS)</li>
            <li>Price breakdown preview (Base + GST)</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to="/request/radar" style={styles.primaryButton}>
            Confirm & Search Mechanics <ArrowRight size={18} />
          </Link>
          <Link to="/services" style={styles.secondaryButton}>
            Back to Issue Picker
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
    marginBottom: '1rem',
    lineHeight: '1.5'
  },
  offlineBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    borderRadius: '10px',
    padding: '0.65rem 0.85rem',
    fontSize: '0.78rem',
    color: '#92400E',
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: '1.25rem'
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
    gap: '0.5rem',
    width: '100%',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#EA580C',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(234, 88, 12, 0.25)'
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
