import React from 'react';
import { Link } from 'react-router-dom';
import { Car, Clock, ShieldCheck, ChevronRight, PlusCircle, ArrowLeft } from 'lucide-react';

export default function HistoryPage() {
  return (
    <div className="responsive-page-centered">
      <div className="responsive-card" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <Car size={32} color="#1D4ED8" />
          </div>
          <span style={styles.screenBadge}>Stitch Screen 7 • Day 26</span>
          <h1 style={styles.title}>Saved Vehicles & Service Garage</h1>
          <p style={styles.subtitle}>
            Manage your registered fleet, inspect service history timelines, and download official insurance dossiers.
          </p>
        </div>

        {/* Responsive 2-Column Split: Active Vehicles + Garage Governance */}
        <div className="responsive-grid-2" style={{ marginBottom: '1.5rem' }}>
          {/* Saved Vehicle Card */}
          <div style={styles.vehicleCard}>
            <div style={styles.vehicleInfo}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <p style={styles.vehicleName}>Hyundai Creta SX (Petrol)</p>
                <span style={styles.defaultBadge}>Active Primary</span>
              </div>
              <p style={styles.vehicleReg}>Reg: KA-01-AB-1234 • FastTag Verified</p>
              <p style={styles.vehicleServiceDate}>Last RSA: Today, 14:32 • Tumkur Road NH48</p>
            </div>
          </div>

          <div style={styles.specBox}>
            <p style={styles.specTitle}>Garage & History Modules:</p>
            <ul style={styles.specList}>
              <li>Multi-vehicle switcher & "Add Vehicle" modal</li>
              <li>Chronological service timeline with mechanic audits</li>
              <li>Itemized parts, diagnostic & labor breakdown</li>
              <li>Instant "Download A4 Tax Invoice" action</li>
            </ul>
          </div>
        </div>

        <div className="responsive-button-group" style={{ justifyContent: 'center' }}>
          <Link to="/services" style={styles.primaryButton}>
            Book New Assistance Request
          </Link>
          <Link to="/" style={styles.secondaryButton}>
            <ArrowLeft size={16} /> Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  card: {
    maxWidth: '860px',
    width: '100%',
    padding: 'clamp(1.25rem, 3vw, 2.5rem)',
    boxSizing: 'border-box'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.25rem'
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
    marginBottom: '0.5rem'
  },
  title: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)',
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: '0.5rem'
  },
  subtitle: {
    fontSize: '0.9rem',
    color: '#64748B',
    maxWidth: '560px',
    margin: '0 auto',
    lineHeight: '1.5'
  },
  vehicleCard: {
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '1.25rem',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center'
  },
  vehicleInfo: {
    display: 'flex',
    flexDirection: 'column'
  },
  vehicleName: {
    fontSize: '0.95rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: 0
  },
  vehicleReg: {
    fontSize: '0.8rem',
    color: '#64748B',
    margin: '0 0 0.4rem 0'
  },
  vehicleServiceDate: {
    fontSize: '0.75rem',
    color: '#059669',
    fontWeight: '600',
    margin: 0
  },
  defaultBadge: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: '#059669',
    backgroundColor: '#ECFDF5',
    padding: '0.2rem 0.5rem',
    borderRadius: '9999px',
    border: '1px solid #A7F3D0'
  },
  specBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    padding: '1.25rem',
    border: '1px solid #E2E8F0',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  specTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#334155',
    margin: 0
  },
  specList: {
    fontSize: '0.825rem',
    color: '#64748B',
    paddingLeft: '1.2rem',
    margin: 0,
    lineHeight: '1.6'
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    backgroundColor: '#EA580C',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(234, 88, 12, 0.25)',
    transition: 'all 0.15s ease'
  },
  secondaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    padding: '0.75rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontWeight: '500',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};
