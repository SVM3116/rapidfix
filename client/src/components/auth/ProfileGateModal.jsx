/**
 * ============================================================================
 * FILE: client/src/components/auth/ProfileGateModal.jsx
 * ============================================================================
 * 
 * CUSTOMER PROFILE GATE (FIRST-TIME USER ONBOARDING)
 * Intercepts new users lacking name or email post-OTP verification.
 * 
 * DESIGN: EXACT MATCH WITH RAPIDFIX LOGIN & MASTER DESIGN SYSTEM
 * Uses atomic <Button />, <Input />, and <Badge /> components.
 * ============================================================================
 */

import React, { useState } from 'react';
import { User, Mail, ShieldCheck, ArrowRight, X, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Badge from '../ui/Badge';

export default function ProfileGateModal({ isOpen, onClose }) {
  const { user, updateUserProfile } = useAuth();
  const [name, setName] = useState(user?.name && user.name !== 'Vehicle Owner' ? user.name : '');
  const [email, setEmail] = useState(user?.email || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name so our mechanic can verify you.');
      return;
    }

    if (email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        setError('Please enter a valid email address for insurance receipts.');
        return;
      }
    }

    setLoading(true);
    setError('');

    const res = await updateUserProfile({
      name: name.trim(),
      email: email.trim(),
    });

    setLoading(false);

    if (res.success) {
      if (onClose) onClose();
    } else {
      setError(res.message || 'Failed to update profile. Please try again.');
    }
  };

  return (
    <div className="rf-modal-overlay">
      <div 
        className="rf-modal-card" 
        role="dialog" 
        aria-modal="true"
        style={styles.modalCard}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={styles.closeBtn}
          aria-label="Dismiss modal"
        >
          <X size={18} color="var(--slate-500)" />
        </button>

        {/* Modal Header */}
        <div style={styles.header}>
          <div style={styles.logoBadge}>
            <img src="/rapidfix_logo.png" alt="RapidFix" style={styles.logoImg} />
          </div>

          <Badge variant="warning" icon={ShieldCheck} size="sm">
            10-Second Roadside Onboarding
          </Badge>

          <h2 style={styles.title}>
            Complete Your Profile
          </h2>
          <p style={styles.subtitle}>
            Help responding technicians identify your vehicle roadside & receive statutory GST invoices for insurance claims.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={styles.formBody}>
          {error && (
            <div style={styles.errorAlert}>
              <AlertCircle size={16} color="var(--red-600)" style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <Input
            label="Full Name"
            required
            icon={User}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Manoj Kumar V."
            helperText="Mechanic verifies this name upon roadside arrival."
          />

          <Input
            label="Email Address (Recommended)"
            icon={Mail}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. manoj.kumar@rapidfix.in"
            helperText="Required for official GST invoice and motor insurance reimbursement."
          />

          <div style={styles.buttonStack}>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              icon={ArrowRight}
              iconPosition="right"
              onClick={handleSubmit}
            >
              Save & Continue
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="md"
              fullWidth
              onClick={onClose}
            >
              Remind Me Later
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-2xl)',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--shadow-modal)',
    padding: '32px 28px 24px 28px',
    position: 'relative',
    maxWidth: '440px',
    boxSizing: 'border-box',
  },
  closeBtn: {
    position: 'absolute',
    top: '16px',
    right: '16px',
    background: 'var(--slate-100)',
    border: 'none',
    borderRadius: '50%',
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  header: {
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px',
  },
  logoBadge: {
    width: '52px',
    height: '52px',
    borderRadius: '16px',
    backgroundColor: '#101A25',
    border: '1px solid rgba(15, 23, 42, 0.12)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '4px',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
    overflow: 'hidden',
  },
  logoImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  title: {
    fontFamily: 'var(--font-heading)',
    fontSize: '20px',
    fontWeight: 800,
    color: 'var(--slate-900)',
    margin: 0,
    letterSpacing: '-0.02em',
  },
  subtitle: {
    fontFamily: 'var(--font-body)',
    fontSize: '13px',
    color: 'var(--slate-500)',
    lineHeight: '1.45',
    margin: 0,
    maxWidth: '340px',
  },
  formBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    marginTop: '12px',
  },
  errorAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 14px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: 'var(--radius-md)',
    color: '#991B1B',
    fontSize: '13px',
  },
  buttonStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    marginTop: '6px',
  }
};
