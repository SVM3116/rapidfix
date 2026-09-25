import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Receipt, Star, HeartHandshake, ArrowRight, Download } from 'lucide-react';

export default function BillPage() {
  const { id } = useParams();

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconCircle}>
          <Receipt size={32} color="#059669" />
        </div>
        <span style={styles.screenBadge}>Stitch Screen 6 • Day 35</span>
        <h1 style={styles.title}>Itemized Bill & 5D Rating</h1>
        <p style={styles.subtitle}>
          Transparent cost breakdown, tip selection, and 5-dimension mechanic performance review.
        </p>

        <div style={styles.billBox}>
          <div style={styles.billRow}>
            <span>Base Service (Flat Tyre)</span>
            <span style={styles.billPrice}>₹250</span>
          </div>
          <div style={styles.billRow}>
            <span>Consumables (2x Puncture Strips)</span>
            <span style={styles.billPrice}>₹100</span>
          </div>
          <div style={styles.billRow}>
            <span>Platform Convenience Fee (GST Inc.)</span>
            <span style={styles.billPrice}>₹20</span>
          </div>
          <div style={styles.billDivider} />
          <div style={styles.billTotalRow}>
            <span>Total Payable</span>
            <span style={styles.billTotalPrice}>₹370</span>
          </div>
        </div>

        <div style={styles.specBox}>
          <p style={styles.specTitle}>5-Dimension Rating Review:</p>
          <ul style={styles.specList}>
            <li>Overall Star Rating (1 to 5 Stars)</li>
            <li>Punctuality & Arrival Speed</li>
            <li>Work Quality & Problem Resolved</li>
            <li>Professionalism & Politeness</li>
            <li>Pricing Transparency (No hidden demands)</li>
          </ul>
        </div>

        <div style={styles.actions}>
          <Link to={`/invoice/${id || 'test-req-1'}`} style={styles.invoiceButton}>
            <Download size={18} /> View IRDAI Tax Invoice
          </Link>
          <Link to="/history" style={styles.primaryButton}>
            Submit & View Garage History <ArrowRight size={18} />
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
    backgroundColor: '#ECFDF5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#059669',
    backgroundColor: '#ECFDF5',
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
  billBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    padding: '1rem',
    marginBottom: '1.25rem',
    border: '1px solid #E2E8F0',
    textAlign: 'left'
  },
  billRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
    color: '#475569',
    marginBottom: '0.4rem'
  },
  billPrice: {
    fontWeight: '600',
    color: '#1E293B'
  },
  billDivider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '0.6rem 0'
  },
  billTotalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  billTotalPrice: {
    color: '#059669'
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
  invoiceButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.65rem 1.25rem',
    backgroundColor: '#ECFDF5',
    color: '#059669',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    border: '1px solid #A7F3D0'
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.75rem 1.25rem',
    backgroundColor: '#EA580C',
    color: '#FFFFFF',
    fontWeight: '600',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: '0 2px 8px rgba(234, 88, 12, 0.25)'
  }
};
