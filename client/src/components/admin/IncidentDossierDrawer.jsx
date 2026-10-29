/**
 * ============================================================================
 * FILE: client/src/components/admin/IncidentDossierDrawer.jsx
 * ============================================================================
 * 
 * RAPIDFIX MASTER CONTEXTUAL INCIDENT DOSSIER SLIDE-OVER DRAWER
 * 
 * Replaces the dated center modal pop-up with a sleek, non-blocking
 * slide-over drawer that preserves visual context of the map and table.
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  User,
  Wrench,
  Car,
  MapPin,
  Clock,
  Phone,
  Mail,
  ShieldCheck,
  Download,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Navigation,
} from 'lucide-react';
import { downloadInvoicePdf } from '../../utils/generateInvoicePdf';
import { normalizeCoordinates, getDrivingRouteEta } from '../../services/locationService';

export default function IncidentDossierDrawer({
  incident,
  onClose,
  onOpenReassign,
}) {
  const [etaInfo, setEtaInfo] = useState(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  useEffect(() => {
    // Reset ETA state immediately so previous incident's telemetry never lingers
    setEtaInfo(null);

    if (!incident) return;

    let isCurrent = true;
    const customerCoords = normalizeCoordinates(incident.location?.coordinates || incident.userLocation);
    const assignedMechanic = incident.mechanicId || incident.mechanic;
    const mechanicCoords = normalizeCoordinates(assignedMechanic?.currentLocation || assignedMechanic?.location);

    if (customerCoords && mechanicCoords) {
      getDrivingRouteEta(mechanicCoords, customerCoords)
        .then((res) => {
          if (isCurrent && res) setEtaInfo(res);
        })
        .catch(() => {});
    }

    return () => {
      isCurrent = false;
    };
  }, [incident]);

  if (!incident) return null;

  const isReassignable = ['pending', 'accepted', 'en_route', 'arrived', 'in_progress'].includes(incident.status);
  const ticketId = incident.serviceNumber || incident._id?.slice(-6).toUpperCase() || 'UNKNOWN';
  const customer = incident.userId || incident.user || {};
  const mechanic = incident.mechanicId || incident.mechanic || {};
  const vehicle = incident.vehicleSnapshot || incident.vehicle || {};
  const breakdown = incident.fare?.fareBreakdown || incident.fare?.financialBreakdown || incident.financialBreakdown || {};

  // Financial values formatted safely from canonical MongoDB ServiceRequest schema
  const laborFee = Number(
    breakdown.laborCharge ??
    breakdown.labor ??
    incident.fare?.baseLaborFee ??
    0
  ).toFixed(2);

  const partsFee = Number(
    breakdown.partsCharge ??
    breakdown.parts ??
    incident.fare?.approvedPartsFee ??
    0
  ).toFixed(2);

  const platformFee = Number(
    breakdown.platformFee ??
    breakdown.convenienceFee ??
    incident.fare?.platformTechFee ??
    0
  ).toFixed(2);

  const gstAmount = Number(
    breakdown.gst ??
    (breakdown.cgst != null && breakdown.sgst != null ? breakdown.cgst + breakdown.sgst : null) ??
    breakdown.totalGst ??
    incident.fare?.statutoryGstTotal ??
    0
  ).toFixed(2);

  const grandTotal = Number(
    incident.fare?.finalFare ??
    incident.finalFare ??
    incident.fare?.finalCustomerSettledTotal ??
    incident.fare?.estimatedFare ??
    0
  ).toFixed(2);

  const vehicleDisplayModel = vehicle.make
    ? `${vehicle.make} ${vehicle.model || ''}`.trim()
    : vehicle.model || vehicle.brand || 'Registered Vehicle';

  const registrationPlate =
    vehicle.licensePlate ||
    vehicle.registrationNumber ||
    vehicle.plateNumber ||
    vehicle.registrationNo ||
    'N/A';

  const breakdownAddress =
    incident.userLocation?.address ||
    incident.userLocation?.landmark ||
    incident.location?.address ||
    'Roadside Coordinate Point';

  const handleDownloadInvoice = async () => {
    try {
      setIsDownloadingPdf(true);
      await downloadInvoicePdf(incident);
    } catch (err) {
      console.error('Invoice generation error:', err);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const getStatusBadgeStyle = (st) => {
    switch (st) {
      case 'completed':
        return { bg: '#F0FDF4', color: '#16A34A', border: '#DCFCE7' };
      case 'in_progress':
        return { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' };
      case 'en_route':
      case 'accepted':
        return { bg: '#EFF6FF', color: '#2563EB', border: '#DBEAFE' };
      case 'pending':
        return { bg: '#FEF2F2', color: '#DC2626', border: '#FEE2E2' };
      default:
        return { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
    }
  };

  const badgeStyle = getStatusBadgeStyle(incident.status);

  return (
    <div style={styles.drawerBackdrop} onClick={onClose}>
      <div style={styles.drawerContainer} onClick={(e) => e.stopPropagation()}>
        {/* ── 1. HEADER ──────────────────────────────────────────────────────── */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.headerIcon}>
              <FileText size={18} color="#0F172A" />
            </div>
            <div>
              <div style={styles.titleRow}>
                <h3 style={styles.ticketTitle}>Incident Dossier #{ticketId}</h3>
                <span
                  style={{
                    ...styles.statusBadge,
                    backgroundColor: badgeStyle.bg,
                    color: badgeStyle.color,
                    borderColor: badgeStyle.border,
                  }}
                >
                  {incident.status?.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <span style={styles.timestampText}>
                Initiated: {new Date(incident.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={styles.closeBtn}
            title="Close Drawer"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── 2. SCROLLABLE BODY ─────────────────────────────────────────────── */}
        <div style={styles.body}>
          {/* Real Driving Route & ETA Tile */}
          {etaInfo && (
            <div style={styles.etaCard}>
              <div style={styles.etaHeader}>
                <Navigation size={14} color="#16A34A" />
                <span style={styles.etaTitle}>Roadway Travel Telemetry</span>
              </div>
              <div style={styles.etaValues}>
                <div>
                  <span style={styles.etaLabel}>Estimated Arrival</span>
                  <div style={styles.etaBig}>{etaInfo.durationText}</div>
                </div>
                <div>
                  <span style={styles.etaLabel}>Distance to Spot</span>
                  <div style={styles.etaBig}>{etaInfo.distanceText}</div>
                </div>
                <div>
                  <span style={styles.etaLabel}>Route Provider</span>
                  <div style={styles.etaSub}>
                    {etaInfo.provider === 'direct'
                      ? 'On-Site / Direct'
                      : etaInfo.provider === 'google_directions'
                      ? `Google Maps (${etaInfo.isTrafficAware ? 'Live Traffic' : 'Standard Route'})`
                      : 'Haversine Fallback'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Customer Telemetry Tile */}
          <div style={styles.sectionCard}>
            <div style={styles.sectionHeader}>
              <User size={15} color="#0F172A" />
              <span style={styles.sectionTitle}>Customer Telemetry</span>
            </div>
            <div style={styles.infoGrid}>
              <div>
                <span style={styles.label}>Name</span>
                <div style={styles.val}>{customer.name || 'Verified Customer'}</div>
              </div>
              <div>
                <span style={styles.label}>Phone</span>
                <div style={styles.val}>
                  {customer.phone ? (
                    <a href={`tel:${customer.phone}`} style={styles.phoneLink}>
                      <Phone size={11} />
                      <span>{customer.phone}</span>
                    </a>
                  ) : (
                    'Not Available'
                  )}
                </div>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <span style={styles.label}>Email</span>
                <div style={styles.val}>{customer.email || 'customer@rapidfix.in'}</div>
              </div>
            </div>
          </div>

          {/* Assigned Mechanic Partner Tile */}
          <div style={styles.sectionCard}>
            <div style={styles.sectionHeader}>
              <Wrench size={15} color="#0F172A" />
              <span style={styles.sectionTitle}>Assigned Mechanic Partner</span>
            </div>
            {mechanic._id ? (
              <div style={styles.infoGrid}>
                <div>
                  <span style={styles.label}>Technician</span>
                  <div style={styles.valBold}>{mechanic.name || 'Assigned Partner'}</div>
                </div>
                <div>
                  <span style={styles.label}>Workshop</span>
                  <div style={styles.val}>{mechanic.workshopName || mechanic.shopName || 'Mobile Fleet'}</div>
                </div>
                <div>
                  <span style={styles.label}>Direct Contact</span>
                  <div style={styles.val}>
                    {mechanic.phone ? (
                      <a href={`tel:${mechanic.phone}`} style={styles.phoneLink}>
                        <Phone size={11} />
                        <span>{mechanic.phone}</span>
                      </a>
                    ) : (
                      'N/A'
                    )}
                  </div>
                </div>
                <div>
                  <span style={styles.label}>Fleet Vehicle</span>
                  <div style={styles.val}>{mechanic.ownVehicleModel || mechanic.ownVehicleTypes || 'Partner Unit'}</div>
                </div>
              </div>
            ) : (
              <div style={styles.unassignedBanner}>
                <AlertTriangle size={15} color="#DC2626" />
                <span>No partner currently assigned. Dispatch queue waiting.</span>
              </div>
            )}
          </div>

          {/* Vehicle & Breakdown Diagnostics Tile */}
          <div style={styles.sectionCard}>
            <div style={styles.sectionHeader}>
              <Car size={15} color="#0F172A" />
              <span style={styles.sectionTitle}>Vehicle & Incident Diagnostics</span>
            </div>
            <div style={styles.infoGrid}>
              <div>
                <span style={styles.label}>Issue Type</span>
                <div style={styles.valBold}>{incident.issueType?.replace('_', ' ') || 'General Breakdown'}</div>
              </div>
              <div>
                <span style={styles.label}>Handshake PIN</span>
                <div style={styles.pinVal}>{incident.handshakePin || incident.arrivalOtp || '----'}</div>
              </div>
              <div>
                <span style={styles.label}>Vehicle Model</span>
                <div style={styles.val}>{vehicleDisplayModel}</div>
              </div>
              <div>
                <span style={styles.label}>Registration No</span>
                <div style={styles.valBold}>{registrationPlate}</div>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <span style={styles.label}>Breakdown Location</span>
                <div style={styles.val}>{breakdownAddress}</div>
              </div>
              {incident.issueDescription && (
                <div style={{ gridColumn: 'span 2' }}>
                  <span style={styles.label}>Driver Problem Description</span>
                  <div style={styles.descBox}>"{incident.issueDescription}"</div>
                </div>
              )}
            </div>
          </div>

          {/* Itemized Financial Settlement Tile */}
          <div style={styles.sectionCard}>
            <div style={styles.sectionHeader}>
              <ShieldCheck size={15} color="#0F172A" />
              <span style={styles.sectionTitle}>Itemized Settlement Breakdown</span>
            </div>
            <div style={styles.financialList}>
              <div style={styles.finRow}>
                <span>Base Diagnostic & Labor:</span>
                <strong style={styles.finVal}>INR {laborFee}</strong>
              </div>
              <div style={styles.finRow}>
                <span>Approved Consumables:</span>
                <strong style={styles.finVal}>INR {partsFee}</strong>
              </div>
              <div style={styles.finRow}>
                <span>Platform Tech Fee:</span>
                <strong style={styles.finVal}>INR {platformFee}</strong>
              </div>
              <div style={styles.finRow}>
                <span>Statutory GST (18%):</span>
                <strong style={styles.finVal}>INR {gstAmount}</strong>
              </div>
              <div style={styles.finDivider} />
              <div style={styles.grandTotalRow}>
                <span style={{ fontWeight: '800' }}>Grand Settled Amount:</span>
                <span style={styles.grandTotalVal}>INR {grandTotal}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. ACTION DOCK FOOTER ─────────────────────────────────────────── */}
        <div style={styles.footer}>
          {isReassignable && (
            <button
              type="button"
              onClick={() => onOpenReassign && onOpenReassign(incident)}
              style={styles.reassignBtn}
              title="Emergency reassign to another available verified partner"
            >
              <RotateCcw size={14} />
              <span>Emergency Reassign</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadInvoice}
            disabled={isDownloadingPdf}
            style={styles.invoiceBtn}
            title="Download client-side IRDAI Tax Invoice PDF"
          >
            <Download size={14} />
            <span>{isDownloadingPdf ? 'Generating...' : 'Tax Invoice (PDF)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  drawerBackdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    backdropFilter: 'blur(2px)',
    zIndex: 90,
    display: 'flex',
    justifyContent: 'flex-end',
  },
  drawerContainer: {
    width: '460px',
    maxWidth: '100vw',
    height: '100%',
    backgroundColor: '#FFFFFF',
    boxShadow: '-4px 0 24px rgba(15, 23, 42, 0.15)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    padding: '1.25rem 1.25rem 1rem',
    borderBottom: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
  },
  headerIcon: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: '2px',
  },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  ticketTitle: {
    fontSize: '1rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  statusBadge: {
    fontSize: '0.65rem',
    fontWeight: '800',
    padding: '0.15rem 0.5rem',
    borderRadius: '9999px',
    border: '1px solid',
    letterSpacing: '0.04em',
  },
  timestampText: {
    fontSize: '0.72rem',
    color: '#64748B',
    marginTop: '0.15rem',
    display: 'block',
  },
  closeBtn: {
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748B',
    cursor: 'pointer',
    padding: '0.35rem',
    borderRadius: '6px',
  },
  body: {
    flex: 1,
    overflowY: 'auto',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    backgroundColor: '#F8FAFC',
  },
  etaCard: {
    padding: '0.85rem',
    borderRadius: '12px',
    backgroundColor: '#F0FDF4',
    border: '1px solid #DCFCE7',
  },
  etaHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    marginBottom: '0.5rem',
  },
  etaTitle: {
    fontSize: '0.72rem',
    fontWeight: '800',
    color: '#16A34A',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  etaValues: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.5rem',
  },
  etaLabel: {
    fontSize: '0.65rem',
    color: '#475569',
    display: 'block',
  },
  etaBig: {
    fontSize: '0.92rem',
    fontWeight: '800',
    color: '#0F172A',
  },
  etaSub: {
    fontSize: '0.70rem',
    color: '#64748B',
    textTransform: 'capitalize',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    padding: '1rem',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    marginBottom: '0.75rem',
  },
  sectionTitle: {
    fontSize: '0.78rem',
    fontWeight: '800',
    color: '#0F172A',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '0.65rem 0.85rem',
  },
  label: {
    fontSize: '0.68rem',
    fontWeight: '600',
    color: '#64748B',
    display: 'block',
    marginBottom: '0.15rem',
  },
  val: {
    fontSize: '0.80rem',
    color: '#334155',
    wordBreak: 'break-word',
  },
  valBold: {
    fontSize: '0.80rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  pinVal: {
    fontSize: '0.84rem',
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: '0.1em',
    fontFamily: 'monospace',
  },
  phoneLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    color: '#2563EB',
    textDecoration: 'none',
    fontWeight: '600',
    fontSize: '0.80rem',
  },
  descBox: {
    fontSize: '0.76rem',
    color: '#475569',
    fontStyle: 'italic',
    padding: '0.45rem 0.65rem',
    borderRadius: '8px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
  },
  unassignedBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FEE2E2',
    color: '#DC2626',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  financialList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  finRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.76rem',
    color: '#475569',
  },
  finVal: {
    color: '#0F172A',
    fontFamily: 'monospace',
  },
  finDivider: {
    height: '1px',
    backgroundColor: '#E2E8F0',
    margin: '0.35rem 0',
  },
  grandTotalRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.88rem',
    color: '#0F172A',
  },
  grandTotalVal: {
    fontSize: '1rem',
    fontWeight: '800',
    color: '#16A34A',
    fontFamily: 'monospace',
  },
  footer: {
    padding: '1rem 1.25rem',
    borderTop: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
  },
  reassignBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #DC2626',
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
    fontSize: '0.78rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  invoiceBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    padding: '0.65rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #0F172A',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: '0.78rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
};

