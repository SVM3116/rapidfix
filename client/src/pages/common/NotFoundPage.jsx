import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <AlertTriangle size={36} color="#DC2626" />
        </div>
        <h1 style={styles.code}>404</h1>
        <h2 style={styles.title}>Page Not Found</h2>
        <p style={styles.desc}>
          The page or breakdown route you are looking for does not exist or has been moved.
        </p>
        <div style={styles.actions}>
          <Link to="/" style={styles.primaryBtn}>
            <Home size={16} /> Return to Home
          </Link>
          <Link to="/services" style={styles.secondaryBtn}>
            <ArrowLeft size={16} /> Roadside Assistance
          </Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '70vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem 1rem',
    backgroundColor: '#F8FAFC',
  },
  card: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '2.5rem 2rem',
    maxWidth: '480px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
  },
  iconCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#FEE2E2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.5rem auto',
  },
  code: {
    fontSize: '2rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.5rem 0',
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#334155',
    margin: '0 0 0.75rem 0',
  },
  desc: {
    fontSize: '0.9rem',
    color: '#64748B',
    lineHeight: '1.5',
    margin: '0 0 2rem 0',
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  primaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    padding: '0.75rem 1.25rem',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '0.9rem',
    textDecoration: 'none',
  },
  secondaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    padding: '0.75rem 1.25rem',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '0.9rem',
    textDecoration: 'none',
  },
};
