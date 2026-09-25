import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, Compass, ArrowRight } from 'lucide-react';

export default function RadarPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Radio size={32} color="#059669" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 4 • Day 28</span>
        <h1 style={styles.title}>Finding Nearby Mechanics Radar</h1>
        <p style={styles.subtitle}>
          Interactive vector map centered on customer GPS with animated 5 km concentric sonar ripples.
        </p>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Radar & Matching Telemetry:</p>
          <ul style={styles.specList}>
            <li>Google Maps JS API centered on user coordinate</li>
            <li>5 km radius animated pulse waves & sweep beam</li>
            <li>Real-time scanning counter: "Scanning certified mechanics within 5 km..."</li>
            <li>Mechanic markers with trust score halo colors (Green, Amber, Red)</li>
            <li>Automated fallback queue if no mechanic accepts in 60s</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to="/tracking/test-req-1" style={styles.primaryButton}>
            Simulate Mechanic Matched <ArrowRight size={18} />
          </Link>
          <Link to="/request/confirm" style={styles.secondaryButton}>
            Back to Confirmation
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
    backgroundColor: '#ECFDF5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#059669',
    backgroundColor: '#ECFDF5',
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
    marginBottom: '1.5rem',
    lineHeight: '1.5'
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
    backgroundColor: '#059669',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)'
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
