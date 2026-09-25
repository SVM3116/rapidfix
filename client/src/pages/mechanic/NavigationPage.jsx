import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Route, Navigation, MapPin, ArrowRight, ShieldCheck } from 'lucide-react';

export default function NavigationPage() {
  const { id } = useParams();

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Route size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 11 • Day 34</span>
        <h1 style={styles.title}>Turn-by-Turn Navigation HUD</h1>
        <p style={styles.subtitle}>
          Real-time driving HUD with turn cards, polyline tracking, and physical arrival trigger.
        </p>

        {/* Turn Instruction Preview Card */}
        <div style={styles.turnCard}>
          <div style={styles.turnIconBox}>
            <Navigation size={24} color="#FFFFFF" />
          </div>
          <div style={styles.turnInfo}>
            <p style={styles.turnDistance}>IN 350 METERS</p>
            <p style={styles.turnInstruction}>Turn Right onto Tumkur Main Road / NH48</p>
          </div>
        </div>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>HUD Telemetry & Controls:</p>
          <ul style={styles.specList}>
            <li>Google Maps Directions & Distance Matrix live polyline</li>
            <li>Mechanic GPS updates streamed every 5s to customer room</li>
            <li>Real-time traffic-aware ETA countdown (8 mins remaining)</li>
            <li>Prominent "I Have Arrived at Location" action button</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to={`/mechanic/job/${id || 'test-req-1'}`} style={styles.arrivalButton}>
            I Have Arrived at Location <ArrowRight size={18} />
          </Link>
          <Link to="/mechanic/dashboard" style={styles.secondaryButton}>
            Exit Navigation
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
  turnCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    backgroundColor: '#0F172A',
    borderRadius: '12px',
    padding: '1rem 1.25rem',
    textAlign: 'left',
    marginBottom: '1.25rem'
  },
  turnIconBox: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    backgroundColor: '#1D4ED8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  turnInfo: {
    display: 'flex',
    flexDirection: 'column'
  },
  turnDistance: {
    fontSize: '0.7rem',
    fontWeight: '800',
    color: '#93C5FD',
    letterSpacing: '0.05em',
    margin: 0
  },
  turnInstruction: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: '#FFFFFF',
    margin: '0.2rem 0 0'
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
  arrivalButton: {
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
