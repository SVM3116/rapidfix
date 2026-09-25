import React from 'react';
import { Link } from 'react-router-dom';
import { Car, Clock, ShieldCheck, ChevronRight, PlusCircle, ArrowLeft } from 'lucide-react';

export default function HistoryPage() {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Car size={32} color="#1D4ED8" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 7 • Day 26</span>
        <h1 style={styles.title}>Saved Vehicles & Service Garage</h1>
        <p style={styles.subtitle}>
          Manage your saved vehicles, view breakdown timeline history, and download past tax invoices.
        </p>

        {/* Saved Vehicle Card */}
        <div style={styles.vehicleCard}>
          <div style={styles.vehicleInfo}>
            <p style={styles.vehicleName}>Hyundai Creta SX (Petrol)</p>
            <p style={styles.vehicleReg}>KA-01-AB-1234 • Default Vehicle</p>
          </div>
          <span style={styles.defaultBadge}>Active</span>
        </div>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>Garage & History Modules:</p>
          <ul style={styles.specList}>
            <li>Multi-vehicle switcher & "Add New Vehicle" modal</li>
            <li>Chronological service timeline with mechanic profile links</li>
            <li>Breakdown issue tags, labor & consumables line items</li>
            <li>Instant "Download A4 Tax Invoice" action</li>
          </ul>
        </div>

        <div style={styles.actions}>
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
    marginBottom: '1.25rem',
    lineHeight: '1.5'
  },
  vehicleCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '0.85rem 1rem',
    textAlign: 'left',
    marginBottom: '1.25rem'
  },
  vehicleInfo: {
    display: 'flex',
    flexDirection: 'column'
  },
  vehicleName: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 0.2rem'
  },
  vehicleReg: {
    fontSize: '0.75rem',
    color: '#64748B',
    margin: 0
  },
  defaultBadge: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: '#059669',
    backgroundColor: '#ECFDF5',
    padding: '0.25rem 0.6rem',
    borderRadius: '9999px',
    border: '1px solid #A7F3D0'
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
    width: '100%',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#EA580C',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(234, 88, 12, 0.25)'
  },
  secondaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    width: '100%',
    padding: '0.65rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontWeight: '500',
    borderRadius: '12px',
    textDecoration: 'none'
  }
};
