/**
 * ============================================================================
 * FILE: client/src/components/common/EmergencySosModal.jsx
 * ============================================================================
 * 
 * RAPIDFIX 1-TAP EMERGENCY SOS SYSTEM (Sprint 5 — Day 41)
 * 
 * UI DESIGN PRINCIPLES:
 * - 100% Lucide React icons (Strict zero-emoji policy).
 * - Restrained emergency-red accents; calm, high-contrast, professional visual hierarchy.
 * - Primary action (SMS with live GPS coordinates) clearly distinguished.
 * - Secondary emergency helplines styled cleanly with Midnight Slate (#0F172A) accents.
 * - Fully responsive across 320px, 360px, 393px, 430px, and desktop viewports.
 * ============================================================================
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PhoneCall,
  Phone,
  AlertTriangle,
  X,
  ShieldAlert,
  MapPin,
  MessageSquare,
  RefreshCw,
  Copy,
  CheckCircle2,
  CarFront,
  Car,
  Ambulance,
  LifeBuoy,
  Users,
  Star,
  UserPlus,
} from 'lucide-react';
import { useLocation as useLocationContext } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { emergencyAPI, authAPI } from '../../services/api';
import {
  STATUTORY_EMERGENCY_CONTACTS,
  buildEmergencyDistressMessage,
  buildEmergencySmsUri,
  buildEmergencyTelUri,
  savePersonalEmergencyContactsCache,
  getPersonalEmergencyContactsCache,
} from '../../services/offline';
import EmergencyContactsModal from '../customer/EmergencyContactsModal';

// Strict Lucide React Category Mapping (No Emojis)
const EMERGENCY_CATEGORIES = [
  { id: 'breakdown', label: 'Vehicle Breakdown', icon: CarFront },
  { id: 'accident', label: 'Accident / Collision', icon: Car },
  { id: 'medical', label: 'Medical Emergency', icon: Ambulance },
  { id: 'highway_hazard', label: 'Highway Hazard', icon: AlertTriangle },
];

export default function EmergencySosModal({ isOpen: propIsOpen, onClose: propOnClose }) {
  const { user, isAuthenticated } = useAuth();
  const [internalOpen, setInternalOpen] = useState(false);
  const [contacts, setContacts] = useState(STATUTORY_EMERGENCY_CONTACTS);
  const [isCachedContacts, setIsCachedContacts] = useState(false);
  const [personalContacts, setPersonalContacts] = useState([]);
  const [isCachedPersonal, setIsCachedPersonal] = useState(false);
  const [isContactsModalOpen, setIsContactsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('breakdown');
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [copiedLocation, setCopiedLocation] = useState(false);

  const locationCtx = useLocationContext();
  const coords = locationCtx?.coordinates;
  const address = locationCtx?.address;
  const locationError = locationCtx?.locationError;

  // Listen for global 'open-rapidfix-sos' event
  useEffect(() => {
    const handleGlobalTrigger = () => setInternalOpen(true);
    window.addEventListener('open-rapidfix-sos', handleGlobalTrigger);
    return () => window.removeEventListener('open-rapidfix-sos', handleGlobalTrigger);
  }, []);

  const isOpen = propIsOpen !== undefined ? propIsOpen : internalOpen;
  const handleClose = useCallback(() => {
    if (propOnClose) propOnClose();
    setInternalOpen(false);
  }, [propOnClose]);

  // Load emergency contacts from backend / IndexedDB cache
  useEffect(() => {
    let isMounted = true;
    if (!isOpen) return;

    emergencyAPI.getEmergencyContacts()
      .then((res) => {
        if (!isMounted) return;
        if (res && res.success && Array.isArray(res.contacts) && res.contacts.length > 0) {
          setContacts(res.contacts);
          setIsCachedContacts(Boolean(res.fromCache));
          if (!selectedContactId) {
            setSelectedContactId(String(res.contacts[0]._id || res.contacts[0].id));
          }
        }
      })
      .catch((err) => {
        console.warn('[EmergencySosModal] Failed to load contacts from API, retaining statutory default:', err);
        setIsCachedContacts(true);
      });

    return () => { isMounted = false; };
  }, [isOpen, selectedContactId]);

  // Load personal emergency contacts (authenticated user only) with IndexedDB fallback
  const currentUserId = user?._id || user?.id;

  const loadPersonalContacts = useCallback(async () => {
    // Strict authentication guard: user must be authenticated with a valid ID
    if (!isAuthenticated || !currentUserId) {
      setPersonalContacts([]);
      setIsCachedPersonal(false);
      return;
    }

    // Fast offline-first path: when disconnected, retrieve directly from IndexedDB without network delay
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      try {
        const cached = await getPersonalEmergencyContactsCache(currentUserId);
        const contactList = Array.isArray(cached) ? cached : (cached?.contacts || []);
        if (contactList.length > 0) {
          const sorted = [...contactList].sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
          setPersonalContacts(sorted);
          setIsCachedPersonal(true);
        } else {
          setPersonalContacts([]);
          setIsCachedPersonal(false);
        }
      } catch (cErr) {
        console.warn('[EmergencySosModal] Offline cache lookup error:', cErr);
        setPersonalContacts([]);
        setIsCachedPersonal(false);
      }
      return;
    }

    // Online path: fetch fresh personal emergency contacts from server API
    try {
      const res = await authAPI.getPersonalEmergencyContacts();
      if (res && res.success && Array.isArray(res.contacts)) {
        const sorted = [...res.contacts].sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
        setPersonalContacts(sorted);
        setIsCachedPersonal(Boolean(res.fromCache));
        savePersonalEmergencyContactsCache(currentUserId, sorted).catch(() => {});
      } else {
        setPersonalContacts([]);
        setIsCachedPersonal(false);
      }
    } catch (err) {
      // Authorization boundary: Never mask HTTP error responses (401, 403, 500) with cached contacts.
      // Fall back to IndexedDB strictly on genuine connectivity/network failures.
      const hasHttpResponse = Boolean(err.response);
      const isNetworkFailure = !hasHttpResponse && (
        (typeof navigator !== 'undefined' && !navigator.onLine) ||
        err.code === 'ERR_NETWORK' ||
        err.code === 'ECONNABORTED' ||
        err.message === 'Network Error' ||
        (err.request && !err.response)
      );

      if (isNetworkFailure) {
        try {
          const cached = await getPersonalEmergencyContactsCache(currentUserId);
          const contactList = Array.isArray(cached) ? cached : (cached?.contacts || []);
          if (contactList.length > 0) {
            const sorted = [...contactList].sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
            setPersonalContacts(sorted);
            setIsCachedPersonal(true);
            return;
          }
        } catch (cErr) {
          console.warn('[EmergencySosModal] Cache lookup error:', cErr);
        }
      }

      setPersonalContacts([]);
      setIsCachedPersonal(false);
    }
  }, [isAuthenticated, currentUserId]);

  useEffect(() => {
    if (isOpen) {
      loadPersonalContacts();
    }
  }, [isOpen, loadPersonalContacts]);

  // Primary personal contact (if any configured)
  const primaryPersonalContact = useMemo(() => {
    return personalContacts.find((c) => c.isPrimary) || personalContacts[0] || null;
  }, [personalContacts]);

  // Refresh live device coordinates
  const handleRefreshLocation = async () => {
    if (isLocating) return;
    setIsLocating(true);
    try {
      if (locationCtx?.requestDeviceLocation) {
        await locationCtx.requestDeviceLocation();
      }
    } catch (err) {
      console.warn('[EmergencySosModal] Location refresh error:', err);
    } finally {
      setIsLocating(false);
    }
  };

  // Find currently selected contact for SMS
  const activeSmsContact = useMemo(() => {
    const found = contacts.find((c) => String(c._id || c.id) === String(selectedContactId));
    return found || contacts[0] || STATUTORY_EMERGENCY_CONTACTS[0];
  }, [contacts, selectedContactId]);

  // Build the pre-formatted emergency distress text
  const currentCategoryLabel = EMERGENCY_CATEGORIES.find((c) => c.id === selectedCategory)?.label || 'Roadside Breakdown';
  const distressMessage = useMemo(() => {
    return buildEmergencyDistressMessage({
      latitude: coords?.latitude,
      longitude: coords?.longitude,
      address: address || 'Current breakdown spot',
      category: currentCategoryLabel,
    });
  }, [coords?.latitude, coords?.longitude, address, currentCategoryLabel]);

  // Handle native SMS preparation
  const handlePrepareSms = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const targetNumber = primaryPersonalContact?.phone || activeSmsContact.smsNumber || activeSmsContact.number || '112';
    const smsUri = buildEmergencySmsUri(targetNumber, distressMessage);
    
    // Open native messaging composer
    if (typeof window !== 'undefined') {
      window.location.href = smsUri;
    }
  };

  // Handle individual native SMS preparation for specific personal contact
  const handlePersonalContactSms = (contactPhone) => {
    const smsUri = buildEmergencySmsUri(contactPhone, distressMessage);
    if (typeof window !== 'undefined') {
      window.location.href = smsUri;
    }
  };

  // Copy GPS Coordinates & Google Maps Link to Clipboard
  const handleCopyLocation = () => {
    if (!coords?.latitude || !coords?.longitude) return;
    const text = `RapidFix SOS Location: https://maps.google.com/?q=${coords.latitude},${coords.longitude} (${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)})`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedLocation(true);
        setTimeout(() => setCopiedLocation(false), 2500);
      });
    }
  };

  // Helper to render appropriate Lucide icon for contact service type
  const renderContactIcon = (contact) => {
    const sType = String(contact.serviceType || '').toLowerCase();
    if (sType === 'police' || contact.number === '100' || contact.number === '112') {
      return <ShieldAlert size={18} color="#0F172A" />;
    }
    if (sType === 'ambulance' || contact.number === '108') {
      return <Ambulance size={18} color="#0F172A" />;
    }
    if (sType === 'highway' || contact.number === '1033') {
      return <Phone size={18} color="#0F172A" />;
    }
    return <PhoneCall size={18} color="#0F172A" />;
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={handleClose} role="dialog" aria-modal="true" aria-labelledby="sos-modal-title">
      <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        
        {/* Close Button */}
        <button onClick={handleClose} style={styles.closeBtn} aria-label="Close Emergency SOS Dialog">
          <X size={17} color="#475569" />
        </button>

        {/* Emergency Header */}
        <div style={styles.header}>
          <div style={styles.beaconWrap}>
            <ShieldAlert size={22} color="#DC2626" />
          </div>
          <h2 id="sos-modal-title" style={styles.title}>Roadside Emergency SOS</h2>
          <p style={styles.subtitle}>
            Direct statutory emergency lines and SMS dispatch with live GPS coordinates.
          </p>

          {isCachedContacts && (
            <div style={styles.offlineNoticePill}>
              <LifeBuoy size={12} color="#78350F" />
              <span>Offline Emergency Helplines Active</span>
            </div>
          )}
        </div>

        {/* ── 1. GPS Breakdown Location Card ────────────────────────────── */}
        <div style={styles.gpsCard}>
          <div style={styles.gpsCardTop}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <MapPin size={15} color="#DC2626" />
              <span style={styles.gpsCardTitle}>Breakdown Coordinates</span>
            </div>

            <button
              onClick={handleRefreshLocation}
              disabled={isLocating}
              style={styles.refreshGpsBtn}
              title="Refresh GPS Accuracy"
            >
              <RefreshCw size={12} className={isLocating ? 'animate-spin' : ''} />
              <span>{isLocating ? 'Acquiring...' : 'Refresh'}</span>
            </button>
          </div>

          {coords?.latitude && coords?.longitude ? (
            <div>
              <div style={styles.coordsRow}>
                <span style={styles.coordsText}>
                  {Number(coords.latitude).toFixed(6)}° N, {Number(coords.longitude).toFixed(6)}° E
                </span>
                {coords.accuracy && (
                  <span style={styles.accuracyBadge}>
                    ±{Math.round(coords.accuracy)}m accuracy
                  </span>
                )}
              </div>
              <p style={styles.addressText}>
                {address || 'Breakdown location coordinates acquired'}
              </p>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button onClick={handleCopyLocation} style={styles.copyBtn} title="Copy GPS Coordinates & Maps Link">
                  {copiedLocation ? (
                    <>
                      <CheckCircle2 size={13} color="#16A34A" />
                      <span style={{ color: '#16A34A' }}>Copied to Clipboard</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} color="#475569" />
                      <span>Copy GPS Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div style={styles.gpsUnavailableBox}>
              <AlertTriangle size={15} color="#B45309" />
              <span style={{ fontSize: '0.75rem', color: '#78350F' }}>
                {locationError || 'GPS coordinates acquiring... Ensure device location is enabled.'}
              </span>
            </div>
          )}
        </div>

        {/* ── 2. Emergency Category Selector (Strict Lucide Icons) ───────── */}
        <div style={styles.sectionHeader}>
          <span style={styles.sectionTitle}>Select Emergency Category</span>
        </div>
        <div style={styles.categoryGrid}>
          {EMERGENCY_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const CategoryIcon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                style={{
                  ...styles.categoryBtn,
                  ...(isSelected ? styles.categoryBtnActive : {}),
                }}
              >
                <CategoryIcon
                  size={16}
                  color={isSelected ? '#0F172A' : '#64748B'}
                  style={{ flexShrink: 0 }}
                />
                <span
                  style={{
                    ...styles.categoryLabel,
                    color: isSelected ? '#0F172A' : '#475569',
                    fontWeight: isSelected ? 700 : 600,
                  }}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── 3. Primary Action: Pre-Filled Emergency SMS Card ───────────── */}
        <div style={styles.smsActionCard}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <MessageSquare size={15} color="#0F172A" />
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A' }}>
                Pre-Filled Emergency SMS
              </span>
            </div>
            <span style={styles.offlinePill}>Works Offline</span>
          </div>

          <p style={{ fontSize: '0.725rem', color: '#64748B', margin: '0 0 0.65rem', lineHeight: 1.4 }}>
            Prepares a distress SMS with your verified breakdown coordinates for immediate dispatch via your native messaging app.
            {primaryPersonalContact && (
              <span style={{ display: 'block', marginTop: '4px', fontWeight: 700, color: '#0F172A' }}>
                Target: {primaryPersonalContact.name} ({primaryPersonalContact.phone})
              </span>
            )}
          </p>

          <button
            type="button"
            onClick={handlePrepareSms}
            style={styles.prepareSmsBtn}
            title="Open Native Messaging App with Pre-Filled Distress Text"
          >
            <MessageSquare size={15} color="#FFFFFF" />
            <span>Open Native SMS (GPS Pre-Filled)</span>
          </button>
          <span style={styles.smsDisclaimer}>
            Native messaging app opens for your review and send. RapidFix does not auto-dispatch SMS.
          </span>
        </div>

        {/* ── 4. Trusted Personal Emergency Contacts (Max 2) ─────────── */}
        <div style={styles.sectionHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Users size={14} color="#0F172A" />
            <span style={styles.sectionTitle}>Trusted Personal Contacts</span>
            <span style={styles.slotBadgeHeader}>
              {personalContacts.length} of 2
            </span>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setIsContactsModalOpen(true)}
              style={styles.manageLinkBtn}
            >
              {personalContacts.length === 0 ? '+ Add Contact' : 'Manage'}
            </button>
          )}
        </div>

        {personalContacts.length > 0 ? (
          <div style={styles.personalContactsList}>
            {personalContacts.map((contact) => {
              const phoneUri = buildEmergencyTelUri(contact.phone);

              return (
                <div key={contact._id || contact.id || contact.phone} style={styles.personalCard}>
                  <div style={styles.personalCardHeader}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <span style={styles.personalName}>{contact.name}</span>
                      <span style={styles.personalRelationBadge}>
                        {contact.relationship ? contact.relationship.charAt(0).toUpperCase() + contact.relationship.slice(1) : 'Contact'}
                      </span>
                      {contact.isPrimary && (
                        <span style={styles.primaryBadge}>
                          <Star size={10} color="#B45309" fill="#F59E0B" />
                          <span>Primary</span>
                        </span>
                      )}
                    </div>
                    <span style={styles.personalPhone}>{contact.phone}</span>
                  </div>

                  <div style={styles.personalActionsRow}>
                    <button
                      type="button"
                      onClick={() => handlePersonalContactSms(contact.phone)}
                      style={styles.personalSmsBtn}
                      title={`Prepare SOS SMS to ${contact.name}`}
                    >
                      <MessageSquare size={13} color="#FFFFFF" />
                      <span>SMS SOS</span>
                    </button>
                    <a
                      href={phoneUri}
                      style={styles.personalCallBtn}
                      title={`Call ${contact.name}`}
                    >
                      <Phone size={13} color="#0F172A" />
                      <span>Call</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={styles.emptyPersonalCard}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
              <div style={styles.emptyIconWrap}>
                <Users size={16} color="#64748B" />
              </div>
              <div style={{ flex: 1 }}>
                <p style={styles.emptyPersonalTitle}>No personal emergency contacts added</p>
                <p style={styles.emptyPersonalText}>
                  Save up to 2 family members or trusted contacts to quickly notify them with your live GPS location during a breakdown.
                </p>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => setIsContactsModalOpen(true)}
                    style={styles.emptyAddBtn}
                  >
                    <UserPlus size={13} color="#FFFFFF" />
                    <span>Set Up Emergency Contacts (Max 2)</span>
                  </button>
                ) : (
                  <span style={styles.emptyLoginHint}>
                    Log in as customer to configure personal contacts.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── 5. Authoritative Emergency Helplines (1-Tap Call) ──────────── */}
        <div style={styles.sectionHeader}>
          <span style={styles.sectionTitle}>Statutory Emergency Helplines</span>
          <span style={{ fontSize: '0.675rem', color: '#64748B' }}>Public 24/7 lines</span>
        </div>

        <div style={styles.helplineList}>
          {contacts.map((contact) => {
            const phoneUri = buildEmergencyTelUri(contact.number);

            return (
              <a
                key={contact._id || contact.id}
                href={phoneUri}
                style={styles.helplineCard}
              >
                <div style={styles.contactIconWrap}>
                  {renderContactIcon(contact)}
                </div>

                <div style={styles.contactDetailsCol}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span style={styles.contactName}>{contact.name}</span>
                    {contact.badgeText && (
                      <span style={styles.contactBadge}>
                        {contact.badgeText}
                      </span>
                    )}
                  </div>
                  <span style={styles.contactDesc}>{contact.description}</span>
                </div>

                <div style={styles.callPill}>
                  <Phone size={12} color="#FFFFFF" />
                  <span>Call {contact.number}</span>
                </div>
              </a>
            );
          })}
        </div>

        {/* ── 6. Dismissal Action ────────────────────────────────────────── */}
        <button onClick={handleClose} style={styles.dismissBtn}>
          Back to Safety Screen
        </button>

        {/* Contacts Manager Modal */}
        {isContactsModalOpen && (
          <EmergencyContactsModal
            isOpen={isContactsModalOpen}
            onClose={() => setIsContactsModalOpen(false)}
            onContactsUpdated={(updated) => {
              const sorted = [...(updated || [])].sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
              setPersonalContacts(sorted);
              setIsCachedPersonal(false);
            }}
          />
        )}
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
    padding: '0.75rem',
    zIndex: 9999,
    overflowY: 'auto',
  },
  modalCard: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl, 16px)',
    padding: '1.25rem',
    maxWidth: '420px',
    width: '100%',
    maxHeight: '94vh',
    overflowY: 'auto',
    textAlign: 'left',
    boxShadow: '0 12px 32px rgba(15, 23, 42, 0.16)',
    border: '1px solid #E2E8F0',
  },
  closeBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    zIndex: 10,
  },
  header: {
    textAlign: 'center',
    marginBottom: '1rem',
  },
  beaconWrap: {
    width: '46px',
    height: '46px',
    margin: '0 auto 0.5rem',
    borderRadius: '12px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FEE2E2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: '1.15rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.25rem',
  },
  subtitle: {
    fontSize: '0.75rem',
    color: '#64748B',
    lineHeight: 1.4,
    margin: 0,
  },
  offlineNoticePill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    marginTop: '0.45rem',
    backgroundColor: '#FEF3C7',
    color: '#78350F',
    border: '1px solid #FDE68A',
    padding: '2px 8px',
    borderRadius: 'var(--radius-full, 9999px)',
    fontSize: '0.675rem',
    fontWeight: 700,
  },
  gpsCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: 'var(--radius-lg, 12px)',
    padding: '0.75rem 0.85rem',
    marginBottom: '0.85rem',
  },
  gpsCardTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '0.35rem',
  },
  gpsCardTitle: {
    fontSize: '0.75rem',
    fontWeight: 800,
    color: '#0F172A',
    textTransform: 'uppercase',
    letterSpacing: '0.02em',
  },
  refreshGpsBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.3rem',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#2563EB',
    fontSize: '0.7rem',
    fontWeight: 700,
    cursor: 'pointer',
    padding: '2px 4px',
  },
  coordsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    flexWrap: 'wrap',
  },
  coordsText: {
    fontSize: '0.825rem',
    fontWeight: 800,
    color: '#0F172A',
    fontFamily: 'monospace',
  },
  accuracyBadge: {
    fontSize: '0.65rem',
    fontWeight: 700,
    backgroundColor: '#ECFDF5',
    color: '#047857',
    border: '1px solid #A7F3D0',
    padding: '1px 5px',
    borderRadius: '4px',
  },
  addressText: {
    fontSize: '0.725rem',
    color: '#64748B',
    margin: '3px 0 0',
    lineHeight: 1.35,
  },
  copyBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: 'var(--radius-md, 10px)',
    padding: '3px 8px',
    fontSize: '0.68rem',
    fontWeight: 700,
    color: '#334155',
    cursor: 'pointer',
  },
  gpsUnavailableBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#FFFBEB',
    border: '1px solid #FDE68A',
    padding: '0.45rem 0.65rem',
    borderRadius: 'var(--radius-md, 10px)',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    margin: '0.75rem 0 0.4rem',
  },
  sectionTitle: {
    fontSize: '0.75rem',
    fontWeight: 800,
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  categoryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.45rem',
    marginBottom: '0.85rem',
  },
  categoryBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: 'var(--radius-md, 10px)',
    padding: '0.55rem 0.65rem',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'border-color 0.15s ease, background-color 0.15s ease',
  },
  categoryBtnActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#0F172A',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
  },
  categoryLabel: {
    fontSize: '0.725rem',
    lineHeight: 1.25,
  },
  smsActionCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: 'var(--radius-lg, 12px)',
    padding: '0.75rem 0.85rem',
    marginBottom: '0.85rem',
  },
  offlinePill: {
    fontSize: '0.65rem',
    color: '#0F172A',
    backgroundColor: '#E2E8F0',
    fontWeight: 700,
    padding: '1px 6px',
    borderRadius: '4px',
    letterSpacing: '0.02em',
  },
  prepareSmsBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.45rem',
    width: '100%',
    backgroundColor: 'var(--sos, #DC2626)',
    color: '#FFFFFF',
    padding: '0.65rem 0.85rem',
    borderRadius: 'var(--radius-md, 10px)',
    border: 'none',
    fontSize: '0.8rem',
    fontWeight: 800,
    cursor: 'pointer',
    boxShadow: '0 2px 4px rgba(220, 38, 38, 0.2)',
    minHeight: '44px',
  },
  smsDisclaimer: {
    display: 'block',
    fontSize: '0.65rem',
    color: '#94A3B8',
    lineHeight: 1.3,
    marginTop: '0.4rem',
    textAlign: 'center',
  },
  slotBadgeHeader: {
    fontSize: '0.65rem',
    fontWeight: 700,
    backgroundColor: '#F1F5F9',
    color: '#475569',
    padding: '1px 6px',
    borderRadius: '4px',
  },
  manageLinkBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#2563EB',
    fontSize: '0.725rem',
    fontWeight: 700,
    cursor: 'pointer',
    padding: '2px 4px',
  },
  personalContactsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginBottom: '0.85rem',
  },
  personalCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: 'var(--radius-lg, 12px)',
    padding: '0.65rem 0.75rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  personalCardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  personalName: {
    fontSize: '0.825rem',
    fontWeight: 800,
    color: '#0F172A',
  },
  personalRelationBadge: {
    fontSize: '0.625rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    padding: '1px 6px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    borderRadius: '4px',
  },
  primaryBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.2rem',
    fontSize: '0.625rem',
    fontWeight: 800,
    padding: '1px 6px',
    backgroundColor: '#FEF3C7',
    color: '#B45309',
    border: '1px solid #FDE68A',
    borderRadius: '4px',
  },
  personalPhone: {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#64748B',
    fontFamily: 'monospace',
  },
  personalActionsRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '0.45rem',
  },
  personalSmsBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: 'var(--radius-md, 8px)',
    padding: '0.45rem 0.65rem',
    fontSize: '0.725rem',
    fontWeight: 800,
    cursor: 'pointer',
    textDecoration: 'none',
  },
  personalCallBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
    backgroundColor: '#F1F5F9',
    color: '#0F172A',
    border: '1px solid #CBD5E1',
    borderRadius: 'var(--radius-md, 8px)',
    padding: '0.45rem 0.65rem',
    fontSize: '0.725rem',
    fontWeight: 800,
    cursor: 'pointer',
    textDecoration: 'none',
  },
  emptyPersonalCard: {
    backgroundColor: '#F8FAFC',
    border: '1px dashed #CBD5E1',
    borderRadius: 'var(--radius-lg, 12px)',
    padding: '0.75rem',
    marginBottom: '0.85rem',
  },
  emptyIconWrap: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  emptyPersonalTitle: {
    fontSize: '0.75rem',
    fontWeight: 800,
    color: '#0F172A',
    margin: '0 0 0.2rem',
  },
  emptyPersonalText: {
    fontSize: '0.7rem',
    color: '#64748B',
    lineHeight: 1.35,
    margin: '0 0 0.5rem',
  },
  emptyAddBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: 'var(--radius-md, 8px)',
    padding: '0.4rem 0.65rem',
    fontSize: '0.725rem',
    fontWeight: 800,
    cursor: 'pointer',
  },
  emptyLoginHint: {
    fontSize: '0.675rem',
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  helplineList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem',
    marginBottom: '1rem',
  },
  helplineCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    padding: '0.6rem 0.75rem',
    borderRadius: 'var(--radius-lg, 12px)',
    textDecoration: 'none',
    transition: 'border-color 0.15s ease',
  },
  contactIconWrap: {
    width: '34px',
    height: '34px',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  contactDetailsCol: {
    flex: 1,
    minWidth: 0,
  },
  contactName: {
    fontSize: '0.8rem',
    fontWeight: 800,
    color: '#0F172A',
    lineHeight: 1.2,
  },
  contactBadge: {
    fontSize: '0.6rem',
    fontWeight: 700,
    padding: '1px 5px',
    borderRadius: '4px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
  },
  contactDesc: {
    fontSize: '0.675rem',
    color: '#64748B',
    display: 'block',
    lineHeight: 1.3,
    marginTop: '2px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  callPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.3rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    padding: '0.35rem 0.65rem',
    borderRadius: 'var(--radius-full, 9999px)',
    fontSize: '0.725rem',
    fontWeight: 800,
    flexShrink: 0,
  },
  dismissBtn: {
    width: '100%',
    padding: '0.65rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: 'var(--radius-md, 10px)',
    fontSize: '0.8rem',
    fontWeight: 700,
    color: '#64748B',
    cursor: 'pointer',
    minHeight: '44px',
  },
};
