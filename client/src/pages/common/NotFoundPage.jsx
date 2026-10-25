/**
 * ============================================================================
 * FILE: client/src/pages/common/NotFoundPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is the 404 Roadside Route Not Found screen for RapidFix.
 * When a customer, mechanic, or administrator navigates to an invalid route,
 * this fallback screen prevents dead-ends and provides instant one-tap recovery
 * to the home role switcher or mechanic portal.
 *
 * WHY IS MULTI-DEVICE RESPONSIVENESS CRITICAL HERE?
 * 1. Mobile Phone (Touch Friendly):
 *    - Drivers stranded on highways encounter 404s due to expired links or SMS taps.
 *    - Full-width touch buttons ensure quick navigation back to safety.
 * 2. Tablet / Desktop:
 *    - Centered card with clean typography, balanced spacing, and zero layout shift.
 * ============================================================================
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ArrowLeft, Home, Wrench } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.card}>
          <div style={styles.iconCircle}>
            <HelpCircle size={32} color="var(--primary)" />
          </div>
          <span style={styles.screenBadge}>Route Not Found</span>
          <h1 style={styles.title}>404 — Highway Dead End</h1>
          <p style={styles.subtitle}>
            The roadside assistance page you requested does not exist, has expired,
            or has been relocated by the dispatch gateway.
          </p>

          <div className="responsive-button-group" style={styles.actions}>
            <Link to="/" style={styles.primaryButton}>
              <Home size={18} /> Return to Home
            </Link>
            <Link to="/mechanic/dashboard" style={styles.secondaryButton}>
              <Wrench size={16} /> Mechanic Portal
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
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: 'clamp(1.5rem, 4vw, 2.5rem)',
    maxWidth: '520px',
    width: '100%',
    textAlign: 'center',
    boxShadow: 'var(--shadow-soft)'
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
    marginBottom: '0.75rem'
  },
  title: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 'clamp(1.35rem, 2.5vw, 1.75rem)',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: 'clamp(0.825rem, 1.8vw, 0.9rem)',
    color: 'var(--muted-foreground)',
    marginBottom: '1.5rem',
    lineHeight: '1.5'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  primaryButton: {
    flex: 1.2,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: 'var(--radius-md)',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.12)'
  },
  secondaryButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border)',
    color: 'var(--muted-foreground)',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: 'var(--radius-md)',
    textDecoration: 'none'
  }
};

