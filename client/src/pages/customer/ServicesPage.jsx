/**
 * ============================================================================
 * FILE: client/src/pages/customer/ServicesPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the BREAKDOWN ISSUE PICKER & RATE CARD SCREEN (Stitch Screen 2).
 * When a driver experiences vehicle trouble roadside, this screen presents
 * standardized breakdown categories with transparent upfront pricing,
 * eliminating roadside extortion and price-gouging.
 *
 * STITCH UX SCREEN 2 SPECIFICATIONS:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. 6-Tile Emergency Grid   → Puncture, Battery, Towing, Engine,        │
 * │                               Lockout, Fuel delivery                   │
 * │ 2. EV Quick Assistance Chip→ Fast mobile power delivery for stranded EV│
 * │ 3. Upfront Pricing Pills   → Fixed base charges (₹250 - ₹1,200)        │
 * │ 4. Vehicle Type Selector   → 2-Wheeler / 4-Wheeler (Hatchback/SUV)     │
 * │ 5. Direct 1-Tap SOS Button → Instant dispatch for highway breakdowns   │
 * └────────────────────────────────────────────────────────────────────────┘
 * ============================================================================
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Zap, AlertTriangle, ArrowRight, ShieldAlert } from 'lucide-react';

export default function ServicesPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Wrench size={32} color="#EA580C" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 2 • Day 21</span>
        <h1 style={styles.title}>Breakdown Issue Picker & Rate Card</h1>
        <p style={styles.subtitle}>
          6-tile roadside emergency rate card with upfront pricing + EV breakdown assistance.
        </p>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Services Catalog (Upfront Pricing):</p>
          <ul style={styles.specList}>
            <li>Flat Tyre Assistance (₹250 base)</li>
            <li>Battery Jumpstart (₹350 base)</li>
            <li>On-Demand Fuel Delivery (₹300 base)</li>
            <li>Towing Service (₹1200 base)</li>
            <li>Engine Overheating / Mechanical (₹700 base)</li>
            <li>Key Lockout Assistance (₹400 base)</li>
            <li><strong>Enhancement:</strong> EV Mobile DC Boost & Flatbed Tow with Wheel Dollies</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to="/request/confirm" style={styles.primaryButton}>
            Select Issue & Confirm <ArrowRight size={18} />
          </Link>
          <Link to="/" style={styles.secondaryButton}>
            Back to Login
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
    backgroundColor: '#FFF7ED',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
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
