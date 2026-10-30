/**
 * ============================================================================
 * FILE: client/src/components/customer/EmergencyContactsModal.jsx
 * ============================================================================
 * 
 * RAPIDFIX PERSONAL EMERGENCY CONTACTS MANAGER (Sprint 5 — Day 41+)
 * 
 * CORE PRODUCT RULES:
 * 1. Maximum 2 contacts per customer.
 * 2. Slot tracker: "0 of 2", "1 of 2", or "2 of 2 (Maximum reached)".
 * 3. 10-digit Indian mobile validation with +91 country code normalization.
 * 4. Duplicate phone rejection across slots.
 * 5. Automatic Primary designation for 1st contact; survivor auto-promoted on deletion.
 * 6. Explicit disclosure: No OTP verification is performed; SMS requires manual sending.
 * 7. Offline resilience via user-scoped IndexedDB cache.
 * 8. Strict Lucide React icons ONLY (Zero emojis / unicode symbols).
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  Star,
  Trash2,
  Edit2,
  X,
  CheckCircle2,
  AlertCircle,
  Phone,
  LifeBuoy,
  Loader2,
  ShieldAlert,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import {
  savePersonalEmergencyContactsCache,
  getPersonalEmergencyContactsCache,
} from '../../services/offline';
import CustomSelect from '../ui/CustomSelect';
import Input from '../ui/Input';
import Button from '../ui/Button';
import AlertModal from '../ui/AlertModal';

const RELATIONSHIP_OPTIONS = [
  { value: 'spouse', label: 'Spouse' },
  { value: 'parent', label: 'Parent' },
  { value: 'sibling', label: 'Sibling' },
  { value: 'child', label: 'Child' },
  { value: 'friend', label: 'Friend' },
  { value: 'relative', label: 'Relative' },
  { value: 'colleague', label: 'Colleague' },
  { value: 'other', label: 'Other' },
];

export default function EmergencyContactsModal({ isOpen, onClose, onContactsUpdated }) {
  const { user } = useAuth();

  const [contacts, setContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState(null);
  const [successBanner, setSuccessBanner] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form view mode: null (list view) | 'add' | 'edit'
  const [formMode, setFormMode] = useState(null);
  const [editingContactId, setEditingContactId] = useState(null);

  // Form inputs
  const [formName, setFormName] = useState('');
  const [formRelationship, setFormRelationship] = useState('relative');
  const [formPhone, setFormPhone] = useState('');
  const [formError, setFormError] = useState(null);

  // Delete confirmation state: contactId | null
  const [deletingContactId, setDeletingContactId] = useState(null);

  // Friendly Alert / Warning Modal state (RapidFix Master Design System)
  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    fieldId: null,
    type: 'warning',
  });

  const showAlert = ({ title, message, fieldId = null, type = 'warning' }) => {
    setAlertConfig({
      isOpen: true,
      title: title || 'Attention Required',
      message: message || 'Please check the required information.',
      fieldId,
      type,
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // Load contacts from backend API, falling back to user-scoped IndexedDB cache
  const loadContacts = useCallback(async () => {
    setIsLoading(true);
    setErrorBanner(null);

    const userId = user?._id || user?.id;

    // Check offline navigator first
    if (typeof navigator !== 'undefined' && !navigator.onLine && userId) {
      const cached = await getPersonalEmergencyContactsCache(userId);
      setContacts(cached.contacts || []);
      setIsOfflineMode(true);
      setIsLoading(false);
      return;
    }

    try {
      const res = await authAPI.getPersonalEmergencyContacts();
      if (res && res.success && Array.isArray(res.contacts)) {
        setContacts(res.contacts);
        setIsOfflineMode(false);
        if (userId) {
          savePersonalEmergencyContactsCache(userId, res.contacts).catch(() => {});
        }
        if (onContactsUpdated) {
          onContactsUpdated(res.contacts);
        }
      } else {
        setContacts([]);
      }
    } catch (err) {
      console.warn('[EmergencyContactsModal] Network load error, falling back to cache:', err);
      if (userId) {
        const cached = await getPersonalEmergencyContactsCache(userId);
        setContacts(cached.contacts || []);
        setIsOfflineMode(true);
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOfflineMode(true);
      } else {
        setErrorBanner(err.response?.data?.message || 'Unable to connect to server. Showing local cache if available.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [user, onContactsUpdated]);

  useEffect(() => {
    if (isOpen) {
      loadContacts();
      setFormMode(null);
      setDeletingContactId(null);
      setErrorBanner(null);
      setSuccessBanner(null);
    }
  }, [isOpen, loadContacts]);

  // Clean 10-digit Indian phone input
  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setFormPhone(raw);
    setFormError(null);
  };

  const handleOpenAdd = () => {
    if (contacts.length >= 2) {
      showAlert({
        title: 'Contact Limit Reached',
        message: 'You have reached the maximum limit of 2 emergency contacts. You can edit an existing contact or remove one to add another.',
        type: 'warning',
      });
      return;
    }
    setFormMode('add');
    setEditingContactId(null);
    setFormName('');
    setFormRelationship('relative');
    setFormPhone('');
    setFormError(null);
    setErrorBanner(null);
    setSuccessBanner(null);
  };

  const handleOpenEdit = (contact) => {
    setFormMode('edit');
    setEditingContactId(contact._id);
    setFormName(contact.name || '');
    setFormRelationship(contact.relationship || 'relative');
    setFormPhone(contact.phone || '');
    setFormError(null);
    setErrorBanner(null);
    setSuccessBanner(null);
  };

  const handleCancelForm = () => {
    setFormMode(null);
    setEditingContactId(null);
    setFormName('');
    setFormPhone('');
    setFormError(null);
  };

  // Submit Add or Edit Form
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormError(null);
    setErrorBanner(null);

    const cleanName = formName.trim();
    if (!cleanName) {
      const msg = 'Please enter the contact person\'s full name.';
      setFormError(msg);
      showAlert({
        title: 'Full Name Required',
        message: 'Please provide the contact person\'s full name before saving.',
        fieldId: 'contact-name-input',
        type: 'warning',
      });
      return;
    }

    if (cleanName.length > 50) {
      const msg = 'Contact name cannot exceed 50 characters.';
      setFormError(msg);
      showAlert({
        title: 'Name Too Long',
        message: msg,
        fieldId: 'contact-name-input',
        type: 'warning',
      });
      return;
    }

    if (!formPhone || !/^[6-9]\d{9}$/.test(formPhone)) {
      const msg = 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
      setFormError(msg);
      showAlert({
        title: 'Invalid Mobile Number',
        message: msg,
        fieldId: 'contact-phone-input',
        type: 'warning',
      });
      return;
    }

    // Duplicate check across other slots
    const isDuplicate = contacts.some(
      (c) => c.phone === formPhone && String(c._id) !== String(editingContactId)
    );
    if (isDuplicate) {
      const msg = `Mobile number +91 ${formPhone} is already saved in your emergency contacts.`;
      setFormError(msg);
      showAlert({
        title: 'Duplicate Contact Number',
        message: msg,
        fieldId: 'contact-phone-input',
        type: 'warning',
      });
      return;
    }

    setIsSubmitting(true);
    const payload = {
      name: cleanName,
      relationship: formRelationship,
      phone: formPhone,
      countryCode: '+91',
    };

    try {
      if (formMode === 'add') {
        const res = await authAPI.addPersonalEmergencyContact(payload);
        if (res && res.success) {
          setSuccessBanner('Emergency contact saved successfully.');
          setFormMode(null);
          await loadContacts();
        } else {
          const errMsg = res?.message || 'Failed to save contact.';
          setFormError(errMsg);
          showAlert({
            title: 'Action Required',
            message: errMsg,
            type: 'error',
          });
        }
      } else if (formMode === 'edit' && editingContactId) {
        const res = await authAPI.updatePersonalEmergencyContact(editingContactId, payload);
        if (res && res.success) {
          setSuccessBanner('Emergency contact updated successfully.');
          setFormMode(null);
          await loadContacts();
        } else {
          const errMsg = res?.message || 'Failed to update contact.';
          setFormError(errMsg);
          showAlert({
            title: 'Action Required',
            message: errMsg,
            type: 'error',
          });
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Operation failed. Please check network connection.';
      setFormError(msg);
      showAlert({
        title: 'Action Required',
        message: msg,
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Make Primary Action
  const handleSetPrimary = async (contactId) => {
    setIsSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await authAPI.setPrimaryPersonalEmergencyContact(contactId);
      if (res && res.success) {
        setSuccessBanner('Primary contact updated successfully.');
        await loadContacts();
      }
    } catch (err) {
      setErrorBanner(err.response?.data?.message || 'Failed to set primary contact.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Action
  const handleDelete = async (contactId) => {
    setIsSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await authAPI.deletePersonalEmergencyContact(contactId);
      if (res && res.success) {
        setSuccessBanner('Emergency contact removed.');
        setDeletingContactId(null);
        await loadContacts();
      }
    } catch (err) {
      setErrorBanner(err.response?.data?.message || 'Failed to delete contact.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div style={styles.overlay} onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={styles.iconBadge}>
              <ShieldAlert size={20} color="#0F172A" />
            </div>
            <div>
              <h3 id="modal-title" style={styles.title}>Personal Emergency Contacts</h3>
              <p style={styles.subtitle}>Trusted family & friends notified during breakdown SOS</p>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn} aria-label="Close Dialog">
            <X size={18} color="#64748B" />
          </button>
        </div>

        {/* Slot Progress Ribbon */}
        <div style={styles.slotRibbon}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
            <span style={styles.slotLabel}>Saved Emergency Contacts</span>
            <span style={styles.slotBadge}>
              {contacts.length} of 2 Saved
            </span>
          </div>
          <div style={styles.slotTrack}>
            <div style={{ ...styles.slotBar, width: `${(contacts.length / 2) * 100}%` }} />
          </div>
        </div>

        {/* Offline Notice */}
        {isOfflineMode && (
          <div style={styles.offlineBanner}>
            <LifeBuoy size={14} color="#78350F" style={{ flexShrink: 0 }} />
            <span>Offline Mode Active — Showing locally cached emergency contacts. Changes will sync when reconnected.</span>
          </div>
        )}

        {/* Success Banner */}
        {successBanner && (
          <div style={styles.successBanner}>
            <CheckCircle2 size={15} color="#16A34A" style={{ flexShrink: 0 }} />
            <span>{successBanner}</span>
          </div>
        )}

        {/* Global Error Banner */}
        {errorBanner && (
          <div style={styles.errorBanner}>
            <AlertCircle size={15} color="#DC2626" style={{ flexShrink: 0 }} />
            <span>{errorBanner}</span>
          </div>
        )}

        {/* Loading Spinner */}
        {isLoading ? (
          <div style={styles.loadingBox}>
            <Loader2 size={28} color="#0F172A" className="animate-spin" />
            <span style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.5rem' }}>Loading emergency contacts...</span>
          </div>
        ) : formMode ? (
          /* ─── ADD / EDIT FORM VIEW ─────────────────────────────────────── */
          <form onSubmit={handleSubmitForm} noValidate style={styles.formContainer}>
            <div style={styles.formHeaderRow}>
              <button type="button" onClick={handleCancelForm} style={styles.backBtn}>
                <ArrowLeft size={15} color="#0F172A" />
                <span>Back to Contacts</span>
              </button>
              <span style={styles.formTitle}>
                {formMode === 'add' ? 'Add Emergency Contact' : 'Edit Contact Details'}
              </span>
            </div>

            {formError && (
              <div style={styles.errorBanner}>
                <AlertCircle size={14} color="#DC2626" style={{ flexShrink: 0 }} />
                <span>{formError}</span>
              </div>
            )}

            {/* Input: Full Name via RapidFix Design System Input */}
            <div style={{ marginBottom: '1rem' }}>
              <Input
                id="contact-name-input"
                label="Full Name"
                value={formName}
                onChange={(e) => {
                  setFormName(e.target.value);
                  setFormError(null);
                }}
                placeholder="e.g. Ramesh Kumar"
                maxLength={50}
                error={formError && !formName.trim() ? formError : null}
              />
            </div>

            {/* Input: Relationship via RapidFix Design System CustomSelect */}
            <div style={{ marginBottom: '1rem' }}>
              <CustomSelect
                id="contact-relationship-select"
                label="Relationship to You"
                name="relationship"
                value={formRelationship}
                onChange={(e) => setFormRelationship(e.target.value)}
                options={RELATIONSHIP_OPTIONS}
                placeholder="Select relationship"
                triggerStyle={{
                  borderRadius: '8px',
                  backgroundColor: '#FFFFFF',
                  minHeight: '44px',
                  padding: '0.65rem 0.85rem',
                  fontSize: '0.875rem',
                }}
              />
            </div>

            {/* Input: Mobile Number via RapidFix Design System Input */}
            <div style={{ marginBottom: '1rem' }}>
              <Input
                id="contact-phone-input"
                label="Mobile Number (India)"
                type="tel"
                prefix="+91"
                value={formPhone}
                onChange={handlePhoneChange}
                placeholder="10-digit mobile number"
                maxLength={10}
                helperText="Indian mobile numbers starting with 6, 7, 8, or 9. No OTP verification required."
                error={
                  formError && (!formPhone || !/^[6-9]\d{9}$/.test(formPhone) || formError.includes('already saved'))
                    ? formError
                    : null
                }
              />
            </div>

            {/* Transparency Disclosure */}
            <div style={styles.disclosureBox}>
              <ShieldAlert size={14} color="#0F172A" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p style={styles.disclosureText}>
                When you activate Emergency SOS, RapidFix prepares a pre-filled distress SMS with your live GPS location addressed to your Primary contact. <strong>You will review and press Send on your phone.</strong> Messages are never sent automatically.
              </p>
            </div>

            {/* Action Buttons via RapidFix Design System Button */}
            <div style={styles.formActionRow}>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={handleCancelForm}
                disabled={isSubmitting}
                style={{ flex: 1 }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={isSubmitting}
                disabled={isSubmitting}
                style={{ flex: 1 }}
              >
                {formMode === 'add' ? 'Save Contact' : 'Update Contact'}
              </Button>
            </div>
          </form>
        ) : (
          /* ─── CONTACTS LIST VIEW ───────────────────────────────────────── */
          <div>
            {contacts.length === 0 ? (
              <div style={styles.emptyStateBox}>
                <div style={styles.emptyIconCircle}>
                  <Users size={28} color="#64748B" />
                </div>
                <h4 style={styles.emptyTitle}>No Emergency Contacts Saved</h4>
                <p style={styles.emptyDesc}>
                  Add up to two trusted family members or friends. In a highway breakdown, you can dispatch distress coordinates to them in one tap.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={handleOpenAdd}
                  icon={UserPlus}
                  style={{ marginTop: '0.75rem' }}
                >
                  Add First Emergency Contact
                </Button>
              </div>
            ) : (
              <div style={styles.contactsList}>
                {contacts.map((contact, index) => {
                  const isPrimary = contact.isPrimary;
                  const isDeleting = deletingContactId === contact._id;

                  return (
                    <div
                      key={contact._id || index}
                      style={{
                        ...styles.contactCard,
                        ...(isPrimary ? styles.contactCardPrimary : {}),
                      }}
                    >
                      {/* Card Top: Primary Badge & Actions */}
                      <div style={styles.cardHeaderRow}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <span style={styles.contactName}>{contact.name}</span>
                          <span style={styles.relationBadge}>
                            {contact.relationship ? contact.relationship.toUpperCase() : 'RELATIVE'}
                          </span>
                        </div>

                        {isPrimary ? (
                          <div style={styles.primaryBadge}>
                            <Star size={11} color="#0F172A" fill="#0F172A" />
                            <span>Primary Contact</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetPrimary(contact._id)}
                            disabled={isSubmitting}
                            style={styles.makePrimaryBtn}
                            title="Set this person as primary SOS recipient"
                          >
                            <Star size={12} color="#64748B" />
                            <span>Make Primary</span>
                          </button>
                        )}
                      </div>

                      {/* Phone Number Display */}
                      <div style={styles.phoneDisplayRow}>
                        <Phone size={13} color="#64748B" />
                        <span style={styles.phoneNumberText}>
                          +91 {contact.phone.replace(/(\d{5})(\d{5})/, '$1 $2')}
                        </span>
                      </div>

                      {/* Delete Confirmation Box (if active) */}
                      {isDeleting ? (
                        <div style={styles.deleteConfirmBox}>
                          <span style={styles.deleteConfirmText}>
                            Remove {contact.name} from emergency contacts?
                          </span>
                          <div style={styles.deleteConfirmActions}>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => setDeletingContactId(null)}
                              disabled={isSubmitting}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              loading={isSubmitting}
                              disabled={isSubmitting}
                              onClick={() => handleDelete(contact._id)}
                            >
                              Confirm Remove
                            </Button>
                          </div>
                        </div>
                      ) : (
                        /* Card Footer Actions */
                        <div style={styles.cardFooterRow}>
                          <span style={styles.slotIndicator}>
                            {isPrimary ? 'Slot 1 (Priority Recipient)' : 'Slot 2 (Secondary Recipient)'}
                          </span>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(contact)}
                              disabled={isSubmitting}
                              style={styles.editIconBtn}
                              title="Edit Contact"
                            >
                              <Edit2 size={13} color="#475569" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingContactId(contact._id)}
                              disabled={isSubmitting}
                              style={styles.deleteIconBtn}
                              title="Remove Contact"
                            >
                              <Trash2 size={13} color="#DC2626" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Slot 2 Placeholder (if only 1 contact saved) */}
                {contacts.length < 2 && (
                  <button
                    type="button"
                    onClick={handleOpenAdd}
                    style={styles.addSlotBtn}
                  >
                    <UserPlus size={16} color="#0F172A" />
                    <span>Add Second Emergency Contact (1 slot available)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer Note */}
        <div style={styles.footerNote}>
          <span>Public Statutory Helplines (Police 100, Ambulance 108, NHAI 1033) remain active at all times in Emergency SOS.</span>
        </div>

      </div>
    </div>

    {/* Universal RapidFix Design System Alert & Warning Modal */}
    <AlertModal
      isOpen={alertConfig.isOpen}
      onClose={closeAlert}
      type={alertConfig.type}
      title={alertConfig.title}
      message={alertConfig.message}
      fieldId={alertConfig.fieldId}
    />
  </>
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
    zIndex: 9999,
    overflowY: 'auto',
  },
  modalCard: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    padding: '1.25rem',
    maxWidth: '440px',
    width: '100%',
    maxHeight: '94vh',
    overflowY: 'auto',
    textAlign: 'left',
    boxShadow: '0 12px 32px rgba(15, 23, 42, 0.16)',
    fontFamily: 'var(--font-body, -apple-system, BlinkMacSystemFont, sans-serif)',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: '1rem',
  },
  iconBadge: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#EFF6FF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 800,
    color: '#0F172A',
  },
  subtitle: {
    margin: '2px 0 0',
    fontSize: '0.75rem',
    color: '#64748B',
  },
  closeBtn: {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    border: '1px solid #E2E8F0',
    backgroundColor: '#F8FAFC',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    flexShrink: 0,
  },
  slotRibbon: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '0.6rem 0.8rem',
    marginBottom: '0.85rem',
  },
  slotLabel: {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#0F172A',
  },
  slotBadge: {
    fontSize: '0.7rem',
    fontWeight: 700,
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    padding: '2px 8px',
    borderRadius: '6px',
  },
  slotTrack: {
    width: '100%',
    height: '6px',
    backgroundColor: '#E2E8F0',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  slotBar: {
    height: '100%',
    backgroundColor: '#16A34A',
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  offlineBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    borderRadius: '8px',
    padding: '0.5rem 0.75rem',
    fontSize: '0.725rem',
    color: '#78350F',
    marginBottom: '0.75rem',
    lineHeight: 1.35,
  },
  successBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#DCFCE7',
    border: '1px solid #BBF7D0',
    borderRadius: '8px',
    padding: '0.5rem 0.75rem',
    fontSize: '0.75rem',
    color: '#166534',
    marginBottom: '0.75rem',
    fontWeight: 600,
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '8px',
    padding: '0.5rem 0.75rem',
    fontSize: '0.75rem',
    color: '#991B1B',
    marginBottom: '0.75rem',
  },
  loadingBox: {
    padding: '2.5rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateBox: {
    padding: '1.75rem 1rem',
    textAlign: 'center',
    border: '1.5px dashed #CBD5E1',
    borderRadius: '12px',
    backgroundColor: '#F8FAFC',
  },
  emptyIconCircle: {
    width: '52px',
    height: '52px',
    borderRadius: '26px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem',
  },
  emptyTitle: {
    margin: '0 0 0.35rem',
    fontSize: '0.9rem',
    fontWeight: 800,
    color: '#0F172A',
  },
  emptyDesc: {
    margin: '0 0 1rem',
    fontSize: '0.75rem',
    color: '#64748B',
    lineHeight: 1.4,
    maxWidth: '320px',
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  addFirstBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    padding: '0.6rem 1.1rem',
    borderRadius: '10px',
    border: 'none',
    fontWeight: 700,
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  contactsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.85rem',
    transition: 'all 0.2s ease',
  },
  contactCardPrimary: {
    border: '1.5px solid #0F172A',
    backgroundColor: '#FAFCFF',
  },
  cardHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.4rem',
  },
  contactName: {
    fontSize: '0.85rem',
    fontWeight: 800,
    color: '#0F172A',
  },
  relationBadge: {
    fontSize: '0.65rem',
    fontWeight: 700,
    backgroundColor: '#F1F5F9',
    color: '#475569',
    padding: '2px 6px',
    borderRadius: '4px',
    letterSpacing: '0.03em',
  },
  primaryBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    color: '#0F172A',
    fontSize: '0.675rem',
    fontWeight: 800,
    padding: '2px 8px',
    borderRadius: '6px',
  },
  makePrimaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    color: '#64748B',
    fontSize: '0.675rem',
    fontWeight: 700,
    padding: '3px 8px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  phoneDisplayRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    marginBottom: '0.6rem',
  },
  phoneNumberText: {
    fontSize: '0.8rem',
    fontFamily: 'monospace',
    fontWeight: 700,
    color: '#334155',
  },
  cardFooterRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTop: '1px solid #F1F5F9',
    paddingTop: '0.5rem',
  },
  slotIndicator: {
    fontSize: '0.7rem',
    color: '#94A3B8',
    fontWeight: 600,
  },
  editIconBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    backgroundColor: 'transparent',
    border: 'none',
    fontSize: '0.725rem',
    fontWeight: 700,
    color: '#475569',
    cursor: 'pointer',
    padding: '3px 6px',
  },
  deleteIconBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    backgroundColor: 'transparent',
    border: 'none',
    fontSize: '0.725rem',
    fontWeight: 700,
    color: '#DC2626',
    cursor: 'pointer',
    padding: '3px 6px',
  },
  deleteConfirmBox: {
    backgroundColor: '#FEF2F2',
    border: '1px solid #FEE2E2',
    borderRadius: '8px',
    padding: '0.5rem 0.75rem',
    marginTop: '0.5rem',
  },
  deleteConfirmText: {
    display: 'block',
    fontSize: '0.725rem',
    fontWeight: 700,
    color: '#991B1B',
    marginBottom: '0.4rem',
  },
  deleteConfirmActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    justifyContent: 'flex-end',
  },
  cancelDeleteBtn: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    color: '#475569',
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: '3px 8px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  confirmDeleteBtn: {
    backgroundColor: '#DC2626',
    border: 'none',
    color: '#FFFFFF',
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: '3px 8px',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  addSlotBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.75rem',
    border: '1.5px dashed #CBD5E1',
    borderRadius: '12px',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    fontWeight: 700,
    fontSize: '0.8rem',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  formContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  formHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.25rem',
  },
  backBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    background: 'none',
    border: 'none',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#0F172A',
    cursor: 'pointer',
    padding: 0,
  },
  formTitle: {
    fontSize: '0.8rem',
    fontWeight: 800,
    color: '#64748B',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  fieldLabel: {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#0F172A',
  },
  textInput: {
    width: '100%',
    padding: '0.6rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '0.825rem',
    fontFamily: 'inherit',
    color: '#0F172A',
    boxSizing: 'border-box',
    outline: 'none',
  },
  phoneInputGroup: {
    display: 'flex',
    alignItems: 'center',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  phonePrefix: {
    backgroundColor: '#F1F5F9',
    color: '#475569',
    padding: '0.6rem 0.75rem',
    fontSize: '0.825rem',
    fontWeight: 700,
    borderRight: '1px solid #CBD5E1',
    flexShrink: 0,
  },
  phoneTextInput: {
    flex: 1,
    padding: '0.6rem 0.75rem',
    border: 'none',
    fontSize: '0.825rem',
    fontFamily: 'monospace',
    fontWeight: 700,
    color: '#0F172A',
    outline: 'none',
    boxSizing: 'border-box',
  },
  fieldHelpText: {
    fontSize: '0.675rem',
    color: '#64748B',
  },
  disclosureBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.45rem',
    backgroundColor: '#EFF6FF',
    border: '1px solid #DBEAFE',
    borderRadius: '8px',
    padding: '0.55rem 0.75rem',
  },
  disclosureText: {
    margin: 0,
    fontSize: '0.7rem',
    color: '#1E3A8A',
    lineHeight: 1.35,
  },
  formActionRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '0.5rem',
    marginTop: '0.5rem',
  },
  cancelBtn: {
    padding: '0.55rem 1rem',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#475569',
    fontSize: '0.775rem',
    fontWeight: 700,
    cursor: 'pointer',
  },
  saveBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.55rem 1.15rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: '0.775rem',
    fontWeight: 700,
    cursor: 'pointer',
  },
  footerNote: {
    marginTop: '1rem',
    paddingTop: '0.75rem',
    borderTop: '1px solid #F1F5F9',
    textAlign: 'center',
    fontSize: '0.675rem',
    color: '#94A3B8',
    lineHeight: 1.35,
  },
};

