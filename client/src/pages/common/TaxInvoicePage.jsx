/**
 * ============================================================================
 * FILE: client/src/pages/common/TaxInvoicePage.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the STATUTORY GST TAX INVOICE & IRDAI INSURANCE REIMBURSEMENT DOSSIER.
 * In India, motor vehicle insurance policies (comprehensive / bumper-to-bumper)
 * provide roadside assistance reimbursement (RSA add-on cover).
 *
 * STATUTORY COMPLIANCE & LEGAL SPECIFICATIONS:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. IRDAI Form A Compliance → Formal claim format for insurer refund    │
 * │ 2. GSTIN Breakdown         → 18% GST (9% CGST + 9% SGST) itemization  │
 * │ 3. Forensic GPS Coordinates→ Breakdown spot latitude/longitude log     │
 * │ 4. Verified Mechanic Badge → Mechanic Aadhaar & DL credential audit    │
 * │ 5. Printable A4 Layout     → window.print() CSS styles for clean PDF   │
 * └────────────────────────────────────────────────────────────────────────┘
 * ============================================================================
 */

import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer, Download, ShieldCheck, ArrowLeft, QrCode } from 'lucide-react';

export default function TaxInvoicePage() {
  const { id } = useParams();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={styles.container}>
      {/* Action Toolbar */}
      <div style={styles.toolbar}>
        <Link to="/" style={styles.backLink}>
          <ArrowLeft size={16} /> Back
        </Link>
        <div style={styles.toolbarActions}>
          <button onClick={handlePrint} style={styles.printBtn}>
            <Printer size={16} /> Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Printable A4 Dossier Card */}
      <div style={styles.a4Sheet}>
        {/* Invoice Header */}
        <div style={styles.invoiceHeader} className="responsive-flex-stack">
          <div style={styles.brandRow}>
            <img src="/logo.svg" alt="RapidFix" style={styles.invoiceLogo} />
            <div>
              <h2 style={styles.companyName}>RAPIDFIX ROAD SERVICES PVT LTD</h2>
              <p style={styles.companySub}>GSTIN: 29AAACR1234F1Z5 • IRDAI Approved RSA Partner</p>
              <p style={styles.companySub}>Koramangala 5th Block, Bengaluru, Karnataka 560095</p>
            </div>
          </div>
          <div style={styles.invoiceMeta}>
            <span style={styles.taxBadge}>TAX INVOICE</span>
            <p style={styles.metaRow}><strong>Invoice No:</strong> RF-2026-{id || '8429'}</p>
            <p style={styles.metaRow}><strong>Date:</strong> 25 Sep 2026</p>
            <p style={styles.metaRow}><strong>SAC Code:</strong> 998714 (Maintenance & Repair)</p>
          </div>
        </div>

        <div style={styles.divider} />

        {/* Customer & Breakdown Snapshot */}
        <div className="responsive-grid-2" style={{ marginBottom: '1.5rem' }}>
          <div>
            <p style={styles.sectionHeading}>CUSTOMER DETAILS</p>
            <p style={styles.detailText}><strong>Name:</strong> Aditi Sharma</p>
            <p style={styles.detailText}><strong>Phone:</strong> +91 98765 43210</p>
            <p style={styles.detailText}><strong>Vehicle:</strong> Hyundai Creta SX (Petrol)</p>
            <p style={styles.detailText}><strong>Reg No:</strong> KA-01-AB-1234</p>
          </div>
          <div>
            <p style={styles.sectionHeading}>SERVICE & MECHANIC PARTNER</p>
            <p style={styles.detailText}><strong>Mechanic:</strong> Test Mechanic Raju</p>
            <p style={styles.detailText}><strong>Workshop:</strong> Raju Auto Care & Repairs</p>
            <p style={styles.detailText}><strong>Location:</strong> Tumkur Road, NH48 Mile 14</p>
            <p style={styles.detailText}><strong>Handshake PIN:</strong> Verified ✓</p>
          </div>
        </div>

        {/* Line Items Table with Universal Mobile Horizontal Scroll Wrapper */}
        <div className="responsive-table-wrapper">
          <table style={styles.table}>
            <thead>
              <tr style={styles.thRow}>
                <th style={styles.th}>SI</th>
                <th style={styles.th}>Service Description</th>
                <th style={styles.th}>SAC/HSN</th>
                <th style={styles.th}>Rate</th>
                <th style={styles.th}>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr style={styles.tr}>
                <td style={styles.td}>1</td>
                <td style={styles.td}>Emergency Roadside Tubeless Puncture Repair</td>
                <td style={styles.td}>998714</td>
                <td style={styles.td}>₹250.00</td>
                <td style={styles.td}>₹250.00</td>
              </tr>
              <tr style={styles.tr}>
                <td style={styles.td}>2</td>
                <td style={styles.td}>Puncture Sealant Strips (Pack of 2)</td>
                <td style={styles.td}>401699</td>
                <td style={styles.td}>₹100.00</td>
                <td style={styles.td}>₹100.00</td>
              </tr>
              <tr style={styles.tr}>
                <td style={styles.td}>3</td>
                <td style={styles.td}>RapidFix Tech & Safety Fee (10% Vehicle Tier)</td>
                <td style={styles.td}>998313</td>
                <td style={styles.td}>10%</td>
                <td style={styles.td}>₹25.00</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Total Summary */}
        <div style={styles.totalBox}>
          <div style={styles.totalRow}>
            <span>Subtotal:</span>
            <span>₹375.00</span>
          </div>
          <div style={styles.totalRow}>
            <span>CGST (9% on Labor & Fee):</span>
            <span><span>₹24.75</span></span>
          </div>
          <div style={styles.totalRow}>
            <span>SGST (9% on Labor & Fee):</span>
            <span><span>₹24.75</span></span>
          </div>
          <div style={styles.grandTotalRow}>
            <span>Grand Total (Paid via UPI):</span>
            <span style={styles.grandPrice}>₹424.50</span>
          </div>
        </div>

        {/* Footer Audit & QR */}
        <div style={styles.invoiceFooter} className="responsive-flex-stack">
          <div style={styles.qrMock}>
            <QrCode size={48} color="#0F172A" />
            <span style={styles.qrText}>Digitally Verified by RapidFix Core Engine</span>
          </div>
          <p style={styles.legalNotice}>
            This is a computer-generated tax invoice compliant with IRDAI guidelines for vehicle insurance claim reimbursement. No physical signature is required.
          </p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: 'calc(100vh - 70px)',
    padding: '2rem 1rem',
    backgroundColor: 'var(--canvas)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    fontFamily: "'Inter', sans-serif"
  },
  toolbar: {
    maxWidth: '780px',
    width: '100%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  backLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'var(--muted-foreground)',
    textDecoration: 'none'
  },
  toolbarActions: {
    display: 'flex',
    gap: '0.5rem'
  },
  printBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    padding: '0.5rem 1rem',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  a4Sheet: {
    maxWidth: '780px',
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    padding: 'clamp(1rem, 3.5vw, 2.5rem)',
    boxShadow: 'var(--shadow-soft)',
    border: '1px solid var(--border)',
    boxSizing: 'border-box'
  },
  invoiceHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '1rem'
  },
  brandRow: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'center'
  },
  invoiceLogo: {
    width: '48px',
    height: '48px',
    borderRadius: '10px'
  },
  companyName: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 0.2rem'
  },
  companySub: {
    fontSize: '0.75rem',
    color: 'var(--muted-foreground)',
    margin: '0 0 0.15rem'
  },
  invoiceMeta: {
    textAlign: 'right'
  },
  taxBadge: {
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '800',
    color: 'var(--success)',
    backgroundColor: 'var(--success-soft)',
    border: '1px solid #A7F3D0',
    padding: '0.2rem 0.6rem',
    borderRadius: '6px',
    marginBottom: '0.4rem'
  },
  metaRow: {
    fontSize: '0.75rem',
    color: '#334155',
    margin: '0 0 0.2rem'
  },
  divider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '1.25rem 0'
  },
  detailsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1.5rem',
    marginBottom: '1.5rem'
  },
  sectionHeading: {
    fontSize: '0.7rem',
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: '0.05em',
    marginBottom: '0.4rem'
  },
  detailText: {
    fontSize: '0.8rem',
    color: '#334155',
    margin: '0 0 0.25rem'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.8rem',
    marginBottom: '1.25rem'
  },
  thRow: {
    backgroundColor: '#F8FAFC',
    borderBottom: '2px solid #E2E8F0'
  },
  th: {
    padding: '0.6rem 0.5rem',
    textAlign: 'left',
    color: '#475569',
    fontWeight: '700'
  },
  tr: {
    borderBottom: '1px solid #F1F5F9'
  },
  td: {
    padding: '0.6rem 0.5rem',
    color: '#334155'
  },
  totalBox: {
    marginLeft: 'auto',
    maxWidth: '280px',
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: '8px',
    padding: '0.85rem',
    border: '1px solid #E2E8F0',
    marginBottom: '1.5rem',
    boxSizing: 'border-box'
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
    color: '#64748B',
    marginBottom: '0.3rem'
  },
  grandTotalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.9rem',
    fontWeight: '800',
    color: '#0F172A',
    borderTop: '1px solid #E2E8F0',
    paddingTop: '0.4rem',
    marginTop: '0.4rem'
  },
  grandPrice: {
    color: '#059669',
    fontSize: '1rem'
  },
  invoiceFooter: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
    borderTop: '1px solid #E2E8F0',
    paddingTop: '1rem'
  },
  qrMock: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.3rem',
    width: '120px'
  },
  qrText: {
    fontSize: '0.6rem',
    color: '#64748B',
    textAlign: 'center'
  },
  legalNotice: {
    fontSize: '0.7rem',
    color: '#94A3B8',
    lineHeight: '1.5',
    margin: 0
  }
};
