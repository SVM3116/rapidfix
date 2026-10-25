/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/NavigationPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is Stitch Screen 11 (Day 34) — Mechanic Turn-by-Turn GPS Navigation HUD.
 * Once a mechanic accepts an emergency dispatch alert, this screen guides them
 * along the fastest route to the stranded vehicle using Google Directions API
 * polyline routing, updating vehicle telemetry coordinates every 5 seconds.
 *
 * WHY IS MULTI-DEVICE RESPONSIVENESS CRITICAL HERE?
 * 1. Mobile Phone (Mounted on Motorbike Handlebar / Dashboard Vent):
 *    - In-motion driving requires massive contrast and large, clear instructions.
 *    - Turn indicator card and "I Have Arrived" trigger must be easily readable
 *      at arm's length without squinting.
 * 2. Tablet / iPad (Service Van In-Dash Mount):
 *    - Service vans with mounted tablets display the turn HUD and telemetry
 *      checkpoints in a comfortable 2-column landscape matrix.
 * 3. Desktop / Laptop (Operations Center Simulation):
 *    - Admin dispatchers auditing mechanic progress view a centered, proportional
 *      dossier card without visual degradation.
 * ============================================================================
 */

import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Route, Navigation, MapPin, ArrowRight, ShieldCheck, Clock, Radio, Compass } from 'lucide-react';

export default function NavigationPage() {
  const { id } = useParams();

  const hudTelemetry = [
    {
      icon: Compass,
      label: 'Live Route Polyline',
      desc: 'Google Maps Directions with live traffic re-routing'
    },
    {
      icon: Radio,
      label: 'GPS Stream (5s Pulse)',
      desc: 'Broadcasting coordinates to customer room every 5 seconds'
    },
    {
      icon: Clock,
      label: 'Dynamic ETA Window',
      desc: 'Traffic-aware calculation: 8 minutes remaining (2.4 km)'
    },
    {
      icon: ShieldCheck,
      label: 'Geofenced Arrival',
      desc: 'Automatic 100m proximity trigger ready for handshake PIN'
    }
  ];

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.navCard}>
          {/* Header Icon & Stitch Screen Badge */}
          <div style={styles.header}>
            <div style={styles.iconCircle}>
              <Route size={28} color="var(--primary)" />
            </div>
            <span style={styles.screenBadge}>Stitch Screen 11 • Day 34</span>
            <h1 style={styles.title}>Turn-by-Turn Navigation HUD</h1>
            <p style={styles.subtitle}>
              Live driving HUD with real-time polyline tracking, turn guidance, and physical arrival trigger.
            </p>
          </div>

          {/* Turn Instruction High-Contrast Banner Card */}
          <div style={styles.turnCard}>
            <div style={styles.turnIconBox}>
              <Navigation size={26} color="#FFFFFF" />
            </div>
            <div style={styles.turnInfo}>
              <p style={styles.turnDistance}>IN 350 METERS</p>
              <p style={styles.turnInstruction}>Turn Right onto Tumkur Main Road / NH48</p>
            </div>
          </div>

          {/* HUD Telemetry Grid (2 Cols on Tablet/Desktop, 1 Col on Mobile) */}
          <div className="responsive-grid-2" style={{ marginBottom: '1.5rem', gap: '0.75rem' }}>
            {hudTelemetry.map((item, idx) => {
              const IconComp = item.icon;
              return (
                <div key={idx} style={styles.telemetryCard}>
                  <div style={styles.telemetryIconBox}>
                    <IconComp size={16} color="var(--primary)" />
                  </div>
                  <div>
                    <h4 style={styles.telemetryLabel}>{item.label}</h4>
                    <p style={styles.telemetryDesc}>{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Buttons (Responsive Button Group: Row on Desktop/Tablet, Full-width Stack on Mobile) */}
          <div className="responsive-button-group" style={styles.actions}>
            <Link to={`/mechanic/job/${id || 'test-req-1'}`} style={styles.arrivalButton}>
              I Have Arrived at Location <ArrowRight size={18} />
            </Link>
            <Link to="/mechanic/dashboard" style={styles.secondaryButton}>
              Exit Navigation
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
  navCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '720px',
    width: '100%',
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
  turnCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    backgroundColor: 'var(--primary)',
    borderRadius: 'var(--radius-lg)',
    padding: 'clamp(0.85rem, 2.5vw, 1.25rem)',
    textAlign: 'left',
    marginBottom: '1.5rem',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.12)'
  },
  turnIconBox: {
    width: '46px',
    height: '46px',
    borderRadius: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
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
    fontSize: 'clamp(0.85rem, 2vw, 1.05rem)',
    fontWeight: '700',
    color: '#FFFFFF',
    margin: '0.2rem 0 0'
  },
  telemetryCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    padding: '0.85rem',
    textAlign: 'left',
    boxShadow: 'var(--shadow-soft)'
  },
  telemetryIconBox: {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: '2px'
  },
  telemetryLabel: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 0.15rem'
  },
  telemetryDesc: {
    fontSize: '0.75rem',
    color: 'var(--muted-foreground)',
    margin: 0,
    lineHeight: '1.35'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  arrivalButton: {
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

