/**
 * ============================================================================
 * FILE: client/src/pages/admin/AdminKYCPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * Stitch Screen 15 (Day 25) — Admin KYC Moderation Inspector & Forensic Zoom Modal.
 * Operations administrators inspect mechanic onboarding documents: side-by-side
 * Aadhaar identity records, commercial driving licences, workshop photos, and
 * equipment inspections with forensic zoom (1x to 4x) and 90° rotation.
 *
 * WORKFLOW:
 * 1. Loads genuine pending mechanics from `GET /api/admin/mechanics/pending`
 * 2. Real-time search/filter across applicant name, workshop, or phone
 * 3. Inspects real uploaded document files via Forensic Zoom Modal
 * 4. Persists authoritative decision via `PATCH /api/admin/mechanics/:id/verify`:
 *    - Approve: Sets status 'approved', isVerified: true
 *    - Reject: Prompts mandatory rejection reason, persists to MongoDB
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { adminAPI } from '../../services/api';
import { useAuthenticatedBlob } from '../../hooks/useAuthenticatedBlob';
import SecureImage from '../../components/common/SecureImage';
import {
  FileSearch,
  ZoomIn,
  RotateCw,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Clock,
  Search,
  Filter,
  Eye,
  Download,
  AlertCircle,
  Loader2,
  RefreshCw,
  Building2,
  Phone,
  MapPin,
  Wrench,
  Car,
  FileText,
  X,
  ExternalLink
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SERVER_BASE = API_URL.replace(/\/api\/?$/, '');

/**
 * Sub-component for authenticated forensic document inspection
 */
function ForensicCanvas({ doc, zoomLevel, rotation }) {
  const { blobUrl, loading, error } = useAuthenticatedBlob(doc?.fileUrl);
  const isPdf = doc?.fileUrl?.toLowerCase().endsWith('.pdf');

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', gap: '0.75rem', color: '#64748B' }}>
        <Loader2 size={32} style={styles.spinIcon} />
        <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>Decrypting & streaming document securely...</span>
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', gap: '0.75rem', color: '#991B1B' }}>
        <AlertCircle size={32} />
        <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>Document Preview Unavailable</span>
        <span style={{ fontSize: '0.8rem', color: '#64748B' }}>Access denied by policy or the requested file was not found on the server.</span>
      </div>
    );
  }

  if (isPdf) {
    return (
      <iframe
        src={blobUrl}
        title="PDF Document"
        style={{ width: '100%', height: '550px', border: 'none', borderRadius: 'var(--radius-md)' }}
      />
    );
  }

  return (
    <div style={styles.imageCanvasViewport}>
      <img
        src={blobUrl}
        alt="Inspected Document"
        style={{
          ...styles.canvasImg,
          transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
          transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
    </div>
  );
}

export default function AdminKYCPage({ isEmbedded = false }) {
  const [mechanics, setMechanics] = useState([]);
  const [selectedMechanic, setSelectedMechanic] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Forensic Zoom Modal State
  const [inspectingDoc, setInspectingDoc] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isOpeningFull, setIsOpeningFull] = useState(false);

  // Decision Modal State
  const [decisionModal, setDecisionModal] = useState({
    isOpen: false,
    action: null, // 'approve' | 'reject'
    mechanic: null,
  });
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessingDecision, setIsProcessingDecision] = useState(false);
  const [decisionFeedback, setDecisionFeedback] = useState(null);
  const [activeKycTab, setActiveKycTab] = useState('pending'); // 'pending' | 'approved' | 'rejected'
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });

  /**
   * Fetch pending mechanics queue from backend
   */
  const loadPendingQueue = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [pendingRes, approvedRes, rejectedRes] = await Promise.all([
        adminAPI.getPendingMechanics(1, 100).catch(() => ({ mechanics: [] })),
        adminAPI.getAllMechanics({ status: 'approved', limit: 100 }).catch(() => ({ mechanics: [] })),
        adminAPI.getAllMechanics({ status: 'rejected', limit: 100 }).catch(() => ({ mechanics: [] })),
      ]);

      const pendingList = pendingRes.mechanics || [];
      const approvedList = approvedRes.mechanics || [];
      const rejectedList = rejectedRes.mechanics || [];

      setCounts({
        pending: pendingList.length,
        approved: approvedList.length,
        rejected: rejectedList.length,
      });

      let currentList = [];
      if (activeKycTab === 'pending') currentList = pendingList;
      else if (activeKycTab === 'approved') currentList = approvedList;
      else if (activeKycTab === 'rejected') currentList = rejectedList;

      setMechanics(currentList);

      if (currentList.length > 0) {
        setSelectedMechanic((prev) => {
          if (!prev) return currentList[0];
          const updated = currentList.find((m) => m._id === prev._id);
          return updated || currentList[0];
        });
      } else {
        setSelectedMechanic(null);
      }
    } catch (err) {
      console.error('KYC queue fetch error:', err);
      setError(err.response?.data?.message || err.message || 'Unable to connect to verification queue.');
    } finally {
      setIsLoading(false);
    }
  }, [activeKycTab]);

  useEffect(() => {
    loadPendingQueue();
  }, [loadPendingQueue]);

  /**
   * Filter mechanics by search query
   */
  const filteredMechanics = mechanics.filter((m) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const name = (m.name || '').toLowerCase();
    const phone = (m.phone || '').toLowerCase();
    const shop = (m.workshopName || m.shopName || '').toLowerCase();
    const address = (m.shopAddress || m.address || '').toLowerCase();
    return name.includes(q) || phone.includes(q) || shop.includes(q) || address.includes(q);
  });

  /**
   * Open Forensic Zoom Modal for a document
   */
  const openForensicInspector = (doc) => {
    setInspectingDoc(doc);
    setZoomLevel(1);
    setRotation(0);
  };

  const closeForensicInspector = () => {
    setInspectingDoc(null);
    setZoomLevel(1);
    setRotation(0);
  };

  /**
   * Open Decision Dialog (Approve or Reject)
   */
  const triggerDecisionModal = (action, mechanic) => {
    setDecisionFeedback(null);
    setRejectionReason('');
    setDecisionModal({
      isOpen: true,
      action,
      mechanic,
    });
  };

  const closeDecisionModal = () => {
    setDecisionModal({ isOpen: false, action: null, mechanic: null });
    setRejectionReason('');
  };

  /**
   * Submit Persisted Decision to Backend
   */
  const handleConfirmDecision = async () => {
    const { action, mechanic } = decisionModal;
    if (!mechanic) return;

    if (action === 'reject' && !rejectionReason.trim()) {
      alert('Please enter a specific rejection reason explaining why the application was declined.');
      return;
    }

    setIsProcessingDecision(true);
    setDecisionFeedback(null);

    try {
      const status = action === 'approve' ? 'approved' : 'rejected';
      const note = action === 'approve' ? 'All KYC credentials and workshop details approved.' : rejectionReason.trim();

      const res = await adminAPI.verifyMechanic(mechanic._id, status, note);

      if (res && res.success) {
        setDecisionFeedback({
          type: 'success',
          text: `Mechanic ${mechanic.name || mechanic.phone} successfully ${status === 'approved' ? 'approved' : 'rejected'}.`,
        });
        closeDecisionModal();
        await loadPendingQueue();
      } else {
        throw new Error(res?.message || 'Server failed to persist verification decision.');
      }
    } catch (err) {
      console.error('Decision persistence error:', err);
      alert(err.response?.data?.message || err.message || 'Failed to update verification status.');
    } finally {
      setIsProcessingDecision(false);
    }
  };

  // Helper to resolve full document URL
  const getFullFileUrl = (url) => {
    if (!url) return '';
    let normalized = url;
    if (normalized.startsWith('storage://')) {
      normalized = `/uploads/${normalized.replace(/^storage:\/\//, '')}`;
    }
    if (normalized.startsWith('http://') || normalized.startsWith('https://')) return normalized;
    return `${SERVER_BASE}${normalized.startsWith('/') ? '' : '/'}${normalized}`;
  };

  // Authenticated full-size document viewer using Axios Blob streaming and temporary object URL
  const handleOpenFull = async (doc) => {
    if (!doc || !doc.fileUrl) return;
    setIsOpeningFull(true);
    try {
      const fullUrl = getFullFileUrl(doc.fileUrl);

      const token = localStorage.getItem('rapidfix_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await axios.get(fullUrl, {
        responseType: 'blob',
        headers,
        timeout: 20000,
      });

      const blobType =
        response.data.type ||
        (doc.fileUrl.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
      const blob = new Blob([response.data], { type: blobType });
      const objectUrl = URL.createObjectURL(blob);

      const newWindow = window.open(objectUrl, '_blank');
      if (!newWindow) {
        const tempLink = document.createElement('a');
        tempLink.href = objectUrl;
        tempLink.target = '_blank';
        tempLink.rel = 'noopener noreferrer';
        document.body.appendChild(tempLink);
        tempLink.click();
        document.body.removeChild(tempLink);
      }

      // Automatically revoke object URL after window loads to release browser memory
      setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 60000);
    } catch (err) {
      console.error('[AdminKYCPage] Secure full-document view failed:', err);
      alert('Unable to load document securely. You may not have required permissions or the session expired.');
    } finally {
      setIsOpeningFull(false);
    }
  };

  return (
    <div className={isEmbedded ? "" : "responsive-page-container"} style={isEmbedded ? { width: '100%' } : styles.pageWrapper}>
      <div style={{ width: '100%', margin: 0 }}>
        {/* Header Bar */}
        <div className="responsive-card" style={styles.headerCard}>
          <div style={styles.headerRow}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={styles.headerIconBox}>
                <FileSearch size={26} color="var(--primary)" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <h1 style={styles.title}>KYC Moderation & Forensic Document Inspector</h1>
                  <span style={styles.queueBadge}>
                    {mechanics.length} Pending
                  </span>
                </div>
                <p style={styles.subtitle}>
                  Review government identity, commercial driving licence, and equipment photos before authorizing roadside duty.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {!isEmbedded && (
                <Link to="/admin" style={styles.overviewLink}>
                  <ArrowLeft size={15} /> Dashboard Overview
                </Link>
              )}
              <button
                type="button"
                onClick={loadPendingQueue}
                disabled={isLoading}
                style={styles.refreshBtn}
                title="Refresh queue"
              >
                <RefreshCw size={14} style={isLoading ? styles.spinIcon : {}} />
                <span>{isLoading ? 'Updating...' : 'Refresh'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Feedback / Error Toast */}
        {decisionFeedback && (
          <div style={styles.feedbackBanner}>
            <CheckCircle2 size={18} color="#166534" />
            <span style={styles.feedbackText}>{decisionFeedback.text}</span>
          </div>
        )}

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} color="#DC2626" />
            <span style={styles.errorText}>{error}</span>
          </div>
        )}

        {/* Tri-State Queue Mode Selector */}
        <div style={{ display: 'flex', gap: '0.65rem', margin: '0.85rem 0', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveKycTab('pending')}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: '700',
              border: '1px solid',
              borderColor: activeKycTab === 'pending' ? '#D97706' : '#E2E8F0',
              backgroundColor: activeKycTab === 'pending' ? '#FEF3C7' : '#FFFFFF',
              color: activeKycTab === 'pending' ? '#92400E' : '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Clock size={15} color={activeKycTab === 'pending' ? '#92400E' : '#64748B'} />
            <span>Pending Review ({counts.pending})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveKycTab('approved')}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: '700',
              border: '1px solid',
              borderColor: activeKycTab === 'approved' ? '#16A34A' : '#E2E8F0',
              backgroundColor: activeKycTab === 'approved' ? '#DCFCE7' : '#FFFFFF',
              color: activeKycTab === 'approved' ? '#166534' : '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <ShieldCheck size={15} color={activeKycTab === 'approved' ? '#166534' : '#64748B'} />
            <span>Approved Fleet ({counts.approved})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveKycTab('rejected')}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: '700',
              border: '1px solid',
              borderColor: activeKycTab === 'rejected' ? '#DC2626' : '#E2E8F0',
              backgroundColor: activeKycTab === 'rejected' ? '#FEF2F2' : '#FFFFFF',
              color: activeKycTab === 'rejected' ? '#991B1B' : '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <XCircle size={15} color={activeKycTab === 'rejected' ? '#991B1B' : '#64748B'} />
            <span>Rejected / Incomplete ({counts.rejected})</span>
          </button>
        </div>

        {/* Workstation 2-Column Layout (Queue List on Left, Detail Inspector on Right) */}
        <div style={styles.workstationGrid}>
          {/* ─── LEFT COLUMN: PENDING APPLICANTS QUEUE ──────────────────────── */}
          <div className="responsive-card" style={styles.queueCard}>
            <div style={styles.queueCardHeader}>
              <div style={styles.searchBox}>
                <Search size={15} color="#64748B" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, phone, workshop..."
                  style={styles.searchInput}
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} style={{ background: 'none' }}>
                    <X size={14} color="#64748B" />
                  </button>
                )}
              </div>
            </div>

            {/* Queue List Items */}
            <div style={styles.queueList}>
              {isLoading && mechanics.length === 0 ? (
                <div style={styles.emptyState}>
                  <Loader2 size={24} color="var(--primary)" style={styles.spinIcon} />
                  <p style={styles.emptyText}>Loading pending KYC applications...</p>
                </div>
              ) : filteredMechanics.length === 0 ? (
                <div style={styles.emptyState}>
                  <ShieldCheck size={36} color="#16A34A" />
                  <h4 style={styles.emptyHeading}>Queue is Clear</h4>
                  <p style={styles.emptyText}>
                    {searchQuery ? 'No applicants match search filter.' : 'All mechanic applications have been reviewed.'}
                  </p>
                </div>
              ) : (
                filteredMechanics.map((m) => {
                  const isSelected = selectedMechanic?._id === m._id;
                  const docCount = m.documents?.length || 0;
                  return (
                    <button
                      type="button"
                      key={m._id}
                      onClick={() => setSelectedMechanic(m)}
                      style={{
                        ...styles.queueItem,
                        backgroundColor: isSelected ? 'var(--primary-soft)' : '#FFFFFF',
                        borderColor: isSelected ? 'var(--primary)' : 'var(--border)',
                      }}
                    >
                      <div style={styles.queueItemHeader}>
                        <h4 style={styles.applicantName}>{m.name || 'Unnamed Partner'}</h4>
                        <span style={{
                          ...styles.pendingChip,
                          backgroundColor: m.verificationStatus === 'approved' ? '#DCFCE7' : m.verificationStatus === 'rejected' ? '#FEF2F2' : '#FEF3C7',
                          color: m.verificationStatus === 'approved' ? '#166534' : m.verificationStatus === 'rejected' ? '#991B1B' : '#92400E',
                        }}>
                          {m.verificationStatus ? m.verificationStatus.toUpperCase() : 'PENDING'}
                        </span>
                      </div>

                      <div style={styles.queueItemDetails}>
                        <div style={styles.queueDetailRow}>
                          <Phone size={12} color="#64748B" />
                          <span>{m.phone}</span>
                        </div>
                        <div style={styles.queueDetailRow}>
                          <Building2 size={12} color="#64748B" />
                          <span style={styles.truncateText}>{m.shopName || m.workshopName || 'Workshop Base'}</span>
                        </div>
                        <div style={styles.queueDetailRow}>
                          <FileText size={12} color="#64748B" />
                          <span>{docCount} document{docCount !== 1 ? 's' : ''} uploaded</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* ─── RIGHT COLUMN: DETAIL INSPECTOR & DOCUMENT GALLERY ─────────── */}
          <div className="responsive-card" style={styles.inspectorCard}>
            {selectedMechanic ? (
              <div>
                {/* Inspector Header & Actions Bar */}
                <div style={styles.inspectorHeader}>
                  <div>
                    <span style={{
                      ...styles.inspectorBadge,
                      backgroundColor: selectedMechanic.verificationStatus === 'approved' ? '#DCFCE7' : selectedMechanic.verificationStatus === 'rejected' ? '#FEF2F2' : '#FEF3C7',
                      color: selectedMechanic.verificationStatus === 'approved' ? '#166534' : selectedMechanic.verificationStatus === 'rejected' ? '#991B1B' : '#92400E',
                    }}>
                      {selectedMechanic.verificationStatus === 'approved' ? 'Verified Fleet Partner' : selectedMechanic.verificationStatus === 'rejected' ? 'Application Declined' : 'Application Under Review'}
                    </span>
                    <h2 style={styles.inspectorName}>{selectedMechanic.name || 'Mechanic Partner'}</h2>
                    <p style={styles.inspectorMeta}>
                      ID: {selectedMechanic._id} • Registered {new Date(selectedMechanic.createdAt || Date.now()).toLocaleDateString('en-IN')}
                    </p>
                  </div>

                  {/* Primary Decision Actions */}
                  <div style={styles.decisionActionRow}>
                    {selectedMechanic.verificationStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => triggerDecisionModal('approve', selectedMechanic)}
                        style={styles.approveBtn}
                      >
                        <CheckCircle2 size={16} /> Approve Partner
                      </button>
                    )}
                    {selectedMechanic.verificationStatus !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => triggerDecisionModal('reject', selectedMechanic)}
                        style={styles.rejectBtn}
                      >
                        <XCircle size={16} /> Reject with Reason
                      </button>
                    )}
                    {selectedMechanic.verificationStatus === 'approved' && (
                      <span style={{ fontSize: '0.82rem', color: '#16A34A', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <ShieldCheck size={16} /> Authorized for Roadside Duty
                      </span>
                    )}
                  </div>
                </div>

                {/* Profile Overview Matrix */}
                <div style={styles.profileMatrixGrid}>
                  <div style={styles.profileInfoBox}>
                    <span style={styles.infoLabel}>Contact Number</span>
                    <strong style={styles.infoValue}>{selectedMechanic.phone}</strong>
                  </div>
                  <div style={styles.profileInfoBox}>
                    <span style={styles.infoLabel}>Workshop Name</span>
                    <strong style={styles.infoValue}>
                      {selectedMechanic.shopName || selectedMechanic.workshopName || 'N/A'}
                    </strong>
                  </div>
                  <div style={styles.profileInfoBox}>
                    <span style={styles.infoLabel}>Service Vehicles</span>
                    <strong style={styles.infoValue}>
                      {Array.isArray(selectedMechanic.ownVehicleTypes) && selectedMechanic.ownVehicleTypes.length > 0
                        ? selectedMechanic.ownVehicleTypes.map(v => v.toUpperCase()).join(', ')
                        : (selectedMechanic.ownVehicleType || 'BIKE').toUpperCase()}
                    </strong>
                  </div>
                  <div style={styles.profileInfoBox}>
                    <span style={styles.infoLabel}>Experience</span>
                    <strong style={styles.infoValue}>{selectedMechanic.experienceYears ?? 0} Years</strong>
                  </div>
                </div>

                {/* Workshop Address & Vehicle */}
                <div style={{ ...styles.profileMatrixGrid, marginTop: '0.75rem' }}>
                  <div style={{ ...styles.profileInfoBox, gridColumn: 'span 2' }}>
                    <span style={styles.infoLabel}>Workshop Physical Address</span>
                    <p style={{ ...styles.infoValue, fontWeight: '500', fontSize: '0.85rem' }}>
                      {selectedMechanic.shopAddress || selectedMechanic.address || 'Address not specified'}
                    </p>
                  </div>
                  <div style={styles.profileInfoBox}>
                    <span style={styles.infoLabel}>Primary Service Plate</span>
                    <strong style={styles.infoValue}>
                      {selectedMechanic.ownVehicleNumber || 'Plate N/A'}
                    </strong>
                  </div>
                  <div style={styles.profileInfoBox}>
                    <span style={styles.infoLabel}>Identity Numbers</span>
                    <span style={{ fontSize: '0.82rem', color: 'var(--foreground)' }}>
                      Aadhaar: {selectedMechanic.aadharNumber || 'On file'}
                      {selectedMechanic.drivingLicenceNo ? ` • DL: ${selectedMechanic.drivingLicenceNo}` : ''}
                    </span>
                  </div>
                </div>

                {/* Mechanical Skills Badges */}
                <div style={{ marginTop: '1.25rem' }}>
                  <h4 style={styles.sectionHeader}>Declared Skills & Service Capabilities</h4>
                  <div style={styles.skillsTagRow}>
                    {selectedMechanic.skills && selectedMechanic.skills.length > 0 ? (
                      selectedMechanic.skills.map((skill, idx) => (
                        <span key={idx} style={styles.skillTag}>
                          <Wrench size={12} color="var(--primary)" />
                          <span>{skill.replace(/_/g, ' ')}</span>
                        </span>
                      ))
                    ) : (
                      <span style={{ color: 'var(--muted-foreground)', fontSize: '0.85rem' }}>
                        No specific skills declared.
                      </span>
                    )}
                  </div>
                </div>

                {/* Document Verification Gallery */}
                <div style={{ marginTop: '1.5rem' }}>
                  <h4 style={styles.sectionHeader}>
                    Submitted Documents ({selectedMechanic.documents?.length || 0})
                  </h4>

                  {selectedMechanic.documents && selectedMechanic.documents.length > 0 ? (
                    <div style={styles.docsGrid}>
                      {selectedMechanic.documents.map((doc, idx) => {
                        const fileUrl = getFullFileUrl(doc.fileUrl);
                        const isPdf = doc.fileUrl?.toLowerCase().endsWith('.pdf');
                        const docLabel =
                          doc.type === 'aadhar'
                            ? 'Aadhaar Identity Card'
                            : doc.type === 'driving_licence'
                            ? 'Commercial Driving Licence'
                            : doc.type === 'workshop_photo'
                            ? 'Workshop / Garage Proof'
                            : doc.type === 'toolkit_photo'
                            ? 'Mobile Toolkit Inspection'
                            : doc.type === 'police_clearance'
                            ? 'Police Clearance Certificate'
                            : 'Supporting Document';

                        return (
                          <div key={idx} style={styles.docCard}>
                            <div style={styles.docCardTop}>
                              <div>
                                <h5 style={styles.docCardTitle}>{docLabel}</h5>
                                <span style={styles.docCardMeta}>
                                  Uploaded: {new Date(doc.uploadedAt || Date.now()).toLocaleDateString('en-IN')}
                                </span>
                              </div>
                              <span style={styles.docStatusPill}>
                                {doc.status?.toUpperCase() || 'PENDING'}
                              </span>
                            </div>

                            {/* Thumbnail or PDF Preview */}
                            <div style={styles.docThumbnailContainer}>
                              {isPdf ? (
                                <div style={styles.pdfPlaceholder}>
                                  <FileText size={36} color="var(--primary)" />
                                  <span style={{ fontSize: '0.75rem', fontWeight: '600' }}>PDF DOCUMENT</span>
                                </div>
                              ) : doc.fileUrl ? (
                                <SecureImage
                                  src={doc.fileUrl}
                                  alt={docLabel}
                                  style={styles.docThumbnailImg}
                                />
                              ) : (
                                <div style={styles.pdfPlaceholder}>
                                  <FileText size={32} color="#94A3B8" />
                                  <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>No preview</span>
                                </div>
                              )}
                            </div>

                            {/* Inspect Action */}
                            <button
                              type="button"
                              onClick={() => openForensicInspector(doc)}
                              style={styles.inspectBtn}
                            >
                              <ZoomIn size={14} /> Forensic Zoom & Inspect
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={styles.noDocsBox}>
                      <AlertCircle size={20} color="#D97706" />
                      <p style={{ fontSize: '0.88rem', color: '#92400E' }}>
                        This applicant has not uploaded document files yet.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div style={styles.noSelectionBox}>
                <FileSearch size={42} color="#94A3B8" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--foreground)' }}>
                  Select an Application to Inspect
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--muted-foreground)', maxWidth: '380px' }}>
                  Choose a pending applicant from the left moderation queue to inspect their documents, workshop details, and mechanical credentials.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── FORENSIC ZOOM INSPECTOR MODAL ─────────────────────────────────── */}
      {inspectingDoc && (
        <div style={styles.modalOverlay}>
          <div style={styles.forensicModalCard}>
            {/* Modal Header */}
            <div style={styles.forensicModalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ZoomIn size={20} color="var(--primary)" />
                <div>
                  <h3 style={styles.forensicModalTitle}>
                    {inspectingDoc.type === 'aadhar'
                      ? 'Aadhaar Identity Card Inspection'
                      : inspectingDoc.type === 'driving_licence'
                      ? 'Commercial Driving Licence Inspection'
                      : inspectingDoc.type === 'workshop_photo'
                      ? 'Workshop Proof Inspection'
                      : inspectingDoc.type === 'toolkit_photo'
                      ? 'Toolkit Equipment Inspection'
                      : inspectingDoc.type === 'police_clearance'
                      ? 'Police Background Certificate'
                      : 'KYC Document Inspector'}
                  </h3>
                  <span style={styles.forensicModalSub}>
                    High-resolution forensic inspector • Zoom up to 4x • Rotate 90°
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div style={styles.forensicControls}>
                <button
                  type="button"
                  style={styles.zoomCtrlBtn}
                  onClick={() => setZoomLevel((prev) => (prev < 4 ? prev + 1 : 1))}
                  title="Cycle zoom levels (1x to 4x)"
                >
                  <ZoomIn size={14} /> {zoomLevel}x
                </button>
                <button
                  type="button"
                  style={styles.zoomCtrlBtn}
                  onClick={() => setRotation((prev) => (prev + 90) % 360)}
                  title="Rotate 90 degrees clockwise"
                >
                  <RotateCw size={14} /> {rotation}°
                </button>
                <button
                  type="button"
                  style={styles.zoomCtrlBtn}
                  onClick={() => {
                    setZoomLevel(1);
                    setRotation(0);
                  }}
                  title="Reset view"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenFull(inspectingDoc)}
                  disabled={isOpeningFull}
                  style={styles.zoomCtrlBtn}
                  title="Open original file in new window via authenticated blob"
                >
                  {isOpeningFull ? (
                    <Loader2 size={14} style={styles.spinIcon} />
                  ) : (
                    <ExternalLink size={14} />
                  )}
                  <span>Open Full</span>
                </button>
                <button
                  type="button"
                  onClick={closeForensicInspector}
                  style={styles.closeModalBtn}
                  title="Close Inspector"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Document Inspection Canvas */}
            <div style={styles.inspectionCanvas}>
              <ForensicCanvas doc={inspectingDoc} zoomLevel={zoomLevel} rotation={rotation} />
            </div>
          </div>
        </div>
      )}

      {/* ─── DECISION MODAL (APPROVE / REJECT) ──────────────────────────────── */}
      {decisionModal.isOpen && (
        <div style={styles.modalOverlay}>
          <div style={styles.decisionModalCard}>
            <div style={styles.decisionModalHeader}>
              <div
                style={{
                  ...styles.decisionIconCircle,
                  backgroundColor: decisionModal.action === 'approve' ? '#DCFCE7' : '#FEE2E2',
                }}
              >
                {decisionModal.action === 'approve' ? (
                  <CheckCircle2 size={28} color="#16A34A" />
                ) : (
                  <XCircle size={28} color="#DC2626" />
                )}
              </div>
              <h3 style={styles.decisionModalTitle}>
                {decisionModal.action === 'approve' ? 'Approve Service Partner' : 'Reject KYC Application'}
              </h3>
              <p style={styles.decisionModalDesc}>
                {decisionModal.action === 'approve'
                  ? `Confirm approval for ${decisionModal.mechanic?.name || 'this mechanic'}. This will issue the Verified Partner Badge and allow going on-duty to accept breakdown alerts.`
                  : `Please specify the defect reason for declining ${decisionModal.mechanic?.name || 'this application'}. This reason will be displayed to the mechanic so they can correct their documents.`}
              </p>
            </div>

            {decisionModal.action === 'reject' && (
              <div style={{ marginTop: '1rem' }}>
                <label style={styles.decisionLabel}>
                  Rejection Reason (Displayed to Mechanic) <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Aadhaar card photo is blurry. Please upload a clear color photo showing address. Driving licence expired."
                  style={styles.rejectionTextarea}
                />
              </div>
            )}

            <div style={styles.decisionModalActions}>
              <button
                type="button"
                onClick={closeDecisionModal}
                disabled={isProcessingDecision}
                style={styles.cancelBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDecision}
                disabled={isProcessingDecision}
                style={{
                  ...styles.confirmBtn,
                  backgroundColor: decisionModal.action === 'approve' ? '#16A34A' : '#DC2626',
                }}
              >
                {isProcessingDecision ? (
                  <>
                    <Loader2 size={16} style={styles.spinIcon} />
                    <span>Persisting Decision...</span>
                  </>
                ) : decisionModal.action === 'approve' ? (
                  'Confirm & Authorize Partner'
                ) : (
                  'Confirm Rejection'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN TOKENS & STYLES (Strict index.css Master System)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  pageWrapper: {
    minHeight: 'calc(100vh - 70px)',
    backgroundColor: 'var(--canvas)',
    padding: 'clamp(1rem, 2.5vw, 2rem) 1rem',
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: '1.25rem 1.5rem',
    boxShadow: 'var(--shadow-soft)',
    marginBottom: '1rem',
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  headerIconBox: {
    width: '44px',
    height: '44px',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontSize: 'clamp(1.15rem, 2.2vw, 1.35rem)',
    fontWeight: '800',
    color: 'var(--foreground)',
  },
  subtitle: {
    fontSize: '0.85rem',
    color: 'var(--muted-foreground)',
    marginTop: '2px',
  },
  queueBadge: {
    padding: '2px 8px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontSize: '0.72rem',
    fontWeight: '800',
  },
  overviewLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 12px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    backgroundColor: '#FFFFFF',
    color: 'var(--foreground)',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
  refreshBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 12px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  spinIcon: {
    animation: 'spin 1s linear infinite',
  },
  feedbackBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 14px',
    backgroundColor: '#DCFCE7',
    borderRadius: 'var(--radius-md)',
    marginBottom: '1rem',
  },
  feedbackText: {
    fontSize: '0.88rem',
    color: '#166534',
    fontWeight: '600',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 14px',
    backgroundColor: '#FEE2E2',
    borderRadius: 'var(--radius-md)',
    marginBottom: '1rem',
  },
  errorText: {
    fontSize: '0.85rem',
    color: '#991B1B',
    fontWeight: '500',
  },
  workstationGrid: {
    display: 'grid',
    gridTemplateColumns: '320px 1fr',
    gap: '1rem',
    alignItems: 'start',
  },
  queueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: '1rem',
    boxShadow: 'var(--shadow-soft)',
    height: 'calc(100vh - 180px)',
    display: 'flex',
    flexDirection: 'column',
  },
  queueCardHeader: {
    marginBottom: '0.75rem',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 10px',
    height: '38px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--canvas)',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    fontSize: '0.85rem',
    width: '100%',
    color: 'var(--foreground)',
  },
  queueList: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    paddingRight: '2px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '3rem 1rem',
    textAlign: 'center',
    gap: '8px',
  },
  emptyHeading: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: 'var(--foreground)',
  },
  emptyText: {
    fontSize: '0.8rem',
    color: 'var(--muted-foreground)',
  },
  queueItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '12px',
    borderRadius: 'var(--radius-lg)',
    border: '1px solid',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  queueItemHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  applicantName: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: 'var(--foreground)',
  },
  pendingChip: {
    padding: '2px 6px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontSize: '0.68rem',
    fontWeight: '700',
  },
  queueItemDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  queueDetailRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '0.78rem',
    color: 'var(--muted-foreground)',
  },
  truncateText: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '220px',
  },
  inspectorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: '1.5rem',
    boxShadow: 'var(--shadow-soft)',
    minHeight: 'calc(100vh - 180px)',
  },
  inspectorHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '1rem',
    paddingBottom: '1.25rem',
    borderBottom: '1px solid var(--border)',
  },
  inspectorBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontSize: '0.72rem',
    fontWeight: '800',
    marginBottom: '4px',
  },
  inspectorName: {
    fontSize: '1.35rem',
    fontWeight: '800',
    color: 'var(--foreground)',
  },
  inspectorMeta: {
    fontSize: '0.8rem',
    color: 'var(--muted-foreground)',
    marginTop: '2px',
  },
  decisionActionRow: {
    display: 'flex',
    gap: '8px',
  },
  approveBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 18px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: '#16A34A',
    color: '#FFFFFF',
    fontSize: '0.88rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  rejectBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 16px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: '#FFFFFF',
    border: '1px solid #DC2626',
    color: '#DC2626',
    fontSize: '0.88rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  profileMatrixGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '0.75rem',
    marginTop: '1.25rem',
  },
  profileInfoBox: {
    padding: '10px 12px',
    backgroundColor: 'var(--canvas)',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  infoLabel: {
    fontSize: '0.72rem',
    color: 'var(--muted-foreground)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  infoValue: {
    fontSize: '0.9rem',
    color: 'var(--foreground)',
  },
  sectionHeader: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: 'var(--foreground)',
    marginBottom: '8px',
  },
  skillsTagRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  skillTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '5px 10px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--primary-soft)',
    color: 'var(--foreground)',
    fontSize: '0.8rem',
    fontWeight: '600',
  },
  docsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '1rem',
  },
  docCard: {
    backgroundColor: 'var(--canvas)',
    borderRadius: 'var(--radius-lg)',
    border: '1px solid var(--border)',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  docCardTop: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '6px',
  },
  docCardTitle: {
    fontSize: '0.88rem',
    fontWeight: '700',
    color: 'var(--foreground)',
  },
  docCardMeta: {
    fontSize: '0.72rem',
    color: 'var(--muted-foreground)',
    display: 'block',
  },
  docStatusPill: {
    padding: '2px 6px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontSize: '0.68rem',
    fontWeight: '700',
  },
  docThumbnailContainer: {
    width: '100%',
    height: '140px',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docThumbnailImg: {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
  },
  pdfPlaceholder: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
  },
  inspectBtn: {
    width: '100%',
    height: '36px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    backgroundColor: '#FFFFFF',
    color: 'var(--foreground)',
    fontSize: '0.82rem',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    cursor: 'pointer',
  },
  noDocsBox: {
    padding: '14px',
    backgroundColor: '#FFFBEB',
    borderRadius: 'var(--radius-md)',
    border: '1px solid #FDE68A',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  noSelectionBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '400px',
    textAlign: 'center',
    gap: '10px',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    zIndex: 1000,
    backdropFilter: 'blur(3px)',
  },
  forensicModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    maxWidth: '960px',
    width: '100%',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: 'var(--shadow-modal)',
  },
  forensicModalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 1.25rem',
    borderBottom: '1px solid var(--border)',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },
  forensicModalTitle: {
    fontSize: '1.05rem',
    fontWeight: '700',
    color: 'var(--foreground)',
  },
  forensicModalSub: {
    fontSize: '0.75rem',
    color: 'var(--muted-foreground)',
  },
  forensicControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  zoomCtrlBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 10px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--canvas)',
    fontSize: '0.78rem',
    fontWeight: '600',
    color: 'var(--foreground)',
    cursor: 'pointer',
  },
  closeModalBtn: {
    padding: '6px',
    borderRadius: 'var(--radius-sm)',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748B',
    cursor: 'pointer',
  },
  inspectionCanvas: {
    flex: 1,
    overflow: 'auto',
    padding: '1.5rem',
    backgroundColor: '#0F172A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '480px',
  },
  imageCanvasViewport: {
    overflow: 'auto',
    maxWidth: '100%',
    maxHeight: '65vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvasImg: {
    maxWidth: '100%',
    maxHeight: '60vh',
    objectFit: 'contain',
    transformOrigin: 'center center',
  },
  decisionModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    maxWidth: '460px',
    width: '100%',
    padding: '1.75rem',
    boxShadow: 'var(--shadow-modal)',
  },
  decisionModalHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  decisionIconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: 'var(--radius-full)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem',
  },
  decisionModalTitle: {
    fontSize: '1.2rem',
    fontWeight: '800',
    color: 'var(--foreground)',
  },
  decisionModalDesc: {
    fontSize: '0.85rem',
    color: 'var(--muted-foreground)',
    marginTop: '6px',
    lineHeight: '1.45',
  },
  decisionLabel: {
    fontSize: '0.82rem',
    fontWeight: '600',
    color: 'var(--foreground)',
    marginBottom: '4px',
    display: 'block',
  },
  rejectionTextarea: {
    width: '100%',
    padding: '8px 10px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    fontSize: '0.85rem',
    color: 'var(--foreground)',
    outline: 'none',
    boxSizing: 'border-box',
    resize: 'vertical',
  },
  decisionModalActions: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '8px',
    marginTop: '1.5rem',
  },
  cancelBtn: {
    padding: '9px 16px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    backgroundColor: '#FFFFFF',
    color: 'var(--foreground)',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  confirmBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '9px 18px',
    borderRadius: 'var(--radius-md)',
    border: 'none',
    color: '#FFFFFF',
    fontSize: '0.85rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
};
