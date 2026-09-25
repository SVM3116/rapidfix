/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/DashboardPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the MECHANIC PARTNER SHIFT DASHBOARD & DUTY CONSOLE (Stitch Screen 9).
 * It functions like the Uber Driver / Zomato Delivery Partner operational home,
 * allowing mechanics to control their shift availability, view live earnings,
 * and monitor incoming emergency dispatches.
 *
 * STITCH UX SCREEN 9 SPECIFICATIONS:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Online / Offline Duty Switcher → Sliding toggle with live GPS beacon│
 * │ 2. Today's Performance Metrics   → Completed Jobs, Today's Net Payout  │
 * │ 3. 5-Dimension Trust Score       → Star rating (e.g. 4.92 ★)           │
 * │ 4. Real-Time Radar Scanner       → Radiating circle showing ready state│
 * │ 5. Direct Dispatch Alert Link    → Triggers 30s emergency alert modal  │
 * └────────────────────────────────────────────────────────────────────────┘
 * ============================================================================
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Power, TrendingUp, Clock, Star, Radio, ArrowRight, AlertCircle } from 'lucide-react';

export default function DashboardPage() {
  const [isOnDuty, setIsOnDuty] = useState(true);

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Duty Toggle Pill */}
        <div style={styles.toggleRow}>
          <div style={styles.statusIndicator}>
            <span style={{ ...styles.dot, backgroundColor: isOnDuty ? '#059669' : '#94A3B8' }} />
            <span style={styles.statusText}>{isOnDuty ? 'YOU ARE ONLINE' : 'OFFLINE'}</span>
          </div>
          <button 
            style={{ ...styles.toggleButton, backgroundColor: isOnDuty ? '#059669' : '#64748B' }}
            onClick={() => setIsOnDuty(!isOnDuty)}
          >
            <Power size={16} /> {isOnDuty ? 'Go Offline' : 'Go Online'}
          </button>
        </div>

        <span style={styles.screenBadge}>Stitch Screen 9 • Day 23</span>
        <h1 style={styles.title}>Mechanic Partner Shift Dashboard</h1>
        <p style={styles.subtitle}>
          Real-time availability status, shift metrics, radar discovery, and local demand alerts.
        </p>

        {/* 4-Card Shift Stats Preview */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Today's Payout</p>
            <p style={styles.statVal}>₹1,450</p>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Completed</p>
            <p style={styles.statVal}>4 Jobs</p>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Hours Online</p>
            <p style={styles.statVal}>5.5 hrs</p>
          </div>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>Trust Score</p>
            <p style={{ ...styles.statVal, color: '#059669' }}>4.8 ★</p>
          </div>
        </div>

        {/* Demand Hotspot Banner */}
        <div style={styles.hotspotBanner}>
          <TrendingUp size={18} color="#D97706" />
          <span>High demand hotspot: 5 breakdown requests near Peenya Industrial Area</span>
        </div>

        <div style={styles.actions}>
          <Link to="/mechanic/alert" style={styles.primaryButton}>
            Simulate Incoming Emergency Alert (Screen 10) <ArrowRight size={18} />
          </Link>
          <Link to="/mechanic/earnings" style={styles.secondaryButton}>
            View Earnings Ledger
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
    padding: '2rem',
    maxWidth: '560px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)'
  },
  toggleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.65rem 1rem',
    marginBottom: '1.25rem'
  },
  statusIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  dot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%'
  },
  statusText: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#0F172A'
  },
  toggleButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    border: 'none',
    color: '#FFFFFF',
    fontSize: '0.75rem',
    fontWeight: '600',
    padding: '0.4rem 0.8rem',
    borderRadius: '8px',
    cursor: 'pointer'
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
    marginBottom: '1.25rem',
    lineHeight: '1.5'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '0.75rem',
    marginBottom: '1.25rem'
  },
  statCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '0.75rem 0.5rem',
    textAlign: 'center'
  },
  statLabel: {
    fontSize: '0.65rem',
    fontWeight: '600',
    color: '#64748B',
    margin: '0 0 0.25rem',
    textTransform: 'uppercase'
  },
  statVal: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1.1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0
  },
  hotspotBanner: {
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
    marginBottom: '1.5rem'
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
