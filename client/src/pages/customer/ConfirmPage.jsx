import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, AlertCircle, WifiOff, ArrowRight } from 'lucide-react';

export default function ConfirmPage() {
  return (
    <div className="responsive-page-centered">
      <div className="responsive-card" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <MapPin size={32} color="#1D4ED8" />
          </div>
          <span style={styles.screenBadge}>Stitch Screen 3 • Day 22</span>
          <h1 style={styles.title}>Breakdown Confirmation Sheet</h1>
          <p style={styles.subtitle}>
            Slide-up sheet with vehicle selector, reverse-geocoded GPS, landmark note, and urgency chips.
          </p>
        </div>

        {/* Offline Fallback Banner */}
        <div style={styles.offlineBanner}>
          <WifiOff size={18} color="#D97706" style={{ flexShrink: 0 }} />
          <span>Low-Network Highway Fallback: Offline queue enabled if data drops</span>
        </div>

        {/* Responsive 2-Column Split: Controls + Price Preview */}
        <div className="responsive-grid-2" style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
          <div style={styles.specBox}>
            <p style={styles.specTitle}>Breakdown Details & Location:</p>
            <ul style={styles.specList}>
              <li>Vehicle: Hyundai Creta (KA-01-AB-1234)</li>
              <li>Reverse Geocoded: NH48 Mile 14, Near Tumkur Toll</li>
              <li>Landmark Note: "Hazard lights on, parked beside mile marker 14"</li>
              <li>Urgency: Critical SOS Highway Emergency</li>
            </ul>
          </div>

          <div style={styles.specBox}>
            <p style={styles.specTitle}>Estimated Upfront Rate Breakdown:</p>
            <ul style={styles.specList}>
              <li>Base Diagnostic & Service Fee: ₹250.00</li>
              <li>Estimated Material & Consumables: ₹100.00</li>
              <li>GST (18% Statutory Rate): ₹63.00</li>
              <li><strong>Total Estimated Payable: ₹413.00</strong></li>
            </ul>
          </div>
        </div>

        <div className="responsive-button-group" style={{ justifyContent: 'center' }}>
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
  card: {
    maxWidth: '840px',
    width: '100%',
    padding: 'clamp(1.25rem, 3vw, 2.5rem)',
    boxSizing: 'border-box'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1rem'
  },
  iconCircle: {
    width: '60px',
    height: '60px',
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
  offlineBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    borderRadius: '10px',
    padding: '0.75rem 1rem',
    fontSize: '0.85rem',
    color: '#92400E',
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: '1.5rem'
  },
  specBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    padding: '1.25rem',
    border: '1px solid #E2E8F0',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  specTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#334155',
    margin: 0
  },
  specList: {
    fontSize: '0.825rem',
    color: '#64748B',
    paddingLeft: '1.2rem',
    margin: 0,
    lineHeight: '1.6'
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    backgroundColor: '#EA580C',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(234, 88, 12, 0.25)',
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
