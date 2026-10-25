/**
 * ============================================================================
 * FILE: client/src/pages/admin/AdminKYCPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is Stitch Screen 15 (Day 25) — Admin KYC Moderation Inspector.
 * Operations administrators inspect mechanic onboarding documents: side-by-side
 * Aadhaar DigiLocker records vs State Commercial Driving Licences, with
 * forensic zoom (1x to 4x), rotation (90°), and OCR confidence matching.
 *
 * WHY IS MULTI-DEVICE RESPONSIVENESS CRITICAL HERE?
 * 1. Desktop / Large Display (Primary Moderation Workstation):
 *    - Broad document inspector panel with interactive zoom & rotation controls.
 *    - 2-column moderation checklist displaying OCR verification parameters.
 * 2. Tablet / iPad (Supervisor Review):
 *    - High-density verification view with comfortable tap targets for zoom/rotate.
 * 3. Mobile Phone (On-The-Go Rapid Approval):
 *    - Zero horizontal overflow, wrapped controls, and full-width touch actions.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ZoomIn, RotateCw, CheckCircle2, XCircle, ShieldCheck, ArrowRight, FileSearch, Check, ShieldAlert } from 'lucide-react';

export default function AdminKYCPage() {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);

  const moderationItems = [
    {
      title: 'Aadhaar DigiLocker vs DL',
      desc: 'UIDAI official database fetch cross-matched with RTO Commercial Driving Licence.',
      status: '98.4% OCR Match'
    },
    {
      title: 'Forensic Zoom Inspection',
      desc: 'Inspect holograms, micro-print text, and digital government watermarks at up to 4x.',
      status: 'Active HUD'
    },
    {
      title: 'Approval Authorization',
      desc: 'Sets verificationStatus: approved, unlocks verified badge, and enables GPS broadcast.',
      status: '1-Click Action'
    },
    {
      title: 'Defect Rejection Pipeline',
      desc: 'Notifies mechanic via SMS and push notification to re-upload clear unblurred photos.',
      status: 'Audit Logged'
    }
  ];

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.mainCard}>
          {/* Header Icon & Stitch Screen Badge */}
          <div style={styles.header}>
            <div style={styles.iconCircle}>
              <ZoomIn size={28} color="var(--primary)" />
            </div>
            <span style={styles.screenBadge}>Stitch Screen 15 • Day 25</span>
            <h1 style={styles.title}>Admin KYC Moderation Inspector</h1>
            <p style={styles.subtitle}>
              Side-by-side Aadhaar DigiLocker vs Commercial Driving Licence validation
              with forensic zoom and OCR confidence matching.
            </p>
          </div>

          {/* Forensic Zoom Controls & Document Simulation Box */}
          <div style={styles.forensicContainer}>
            <div style={styles.forensicHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <FileSearch size={16} color="var(--primary)" />
                <span style={styles.forensicTitle}>Forensic Document Inspector</span>
              </div>
              <div style={styles.forensicControls}>
                <button 
                  type="button" 
                  style={styles.controlBtn}
                  onClick={() => setZoomLevel(prev => (prev < 4 ? prev + 1 : 1))}
                >
                  <ZoomIn size={14} /> Zoom: {zoomLevel}x
                </button>
                <button 
                  type="button" 
                  style={styles.controlBtn}
                  onClick={() => setRotation(prev => (prev + 90) % 360)}
                >
                  <RotateCw size={14} /> Rotate: {rotation}°
                </button>
              </div>
            </div>

            <div style={{
              ...styles.docMockBox,
              transform: `scale(${1 + (zoomLevel - 1) * 0.05}) rotate(${rotation}deg)`,
              transition: 'transform 0.2s ease'
            }}>
              <p style={styles.docText}>
                [Aadhaar Card: Ramesh Kumar Raju • UIDAI Verified ✓ • 98.4% OCR Match with DL #KA052021008429]
              </p>
            </div>
          </div>

          {/* Moderation Checklist Grid (Responsive 2-Col Grid) */}
          <div className="responsive-grid-2" style={{ marginBottom: '1.5rem', gap: '0.75rem' }}>
            {moderationItems.map((item, idx) => (
              <div key={idx} style={styles.moderationCard}>
                <div style={styles.modHeader}>
                  <h4 style={styles.modTitle}>{item.title}</h4>
                  <span style={styles.modBadge}>{item.status}</span>
                </div>
                <p style={styles.modDesc}>{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Action Buttons (Responsive Button Group: Row on Desktop/Tablet, Full-width Stack on Mobile) */}
          <div className="responsive-button-group" style={styles.actions}>
            <Link to="/admin/dispatches" style={styles.primaryButton}>
              View Citywide Dispatches Matrix (Screen 16) <ArrowRight size={18} />
            </Link>
            <Link to="/admin" style={styles.secondaryButton}>
              Back to Admin Overview
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: {
    minHeight: 'calc(100vh - 70px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'clamp(1rem, 3vw, 2.5rem) 1rem',
    backgroundColor: 'var(--canvas)'
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '820px',
    width: '100%',
    boxShadow: 'var(--shadow-soft)'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.5rem'
  },
  iconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    padding: '0.25rem 0.75rem',
    borderRadius: '9999px',
    marginBottom: '0.75rem'
  },
  title: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 'clamp(1.25rem, 2.5vw, 1.6rem)',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: 'clamp(0.8rem, 1.8vw, 0.9rem)',
    color: 'var(--muted-foreground)',
    maxWidth: '560px',
    margin: '0 auto',
    lineHeight: '1.5'
  },
  forensicContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-lg)',
    border: '1px solid var(--border)',
    padding: 'clamp(0.85rem, 2.5vw, 1.25rem)',
    marginBottom: '1.5rem',
    boxShadow: 'var(--shadow-soft)'
  },
  forensicHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginBottom: '0.75rem'
  },
  forensicTitle: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#334155'
  },
  forensicControls: {
    display: 'flex',
    gap: '0.4rem'
  },
  controlBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    border: '1px solid #BFDBFE',
    borderRadius: '6px',
    padding: '0.35rem 0.65rem',
    cursor: 'pointer'
  },
  docMockBox: {
    backgroundColor: 'var(--primary)',
    borderRadius: '8px',
    padding: 'clamp(1rem, 3vw, 1.5rem)',
    textAlign: 'center',
    overflow: 'hidden',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.12)'
  },
  docText: {
    fontSize: 'clamp(0.72rem, 1.8vw, 0.825rem)',
    fontFamily: 'monospace',
    color: '#38BDF8',
    margin: 0,
    lineHeight: '1.5'
  },
  moderationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border)',
    padding: '0.85rem',
    textAlign: 'left',
    boxShadow: 'var(--shadow-soft)'
  },
  modHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.25rem'
  },
  modTitle: {
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: 0
  },
  modBadge: {
    fontSize: '0.68rem',
    fontWeight: '700',
    color: 'var(--success)',
    backgroundColor: 'var(--success-soft)',
    padding: '0.15rem 0.45rem',
    borderRadius: '4px'
  },
  modDesc: {
    fontSize: '0.75rem',
    color: 'var(--muted-foreground)',
    margin: 0,
    lineHeight: '1.35'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  primaryButton: {
    flex: 1.2,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: 'var(--radius-md)',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.12)'
  },
  secondaryButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '48px',
    padding: '0.85rem 1.25rem',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border)',
    color: '#475569',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: 'var(--radius-md)',
    textDecoration: 'none'
  }
};

