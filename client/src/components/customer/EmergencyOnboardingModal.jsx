/**
 * ============================================================================
 * FILE: client/src/components/customer/EmergencyOnboardingModal.jsx
 * ============================================================================
 * 
 * RAPIDFIX OPTIONAL EMERGENCY ONBOARDING PROMPT (Sprint 5 — Day 41+)
 * 
 * Non-blocking, optional post-login prompt asking customers to set up
 * their personal emergency contacts.
 * 
 * CORE UX & COMPLIANCE RULES:
 * 1. Non-blocking: Dismissing with "Skip for now" immediately closes without impeding app usage.
 * 2. Backend preference persistence: Calls authAPI.skipEmergencyOnboarding() so the user is never repeatedly bothered.
 * 3. Transparency: Explicitly explains that SOS prepares a native SMS that the customer reviews and sends themselves.
 * 4. Zero emojis: Strict Lucide React icons only.
 * ============================================================================
 */

import React, { useState } from 'react';
import {
  ShieldAlert,
  Users,
  MessageSquare,
  ArrowRight,
  X,
} from 'lucide-react';
import { authAPI } from '../../services/api';
import Button from '../ui/Button';

export default function EmergencyOnboardingModal({ isOpen, onOpenSetup, onDismiss }) {
  const [isSkipping, setIsSkipping] = useState(false);

  if (!isOpen) return null;

  const handleSkip = async () => {
    setIsSkipping(true);
    try {
      await authAPI.skipEmergencyOnboarding();
    } catch (err) {
      console.warn('[EmergencyOnboardingModal] Failed to persist skip preference to backend:', err);
    } finally {
      setIsSkipping(false);
      onDismiss();
    }
  };

  return (
    <div style={styles.overlay} onClick={onDismiss} role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div style={styles.card} onClick={(e) => e.stopPropagation()}>
        
        {/* Close Button */}
        <button onClick={onDismiss} style={styles.closeBtn} aria-label="Dismiss Emergency Contacts Setup">
          <X size={17} color="#64748B" />
        </button>

        {/* Top Badge Icon */}
        <div style={styles.iconCircle}>
          <ShieldAlert size={28} color="#0F172A" />
        </div>

        {/* Title & Subtitle */}
        <h3 id="onboarding-title" style={styles.title}>
          Set Up Your Emergency Contacts
        </h3>
        <p style={styles.subtitle}>
          Save up to 2 trusted family members or friends. In a roadside breakdown, you can reach them in a single tap.
        </p>

        {/* Highlights List */}
        <div style={styles.featuresList}>
          <div style={styles.featureItem}>
            <div style={styles.featureIconWrap}>
              <Users size={16} color="#0F172A" />
            </div>
            <div style={styles.featureTextCol}>
              <span style={styles.featureHeading}>Maximum 2 Trusted Contacts</span>
              <span style={styles.featureDesc}>Add your spouse, parent, sibling, or close friend with their mobile number.</span>
            </div>
          </div>

          <div style={styles.featureItem}>
            <div style={styles.featureIconWrap}>
              <MessageSquare size={16} color="#0F172A" />
            </div>
            <div style={styles.featureTextCol}>
              <span style={styles.featureHeading}>1-Tap Pre-Filled Distress SMS</span>
              <span style={styles.featureDesc}>
                Prepares a native SMS with your exact GPS coordinates and breakdown spot. You review and press Send on your phone.
              </span>
            </div>
          </div>
        </div>

        {/* Transparency Alert Box */}
        <div style={styles.transparencyBox}>
          <span style={styles.transparencyText}>
            No OTP verification is required. Messages are never sent automatically without your explicit manual review.
          </span>
        </div>

        {/* Action Buttons via RapidFix Design System Button */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '1.25rem' }}>
          <Button
            type="button"
            variant="primary"
            size="md"
            fullWidth
            onClick={onOpenSetup}
            icon={ArrowRight}
            iconPosition="right"
          >
            Set Up Emergency Contacts
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="md"
            fullWidth
            onClick={handleSkip}
            loading={isSkipping}
            disabled={isSkipping}
          >
            Skip for now
          </Button>
        </div>

      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    backdropFilter: 'blur(5px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.75rem',
    zIndex: 9998,
  },
  card: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    padding: '1.5rem',
    maxWidth: '400px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)',
    fontFamily: 'var(--font-body, -apple-system, BlinkMacSystemFont, sans-serif)',
  },
  closeBtn: {
    position: 'absolute',
    top: '1rem',
    right: '1rem',
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  iconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '28px',
    backgroundColor: '#EFF6FF',
    border: '1.5px solid #DBEAFE',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem',
  },
  title: {
    margin: '0 0 0.4rem',
    fontSize: '1.05rem',
    fontWeight: 800,
    color: '#0F172A',
  },
  subtitle: {
    margin: '0 0 1.25rem',
    fontSize: '0.775rem',
    color: '#64748B',
    lineHeight: 1.45,
  },
  featuresList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
    textAlign: 'left',
    marginBottom: '1.25rem',
  },
  featureItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
  },
  featureIconWrap: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: '2px',
  },
  featureTextCol: {
    display: 'flex',
    flexDirection: 'column',
  },
  featureHeading: {
    fontSize: '0.775rem',
    fontWeight: 700,
    color: '#0F172A',
  },
  featureDesc: {
    fontSize: '0.7rem',
    color: '#64748B',
    lineHeight: 1.35,
    marginTop: '1px',
  },
  transparencyBox: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '8px',
    padding: '0.55rem 0.75rem',
    marginBottom: '1.25rem',
    textAlign: 'left',
  },
  transparencyText: {
    fontSize: '0.675rem',
    color: '#475569',
    lineHeight: 1.35,
  },
  actionsCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  setupBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.45rem',
    width: '100%',
    padding: '0.7rem',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontWeight: 700,
    fontSize: '0.825rem',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
  skipBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
    width: '100%',
    padding: '0.6rem',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontWeight: 600,
    fontSize: '0.775rem',
    cursor: 'pointer',
  },
};

