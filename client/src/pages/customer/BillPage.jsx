import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Receipt, Star, HeartHandshake, ArrowRight, Download } from 'lucide-react';

export default function BillPage() {
  const { id } = useParams();

  return (
    <div className="responsive-page-centered">
      <div className="responsive-card" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <Receipt size={32} color="#059669" />
          </div>
          <span style={styles.screenBadge}>Stitch Screen 6 • Day 35</span>
          <h1 style={styles.title}>Itemized Bill & 5D Trust Rating</h1>
          <p style={styles.subtitle}>
            Transparent statutory breakdown, tip selection, and 5-dimension mechanic performance review.
          </p>
        </div>

        {/* Responsive 2-Column Split: Itemized Bill + 5D Rating Criteria */}
        <div className="responsive-grid-2" style={{ marginBottom: '1.5rem' }}>
          {/* Bill Itemization Box */}
          <div style={styles.billBox}>
            <div style={styles.billRow}>
              <span>Base Roadside Diagnostic (Flat Tyre)</span>
              <span style={styles.billPrice}>₹250.00</span>
            </div>
            <div style={styles.billRow}>
              <span>Consumables (2x Puncture Strips)</span>
              <span style={styles.billPrice}>₹100.00</span>
            </div>
            <div style={styles.billRow}>
              <span>RapidFix Tech & Safety Fee (10% Platform Tier)</span>
              <span style={styles.billPrice}>₹25.00</span>
            </div>
            <div style={styles.billRow}>
              <span>Statutory GST (18%)</span>
              <span style={styles.billPrice}>₹49.50</span>
            </div>
            <div style={styles.billDivider} />
            <div style={styles.billTotalRow}>
              <span>Total Paid via UPI</span>
              <span style={styles.billTotalPrice}>₹424.50</span>
            </div>
          </div>

          {/* 5-Dimension Rating Review */}
          <div style={styles.specBox}>
            <p style={styles.specTitle}>5-Dimension Performance Review:</p>
            <ul style={styles.specList}>
              <li>Overall Star Rating (5/5 Stars Verified)</li>
              <li>Punctuality & Arrival Speed (10 mins actual)</li>
              <li>Workmanship Quality & Problem Solved</li>
              <li>Professionalism & Politeness</li>
              <li>Zero Price Extortion Compliance (100% Upfront)</li>
            </ul>
          </div>
        </div>

        <div className="responsive-button-group" style={{ justifyContent: 'center' }}>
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
    backgroundColor: 'var(--success-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem'
  },
  screenBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--success)',
    backgroundColor: 'var(--success-soft)',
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
  billBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    padding: '1.25rem',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center'
  },
  billRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
    color: '#475569',
    marginBottom: '0.5rem'
  },
  billPrice: {
    fontWeight: '700',
    color: '#1E293B'
  },
  billDivider: {
    height: '1px',
    backgroundColor: 'var(--border)',
    margin: '0.75rem 0'
  },
  billTotalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A'
  },
  billTotalPrice: {
    color: 'var(--success)'
  },
  specBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    padding: '1.25rem',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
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
  invoiceButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.25rem',
    backgroundColor: 'var(--success-soft)',
    color: 'var(--success)',
    fontWeight: '700',
    borderRadius: '12px',
    textDecoration: 'none',
    border: '1px solid #BBF7D0',
    transition: 'all 0.15s ease'
  },
  primaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    backgroundColor: 'var(--primary)',
    color: 'var(--primary-foreground)',
    fontWeight: '700',
    borderRadius: '12px',
    textDecoration: 'none',
    boxShadow: 'var(--shadow-soft)',
    transition: 'all 0.15s ease'
  }
};
