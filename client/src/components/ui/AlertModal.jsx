/**
 * ============================================================================
 * FILE: client/src/components/ui/AlertModal.jsx
 * ============================================================================
 *
 * Universal RapidFix Design System Alert & Warning Popup Modal.
 * Standardized across Day 24, Day 25, and Day 26 platforms.
 *
 * DESIGN PRINCIPLES:
 * 1. Simple, concise, human-friendly messages (NO dense legalistic texts).
 * 2. Visual Hierarchy:
 *    - Amber: Attention Needed (Missing required fields, validation warnings)
 *    - Crimson: Action Required (API errors, duplicate plate, network failure)
 *    - Blue: Notice / Information
 *    - Green: Operation Successful
 * 3. Smart Focus: If `fieldId` is provided, clicking "Fix This Field" smoothly
 *    scrolls to the input, applies focus, and pulses a highlight halo.
 * 4. Only Lucide React SVG icons (AlertTriangle, AlertCircle, Info, CheckCircle2).
 * ============================================================================
 */

import React, { useEffect } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  X,
  ChevronRight,
} from 'lucide-react';

/**
 * AlertModal Component
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether modal is visible
 * @param {Function} props.onClose - Dismiss handler
 * @param {'warning' | 'error' | 'info' | 'success'} [props.type='warning'] - Alert severity
 * @param {string} props.title - Concise alert title
 * @param {string} props.message - Short, professional explanation (1-2 sentences)
 * @param {string} [props.fieldId] - Target element ID to auto-focus on close
 * @param {string} [props.confirmText] - Button label override
 * @param {Function} [props.onConfirm] - Custom confirm callback
 */
export default function AlertModal({
  isOpen,
  onClose,
  type = 'warning',
  title,
  message,
  fieldId = null,
  confirmText,
  onConfirm,
}) {
  // Listen for Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && isOpen) {
        handleAction();
      }
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAction = () => {
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
    if (typeof onClose === 'function') {
      onClose();
    }

    // Auto-focus target field if specified
    if (fieldId) {
      setTimeout(() => {
        const el = document.getElementById(fieldId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
          el.style.transition = 'box-shadow 0.3s ease, border-color 0.3s ease';
          el.style.borderColor = '#EAB308';
          el.style.boxShadow = '0 0 0 4px rgba(234, 179, 8, 0.25)';
          setTimeout(() => {
            el.style.borderColor = '';
            el.style.boxShadow = '';
          }, 2200);
        }
      }, 100);
    }
  };

  // Color & Icon mapping based on Alert Type
  const themeConfig = {
    warning: {
      icon: <AlertTriangle size={28} color="#D97706" />,
      iconBg: '#FEF3C7',
      iconBorder: '#FDE68A',
      badgeBg: '#FEF3C7',
      badgeColor: '#92400E',
      badgeText: 'ATTENTION NEEDED',
      btnBg: '#0F172A',
    },
    error: {
      icon: <AlertCircle size={28} color="#DC2626" />,
      iconBg: '#FEE2E2',
      iconBorder: '#FECACA',
      badgeBg: '#FEE2E2',
      badgeColor: '#991B1B',
      badgeText: 'ACTION REQUIRED',
      btnBg: '#DC2626',
    },
    info: {
      icon: <Info size={28} color="#0284C7" />,
      iconBg: '#E0F2FE',
      iconBorder: '#BAE6FD',
      badgeBg: '#E0F2FE',
      badgeColor: '#0369A1',
      badgeText: 'INFORMATION',
      btnBg: '#0F172A',
    },
    success: {
      icon: <CheckCircle2 size={28} color="#16A34A" />,
      iconBg: '#DCFCE7',
      iconBorder: '#BBF7D0',
      badgeBg: '#DCFCE7',
      badgeColor: '#166534',
      badgeText: 'SUCCESS',
      btnBg: '#16A34A',
    },
  };

  const currentTheme = themeConfig[type] || themeConfig.warning;
  const buttonLabel = confirmText || (fieldId ? 'Fix This Field' : 'OK, Understood');

  return (
    <div
      style={styles.backdrop}
      onClick={handleAction}
      role="presentation"
    >
      <div
        style={styles.modalCard}
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="alert-modal-title"
        aria-describedby="alert-modal-desc"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleAction}
          style={styles.closeBtn}
          title="Dismiss Alert"
          aria-label="Close"
        >
          <X size={18} color="#64748B" />
        </button>

        {/* Circular Severity Icon */}
        <div
          style={{
            ...styles.iconCircle,
            backgroundColor: currentTheme.iconBg,
            border: `1px solid ${currentTheme.iconBorder}`,
          }}
        >
          {currentTheme.icon}
        </div>

        {/* Pill Badge */}
        <span
          style={{
            ...styles.badge,
            backgroundColor: currentTheme.badgeBg,
            color: currentTheme.badgeColor,
          }}
        >
          {currentTheme.badgeText}
        </span>

        {/* Title */}
        <h3 id="alert-modal-title" style={styles.title}>
          {title || 'Notice'}
        </h3>

        {/* Message */}
        <p id="alert-modal-desc" style={styles.message}>
          {message}
        </p>

        {/* Action Button */}
        <button
          type="button"
          onClick={handleAction}
          style={{
            ...styles.primaryBtn,
            backgroundColor: currentTheme.btnBg,
          }}
          autoFocus
        >
          <span>{buttonLabel}</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    zIndex: 999999,
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    maxWidth: '420px',
    width: '100%',
    padding: '2rem 1.75rem',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    position: 'relative',
    boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
    boxSizing: 'border-box',
    animation: 'popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
  },
  closeBtn: {
    position: 'absolute',
    top: '1rem',
    right: '1rem',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '0.25rem',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem',
  },
  badge: {
    fontSize: '0.72rem',
    fontWeight: '800',
    letterSpacing: '0.06em',
    padding: '0.25rem 0.65rem',
    borderRadius: '999px',
    marginBottom: '0.75rem',
  },
  title: {
    fontSize: '1.2rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.5rem 0',
  },
  message: {
    fontSize: '0.9rem',
    color: '#475569',
    lineHeight: '1.5',
    margin: '0 0 1.5rem 0',
    maxWidth: '350px',
  },
  primaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '0.75rem 1.5rem',
    fontSize: '0.9rem',
    fontWeight: '700',
    cursor: 'pointer',
    width: '100%',
    boxShadow: '0 2px 4px rgba(15, 23, 42, 0.1)',
  },
};
