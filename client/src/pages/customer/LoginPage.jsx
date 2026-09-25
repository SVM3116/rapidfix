/**
 * ============================================================================
 * FILE: client/src/pages/customer/LoginPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the MOBILE LOGIN & DUAL-ROLE AUTHENTICATION SCREEN (Stitch Screen 1).
 * It provides entry into the RapidFix platform for both vehicle owners (customers)
 * and mechanic partners via Indian (+91) Phone Number OTP verification.
 *
 * STITCH UX SCREEN 1 SPECIFICATIONS:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Dual-Role Pill Switcher → "Vehicle Owner" vs "Mechanic Partner"     │
 * │ 2. Phone Input             → Fixed "+91" prefix with 10-digit validation│
 * │ 3. 6-Digit OTP Box Grid    → Individual auto-advancing numeric inputs  │
 * │ 4. 30s Countdown Timer     → "Resend OTP" button disabled until expiry │
 * │ 5. Trust Badges (Lucide)   → ShieldCheck (Verified), Clock, Wrench     │
 * └────────────────────────────────────────────────────────────────────────┘
 *
 * REAL-WORLD USER FLOW:
 * 1. Driver breaks down on highway → opens RapidFix web/PWA.
 * 2. Enters 10-digit mobile number → clicks "Send Verification Code".
 * 3. Invisible reCAPTCHA runs passively → Google SMS gateway dispatches OTP.
 * 4. Driver enters 6 digits → Client validates with Firebase Phone Auth.
 * 5. Client sends Firebase token to backend POST /api/auth/verify-token.
 * 6. Server issues RapidFix JWT + assigns role profile → redirects to /services.
 * ============================================================================
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Smartphone, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Smartphone size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 1 • Day 19</span>
        <h1 style={styles.title}>Mobile Login & Role Switcher</h1>
        <p style={styles.subtitle}>
          Dual-role entry for Vehicle Owners and Mechanic Partners with Indian (+91) OTP verification.
        </p>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Planned Features:</p>
          <ul style={styles.specList}>
            <li>Dual-role pill switcher (Vehicle Owner vs Mechanic Partner)</li>
            <li>Fixed +91 country prefix with 10-digit mobile input</li>
            <li>6-digit individual auto-advancing OTP boxes</li>
            <li>30-second resend countdown timer with SMS trigger</li>
            <li>Firebase Phone Auth + JWT session persistence</li>
          </ul>
        </div>

        <Link to="/services" style={styles.button}>
          Continue to Breakdown Picker <ArrowRight size={18} />
        </Link>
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
    maxWidth: '460px',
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
  button: {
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
  }
};
