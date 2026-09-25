import React from 'react';
import { Link } from 'react-router-dom';
import { FileCheck, UploadCloud, ShieldCheck, ArrowRight } from 'lucide-react';

export default function KYCPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <FileCheck size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 8 • Day 24</span>
        <h1 style={styles.title}>Mechanic Onboarding & KYC</h1>
        <p style={styles.subtitle}>
          Multi-step digital verification form: Aadhaar DigiLocker, Commercial DL, and toolkit inspection.
        </p>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Verification Steps:</p>
          <ul style={styles.specList}>
            <li>Step 1: Workshop Profile & Contact Details</li>
            <li>Step 2: Vehicle Specialization Checkboxes (2W, 4W, EV, Heavy)</li>
            <li>Step 3: Aadhaar Card DigiLocker Document Upload</li>
            <li>Step 4: Commercial Driving Licence (DL) Front & Back</li>
            <li>Step 5: Mobile Toolkit & Service Vehicle Photo</li>
            <li>Step 6: Police Background Clearance Certificate</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to="/mechanic/dashboard" style={styles.primaryButton}>
            Go to Mechanic Dashboard <ArrowRight size={18} />
          </Link>
          <Link to="/" style={styles.secondaryButton}>
            Back to Role Switcher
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
    maxWidth: '520px',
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
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: '0.875rem',
    color: '#64748B',
    marginBottom: '1.5rem',
    lineHeight: '1.5'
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
