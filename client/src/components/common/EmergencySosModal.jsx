/**
 * ============================================================================
 * FILE: client/src/components/common/EmergencySosModal.jsx
 * ============================================================================
 * 
 * RAPIDFIX 1-TAP EMERGENCY SOS MODAL
 * Provides immediate life-safety & roadside rescue dialers:
 * - NHAI National Highway Helpline (1033)
 * - Police & Medical Emergency (112)
 * - RapidFix 24x7 Control Room (1800-RAPID-FIX)
 * 
 * Can be triggered globally via:
 * window.dispatchEvent(new CustomEvent('open-rapidfix-sos'))
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { PhoneCall, Phone, AlertTriangle, X, ShieldAlert } from 'lucide-react';

export default function EmergencySosModal({ isOpen: propIsOpen, onClose: propOnClose }) {
  const [internalOpen, setInternalOpen] = useState(false);

  useEffect(() => {
    const handleGlobalTrigger = () => setInternalOpen(true);
    window.addEventListener('open-rapidfix-sos', handleGlobalTrigger);
    return () => window.removeEventListener('open-rapidfix-sos', handleGlobalTrigger);
  }, []);

  const isOpen = propIsOpen !== undefined ? propIsOpen : internalOpen;
  const handleClose = () => {
    if (propOnClose) propOnClose();
    setInternalOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={handleClose}>
      <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        
        {/* Close Button */}
        <button onClick={handleClose} style={styles.closeBtn} title="Close SOS Dialog">
          <X size={18} color="#64748B" />
        </button>

        {/* Emergency Beacon Icon */}
        <div style={styles.beaconWrap}>
          <ShieldAlert size={26} color="#DC2626" />
        </div>

        <h3 style={styles.title}>Roadside Emergency Helplines</h3>
        <p style={styles.subtitle}>
          If you are in immediate danger, stranded on an unlit expressway, or facing an accident, connect to authorities instantly.
        </p>

        {/* 3 Direct Emergency Dialers */}
        <div style={styles.actionsList}>
          {/* 1. NHAI 1033 */}
          <a href="tel:1033" style={styles.nhaiBtn}>
            <div style={styles.btnIconWrap}>
              <Phone size={18} color="#FFFFFF" />
            </div>
            <div style={styles.btnTextCol}>
              <span style={styles.btnTitle}>NHAI Highway Patrol (1033)</span>
              <span style={styles.btnSub}>Free National Expressway Towing & Medical</span>
            </div>
          </a>

          {/* 2. Police 112 */}
          <a href="tel:112" style={styles.policeBtn}>
            <div style={styles.btnIconWrap}>
              <AlertTriangle size={18} color="#FFFFFF" />
            </div>
            <div style={styles.btnTextCol}>
              <span style={styles.btnTitle}>Police & Ambulance (112)</span>
              <span style={styles.btnSub}>Immediate Emergency Law Enforcement</span>
            </div>
          </a>

          {/* 3. RapidFix 24x7 Control Room */}
          <a href="tel:180072743349" style={styles.rapidFixBtn}>
            <div style={styles.btnIconWrap}>
              <PhoneCall size={18} color="#FFFFFF" />
            </div>
            <div style={styles.btnTextCol}>
              <span style={styles.btnTitle}>RapidFix Highway Control Room</span>
              <span style={styles.btnSub}>Toll-Free Priority Dispatch: 1800-RAPID-FIX</span>
            </div>
          </a>
        </div>

        <button onClick={handleClose} style={styles.dismissBtn}>
          Back to Safety
        </button>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    zIndex: 9999,
  },
  modalCard: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    padding: '1.5rem',
    maxWidth: '380px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.15)',
    border: '1px solid #E2E8F0',
  },
  closeBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    backgroundColor: '#F1F5F9',
    border: 'none',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  beaconWrap: {
    width: '50px',
    height: '50px',
    margin: '0 auto 0.75rem',
    borderRadius: '50%',
    backgroundColor: '#FEE2E2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.4rem',
  },
  subtitle: {
    fontSize: '0.8rem',
    color: '#64748B',
    lineHeight: 1.45,
    marginBottom: '1.25rem',
  },
  actionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
    marginBottom: '1rem',
  },
  nhaiBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    textDecoration: 'none',
    textAlign: 'left',
    transition: 'transform 0.15s ease',
  },
  policeBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: '#1E293B',
    color: '#FFFFFF',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    textDecoration: 'none',
    textAlign: 'left',
    transition: 'transform 0.15s ease',
  },
  rapidFixBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: '1.5px solid #334155',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    textDecoration: 'none',
    textAlign: 'left',
    transition: 'transform 0.15s ease',
  },
  btnIconWrap: {
    width: '34px',
    height: '34px',
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  btnTextCol: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
  },
  btnTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    lineHeight: 1.2,
  },
  btnSub: {
    fontSize: '0.68rem',
    opacity: 0.9,
    marginTop: '2px',
  },
  dismissBtn: {
    width: '100%',
    padding: '0.65rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    fontSize: '0.82rem',
    fontWeight: '700',
    color: '#64748B',
    cursor: 'pointer',
  },
};
