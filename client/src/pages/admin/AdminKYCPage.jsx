import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ZoomIn, RotateCw, CheckCircle2, XCircle, ShieldCheck, ArrowRight } from 'lucide-react';

export default function AdminKYCPage() {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <ZoomIn size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 15 • Day 25</span>
        <h1 style={styles.title}>Admin KYC Moderation Inspector</h1>
        <p style={styles.subtitle}>
          Side-by-side Aadhaar vs DL OCR validation with interactive Forensic Zoom modal.
        </p>

        {/* Forensic Zoom Controls Mock */}
        <div style={styles.forensicContainer}>
          <div style={styles.forensicHeader}>
            <span style={styles.forensicTitle}>Forensic Document Inspector (Modal Preview)</span>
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
          <div style={styles.docMockBox}>
            <p style={styles.docText}>
              [Aadhaar Card: Ramesh Kumar Raju • UIDAI Verified ✓ • 98.4% OCR Match with DL]
            </p>
          </div>
        </div>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Moderator Actions:</p>
          <ul style={styles.specList}>
            <li>Side-by-side Aadhaar DigiLocker vs Commercial DL comparison</li>
            <li>Pan, zoom (1x to 4x), and rotate 90° forensic inspection</li>
            <li>Approve Mechanic → Sets verificationStatus: approved & grants Verified Badge</li>
            <li>Reject with Reason → Alerts mechanic to re-upload clear documents</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to="/admin/dispatches" style={styles.primaryButton}>
            View Citywide Dispatches Matrix (Screen 16) <ArrowRight size={18} />
          </Link>
          <Link to="/admin" style={styles.secondaryButton}>
            Back to Admin Overview
          </Link>
        </div>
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
    maxWidth: '560px',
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
    fontSize: '1.4rem',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: '0.875rem',
    color: '#64748B',
    marginBottom: '1.25rem',
    lineHeight: '1.5'
  },
  forensicContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px solid #CBD5E1',
    padding: '1rem',
    marginBottom: '1.25rem'
  },
  forensicHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem'
  },
  forensicTitle: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#334155'
  },
  forensicControls: {
    display: 'flex',
    gap: '0.4rem'
  },
  controlBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontSize: '0.7rem',
    fontWeight: '600',
    color: '#1E293B',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '0.25rem 0.5rem',
    cursor: 'pointer'
  },
  docMockBox: {
    backgroundColor: '#0F172A',
    borderRadius: '8px',
    padding: '1.25rem 1rem',
    textAlign: 'center'
  },
  docText: {
    fontSize: '0.8rem',
    fontFamily: 'monospace',
    color: '#38BDF8',
    margin: 0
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
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#1D4ED8',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(29, 78, 216, 0.25)'
  },
  secondaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: '0.65rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontWeight: '500',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};
