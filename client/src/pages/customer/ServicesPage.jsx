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
    <div className="responsive-page-centered">
      <div className="responsive-card" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <Wrench size={32} color="#EA580C" />
          </div>
          <span style={styles.screenBadge}>Stitch Screen 2 • Day 21</span>
          <h1 style={styles.title}>Breakdown Issue Picker & Rate Card</h1>
          <p style={styles.subtitle}>
            Standardized roadside emergency rate card with 100% upfront pricing and EV rescue assistance.
          </p>
        </div>

        {/* 6-Tile Emergency Services Responsive Grid */}
        <div className="responsive-grid-3" style={{ marginBottom: '1.5rem' }}>
          <div style={styles.serviceTile}>
            <div style={styles.tileHeader}>
              <span style={styles.tileTitle}>Flat Tyre / Puncture</span>
              <span style={styles.pricePill}>₹250</span>
            </div>
            <p style={styles.tileDesc}>Tubeless puncture repair, wheel swap, or spare tyre fitting roadside</p>
          </div>

          <div style={styles.serviceTile}>
            <div style={styles.tileHeader}>
              <span style={styles.tileTitle}>Battery Jumpstart</span>
              <span style={styles.pricePill}>₹350</span>
            </div>
            <p style={styles.tileDesc}>Heavy-duty 12V/24V booster jumpstart with alternator health check</p>
          </div>

          <div style={styles.serviceTile}>
            <div style={styles.tileHeader}>
              <span style={styles.tileTitle}>On-Demand Fuel</span>
              <span style={styles.pricePill}>₹300</span>
            </div>
            <p style={styles.tileDesc}>Emergency 5-litre petrol or diesel canister delivered to your highway spot</p>
          </div>

          <div style={styles.serviceTile}>
            <div style={styles.tileHeader}>
              <span style={styles.tileTitle}>Towing & Flatbed</span>
              <span style={styles.pricePill}>₹1,200</span>
            </div>
            <p style={styles.tileDesc}>Hydraulic flatbed rollback tow truck with wheel dollies</p>
          </div>

          <div style={styles.serviceTile}>
            <div style={styles.tileHeader}>
              <span style={styles.tileTitle}>Engine Mechanical</span>
              <span style={styles.pricePill}>₹700</span>
            </div>
            <p style={styles.tileDesc}>Overheating, clutch wire snap, belt failure, or coolant leakage triage</p>
          </div>

          <div style={styles.serviceTile}>
            <div style={styles.tileHeader}>
              <span style={styles.tileTitle}>EV Quick Boost</span>
              <span style={{ ...styles.pricePill, backgroundColor: '#EFF6FF', color: '#1D4ED8' }}>₹450</span>
            </div>
            <p style={styles.tileDesc}>Mobile DC fast booster to deliver 15 km emergency range to nearest charger</p>
          </div>
        </div>

        <div className="responsive-button-group" style={{ justifyContent: 'center' }}>
          <Link to="/request/confirm" style={styles.primaryButton}>
            Select Issue & Confirm Breakdown <ArrowRight size={18} />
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
  card: {
    maxWidth: '920px',
    width: '100%',
    padding: 'clamp(1.25rem, 3vw, 2.5rem)',
    boxSizing: 'border-box'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.5rem'
  },
  iconCircle: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: '#FFF7ED',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#EA580C',
    backgroundColor: '#FFF7ED',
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
  serviceTile: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    padding: '1rem',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  tileHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem'
  },
  tileTitle: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#0F172A'
  },
  pricePill: {
    fontSize: '0.75rem',
    fontWeight: '800',
    color: '#C2410C',
    backgroundColor: '#FFF7ED',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px'
  },
  tileDesc: {
    fontSize: '0.8rem',
    color: '#64748B',
    lineHeight: '1.4',
    margin: 0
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
