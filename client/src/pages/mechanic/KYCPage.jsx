/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/KYCPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS SCREEN?
 * This is Stitch Screen 8 (Day 24) — Mechanic Onboarding & KYC Verification.
 * Professional roadside emergency networks (like RapidFix) require mandatory
 * government identity verification, commercial driving license validation, and
 * equipment inspections before a service provider can broadcast their GPS location
 * or receive emergency breakdown alerts.
 *
 * WHY IS MULTI-DEVICE RESPONSIVENESS CRITICAL HERE?
 * 1. Mobile Phone (Mechanic on the Field / Workshop):
 *    - Service mechanics on motorcycles or in garages upload photos of their
 *      Aadhaar and toolkits directly from smartphone browsers.
 *    - Zero horizontal overflow, touch-friendly file targets, and full-width buttons.
 * 2. Tablet / iPad (Workshop Front Desk / Supervisor):
 *    - Garage managers onboarding a fleet of 5 mechanics simultaneously view
 *      the 6 verification checkpoints in a clean 2-column grid.
 * 3. Desktop / Laptop (Admin / Partner Support Operator):
 *    - Broad, readable 820px card layout without feeling stranded or cramped.
 * ============================================================================
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { 
  FileCheck, 
  UploadCloud, 
  ShieldCheck, 
  ArrowRight, 
  Wrench, 
  CreditCard, 
  Camera, 
  CheckCircle2, 
  Building2,
  Car
} from 'lucide-react';

export default function KYCPage() {
  const kycSteps = [
    {
      num: '01',
      title: 'Workshop Profile',
      desc: 'Garage name, registered address, and 24/7 helpline number.',
      icon: Building2,
      status: 'Ready'
    },
    {
      num: '02',
      title: 'Vehicle Specializations',
      desc: 'Two-Wheeler, Hatchback/Sedan, SUV/EV, and Heavy Commercial.',
      icon: Car,
      status: 'Ready'
    },
    {
      num: '03',
      title: 'Aadhaar DigiLocker',
      desc: 'Instant OTP-based KYC fetch via UIDAI government DigiLocker.',
      icon: CreditCard,
      status: 'Encrypted'
    },
    {
      num: '04',
      title: 'Commercial DL (Badge)',
      desc: 'Front & back upload of Transport Authority Driving Licence.',
      icon: ShieldCheck,
      status: 'Required'
    },
    {
      num: '05',
      title: 'Mobile Toolkit & Van',
      desc: 'High-res photos of hydraulic jack, impact wrench, and vehicle.',
      icon: Camera,
      status: 'Required'
    },
    {
      num: '06',
      title: 'Police Clearance',
      desc: 'State police department verification certificate or receipt.',
      icon: FileCheck,
      status: 'Mandatory'
    }
  ];

  return (
    <div className="responsive-page-container" style={styles.pageWrapper}>
      <div className="responsive-page-centered" style={{ width: '100%' }}>
        <div className="responsive-card" style={styles.mainCard}>
          {/* Header Icon & Stitch Screen Badge */}
          <div style={styles.header}>
            <div style={styles.iconCircle}>
              <FileCheck size={30} color="#1D4ED8" />
            </div>
            <span style={styles.screenBadge}>Stitch Screen 8 • Day 24</span>
            <h1 style={styles.title}>Mechanic Onboarding & KYC</h1>
            <p style={styles.subtitle}>
              Complete digital verification pipeline: UIDAI DigiLocker, Commercial Driving Licence,
              and toolkit inspection for roadside dispatch authorization.
            </p>
          </div>

          {/* 6-Step Verification Matrix (Responsive 2-Col Grid on Tablet/Desktop, 1-Col on Mobile) */}
          <div className="responsive-grid-2" style={{ marginBottom: '1.5rem', gap: '1rem' }}>
            {kycSteps.map((step) => {
              const IconComp = step.icon;
              return (
                <div key={step.num} style={styles.stepItemCard}>
                  <div style={styles.stepHeader}>
                    <div style={styles.stepIconWrap}>
                      <IconComp size={18} color="#1D4ED8" />
                    </div>
                    <span style={styles.stepBadge}>{step.status}</span>
                  </div>
                  <h3 style={styles.stepTitle}>
                    <span style={styles.stepNum}>{step.num}.</span> {step.title}
                  </h3>
                  <p style={styles.stepDesc}>{step.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Verification SLA Guarantee Banner */}
          <div style={styles.slaBanner}>
            <CheckCircle2 size={18} color="#059669" style={{ flexShrink: 0 }} />
            <span style={styles.slaText}>
              <strong>IRDAI & RTO Compliant:</strong> Documents verified within 2 to 4 business hours by RapidFix operations moderators.
            </span>
          </div>

          {/* Action Button Group (Stack on mobile, row on tablet/desktop) */}
          <div className="responsive-button-group" style={styles.actions}>
            <Link to="/mechanic/dashboard" style={styles.primaryButton}>
              Go to Mechanic Dashboard <ArrowRight size={18} />
            </Link>
            <Link to="/" style={styles.secondaryButton}>
              Back to Role Switcher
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
    backgroundColor: '#FAF8FF'
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: 'clamp(1.25rem, 3.5vw, 2.5rem)',
    maxWidth: '820px',
    width: '100%',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.75rem'
  },
  iconCircle: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: '#EFF6FF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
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
    fontSize: 'clamp(1.25rem, 2.5vw, 1.65rem)',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: 'clamp(0.8rem, 1.8vw, 0.9rem)',
    color: '#64748B',
    maxWidth: '580px',
    margin: '0 auto',
    lineHeight: '1.5'
  },
  stepItemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
    padding: '1rem',
    textAlign: 'left'
  },
  stepHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem'
  },
  stepIconWrap: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepBadge: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    padding: '0.15rem 0.5rem',
    borderRadius: '6px'
  },
  stepTitle: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 0.25rem'
  },
  stepNum: {
    color: 'var(--primary)'
  },
  stepDesc: {
    fontSize: '0.78rem',
    color: '#64748B',
    margin: 0,
    lineHeight: '1.4'
  },
  slaBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    backgroundColor: 'var(--success-soft)',
    border: '1px solid #BBF7D0',
    borderRadius: '10px',
    padding: '0.75rem 1rem',
    marginBottom: '1.5rem',
    textAlign: 'left'
  },
  slaText: {
    fontSize: '0.78rem',
    color: 'var(--success)',
    fontWeight: '600',
    lineHeight: '1.4'
  },
  actions: {
    display: 'flex',
    gap: '0.75rem'
  },
  primaryButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    minHeight: '44px',
    padding: '0.75rem 1.25rem',
    backgroundColor: 'var(--primary)',
    color: 'var(--primary-foreground)',
    fontWeight: '700',
    fontSize: '0.875rem',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: 'var(--shadow-soft)'
  },
  secondaryButton: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '44px',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    fontWeight: '600',
    fontSize: '0.875rem',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};

