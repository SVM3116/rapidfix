/**
 * ============================================================================
 * FILE: client/src/components/admin/ReassignDispatchModal.jsx
 * ============================================================================
 * 
 * RAPIDFIX MASTER EMERGENCY REASSIGNMENT & MANUAL OVERRIDE DIALOG
 * 
 * Privileged operational action allowing operations dispatchers to manually
 * reassign an active roadside breakdown to another verified, available partner.
 * ============================================================================
 */

import React, { useState } from 'react';
import {
  X,
  RotateCcw,
  AlertTriangle,
  User,
  Wrench,
  CheckCircle2,
  Car,
  ShieldAlert,
} from 'lucide-react';
import { adminAPI } from '../../services/api';

export default function ReassignDispatchModal({
  incident,
  mechanics = [],
  onClose,
  onReassignedSuccess,
}) {
  const [selectedMechanicId, setSelectedMechanicId] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!incident) return null;

  const currentMechanicId = incident.mechanicId?._id || incident.mechanic?._id;
  const eligibleMechanics = mechanics.filter(
    (m) =>
      (m.verificationStatus === 'approved' || m.isApproved) &&
      !m.isSuspended &&
      m._id !== currentMechanicId
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMechanicId) {
      setErrorMsg('Please select a replacement mechanic partner.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await adminAPI.reassignDispatch(incident._id, {
        targetMechanicId: selectedMechanicId,
        reason: reason.trim() || 'Administrative emergency reassignment',
      });

      if (res && res.success) {
        if (onReassignedSuccess) {
          onReassignedSuccess(res.request || res.data);
        }
        onClose();
      } else {
        throw new Error(res?.message || 'Failed to complete emergency reassignment.');
      }
    } catch (err) {
      console.error('Reassignment error:', err);
      setErrorMsg(
        err.response?.data?.message || err.message || 'Emergency reassignment failed.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const ticketId = incident.serviceNumber || incident._id?.slice(-6).toUpperCase() || 'UNKNOWN';

  return (
    <div style={styles.backdrop} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.iconBox}>
              <RotateCcw size={18} color="#DC2626" />
            </div>
            <div>
              <h3 style={styles.title}>Emergency Reassign Dispatch</h3>
              <span style={styles.subtitle}>Incident #{ticketId} • Manual Administrative Override</span>
            </div>
          </div>
          <button type="button" onClick={onClose} style={styles.closeBtn}>
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={styles.body}>
          {/* Warning Banner */}
          <div style={styles.warningBanner}>
            <AlertTriangle size={16} color="#DC2626" style={{ flexShrink: 0 }} />
            <span>
              This will atomically reassign the dispatch, alert the new mechanic partner,
              and notify the previous technician and customer in real-time.
            </span>
          </div>

          {/* Current Assignment Summary */}
          <div style={styles.currentSummary}>
            <div style={styles.summaryItem}>
              <span style={styles.summaryLabel}>Customer:</span>
              <strong style={styles.summaryVal}>
                {incident.userId?.name || incident.user?.name || 'Verified Customer'}
              </strong>
            </div>
            <div style={styles.summaryItem}>
              <span style={styles.summaryLabel}>Issue:</span>
              <strong style={styles.summaryVal}>
                {incident.issueType?.replace('_', ' ')}
              </strong>
            </div>
            <div style={styles.summaryItem}>
              <span style={styles.summaryLabel}>Current Mechanic:</span>
              <strong style={styles.summaryVal}>
                {incident.mechanicId?.name || incident.mechanic?.name || 'Unassigned'}
              </strong>
            </div>
          </div>

          {/* Target Mechanic Selector */}
          <div style={styles.formGroup}>
            <label style={styles.formLabel}>
              Select Replacement Partner <span style={{ color: '#DC2626' }}>*</span>
            </label>
            {eligibleMechanics.length > 0 ? (
              <select
                value={selectedMechanicId}
                onChange={(e) => setSelectedMechanicId(e.target.value)}
                style={styles.selectInput}
                required
              >
                <option value="">-- Choose verified partner from active fleet --</option>
                {eligibleMechanics.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.workshopName || m.shopName || 'Mobile Unit'}) — {m.isOnline ? '🟢 Online' : '⚪ Offline'} [{m.ownVehicleTypes || 'Bike'}]
                  </option>
                ))}
              </select>
            ) : (
              <div style={styles.noMechanicsText}>
                No alternative verified mechanics found in current fleet roster.
              </div>
            )}
          </div>

          {/* Reason Input */}
          <div style={styles.formGroup}>
            <label style={styles.formLabel}>
              Operational Reason for Override <span style={{ color: '#64748B' }}>(Audit Log)</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Previous partner vehicle tyre puncture, Customer requested faster arrival, or GPS stale."
              style={styles.textareaInput}
              rows={3}
            />
          </div>

          {errorMsg && (
            <div style={styles.errorBanner}>
              <ShieldAlert size={15} color="#DC2626" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div style={styles.footer}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={styles.cancelBtn}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedMechanicId}
              style={{
                ...styles.submitBtn,
                opacity: isSubmitting || !selectedMechanicId ? 0.6 : 1,
              }}
            >
              <RotateCcw size={14} />
              <span>{isSubmitting ? 'Reassigning...' : 'Confirm Reassignment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    backdropFilter: 'blur(3px)',
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
  },
  modal: {
    width: '500px',
    maxWidth: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    boxShadow: '0 20px 40px rgba(15, 23, 42, 0.25)',
    overflow: 'hidden',
  },
  header: {
    padding: '1.25rem 1.5rem',
    borderBottom: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
  },
  iconBox: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#FEF2F2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.72rem',
    color: '#64748B',
  },
  closeBtn: {
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748B',
    cursor: 'pointer',
    padding: '0.25rem',
  },
  body: {
    padding: '1.25rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  warningBanner: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.5rem',
    padding: '0.75rem 0.85rem',
    borderRadius: '10px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FEE2E2',
    color: '#DC2626',
    fontSize: '0.74rem',
    lineHeight: 1.4,
  },
  currentSummary: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.5rem',
    padding: '0.75rem',
    borderRadius: '10px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
  },
  summaryItem: {
    display: 'flex',
    flexDirection: 'column',
  },
  summaryLabel: {
    fontSize: '0.65rem',
    color: '#64748B',
  },
  summaryVal: {
    fontSize: '0.78rem',
    color: '#0F172A',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  formLabel: {
    fontSize: '0.76rem',
    fontWeight: '700',
    color: '#334155',
  },
  selectInput: {
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    fontSize: '0.82rem',
    outline: 'none',
  },
  textareaInput: {
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    fontSize: '0.80rem',
    fontFamily: 'inherit',
    outline: 'none',
    resize: 'vertical',
  },
  noMechanicsText: {
    padding: '0.65rem',
    borderRadius: '8px',
    backgroundColor: '#FFFBEB',
    border: '1px solid #FEF3C7',
    color: '#B45309',
    fontSize: '0.76rem',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.65rem',
    borderRadius: '8px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FEE2E2',
    color: '#DC2626',
    fontSize: '0.76rem',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '0.65rem',
    marginTop: '0.5rem',
  },
  cancelBtn: {
    padding: '0.6rem 1rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#475569',
    fontSize: '0.80rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  submitBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.6rem 1.25rem',
    borderRadius: '8px',
    border: '1px solid #DC2626',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    fontSize: '0.80rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
};

