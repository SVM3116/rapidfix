import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, Compass, ArrowRight } from 'lucide-react';

export default function RadarPage() {
  return (
    <div className="responsive-page-centered">
      <div className="responsive-card" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <Radio size={32} color="#059669" />
          </div>
          <span style={styles.screenBadge}>Stitch Screen 4 • Day 28</span>
          <h1 style={styles.title}>Finding Nearby Mechanics Radar</h1>
          <p style={styles.subtitle}>
            Interactive vector map centered on customer GPS with animated 5 km concentric sonar ripples.
          </p>
        </div>

        {/* Animated Concentric Radar Scanner (From Demo) */}
        <div style={{ margin: '1.5rem auto', display: 'flex', justifyContent: 'center' }}>
          <div className="radar">
            <span />
            <span />
            <span />
            <div>
              <Radio size={28} />
            </div>
          </div>
        </div>

        {/* Responsive Telemetry & Matching Matrix */}
        <div className="responsive-grid-2" style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
          <div style={styles.specBox}>
            <p style={styles.specTitle}>Live 5km Sonar Radar Scan:</p>
            <ul style={styles.specList}>
              <li>GPS Coordinates: 12.9716° N, 77.5946° E</li>
              <li>Scan Status: Active (3 Certified Mechanics Pinging)</li>
              <li>Dynamic Concentric Sonar Pulses (1km, 3km, 5km)</li>
              <li>ETA Forecast: 8 - 12 Minutes</li>
            </ul>
          </div>

          <div style={styles.specBox}>
            <p style={styles.specTitle}>Auto-Dispatch Governance:</p>
            <ul style={styles.specList}>
              <li>Anti-Extortion: Fixed Upfront Rate Card Enforced</li>
              <li>Aadhaar & Police Verified Mechanic Partners Only</li>
              <li>60-Second Auto-Escalation if unacknowledged</li>
              <li>Highway Emergency Police Sync (112 API Ready)</li>
            </ul>
          </div>
        </div>

        <div className="responsive-button-group" style={{ justifyContent: 'center' }}>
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
  card: {
    maxWidth: '820px',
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
  specBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    padding: '1.25rem',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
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
    backgroundColor: 'var(--primary)',
    color: 'var(--primary-foreground)',
    fontWeight: '700',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: 'var(--shadow-soft)',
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
