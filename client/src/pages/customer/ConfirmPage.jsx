import React from 'react';
import { Link, useLocation as useRouterLocation, useNavigate } from 'react-router-dom';
import { MapPin, WifiOff, ArrowRight, ShieldCheck, Milestone, Car } from 'lucide-react';
import { useLocation as useLocationContext } from '../../context/LocationContext';

export default function ConfirmPage() {
  const routerLocation = useRouterLocation();
  const navigate = useNavigate();
  const locationCtx = useLocationContext();

  // Extract passed state or fallback to global location context
  const state = routerLocation.state || {};
  const serviceTitle = state.serviceTitle || state.problemTitle || 'Roadside Assistance';
  const issueType = state.issueType || 'other';
  const vehicleType = state.vehicleType || 'Standard 4-Wheeler';
  const vehicleNumber = state.vehicleNumber || 'KA 04 MB 1234';
  const vehicleModel = state.vehicleModel || vehicleType;
  const vehiclePlatePhoto = state.vehiclePlatePhoto || state.vehiclePlatePreview || null;
  const address = state.address || locationCtx.formattedAddress || 'Highway Breakdown Spot';
  const landmark = state.landmark || locationCtx.landmark || 'Near road milestone';
  const basePrice = state.basePrice || 350;
  const gst = state.gst || Math.round(basePrice * 0.18);
  const totalFare = state.totalFare || (basePrice + gst);
  const coordinates = state.coordinates || locationCtx.coordinates;
  const issueMedia = state.issueMedia || [];
  const issueAudio = state.issueAudio || null;
  const issuePhotos = state.issuePhotos || [];
  const notes = state.notes || '';

  const handleConfirmAndSearch = () => {
    navigate('/request/radar', {
      state: {
        issueType,
        serviceTitle,
        vehicleType,
        vehicleNumber,
        vehicleModel,
        vehiclePlatePhoto,
        address,
        landmark,
        notes,
        issueMedia,
        issueAudio,
        issuePhotos,
        basePrice,
        gst,
        totalFare,
        coordinates,
      },
    });
  };

  return (
    <div className="responsive-page-centered">
      <div className="responsive-card" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <MapPin size={32} color="var(--primary)" />
          </div>
          <span style={styles.screenBadge}>Stitch Screen 3 • Day 22 Dispatch Bridge</span>
          <h1 style={styles.title}>Breakdown Confirmation Sheet</h1>
          <p style={styles.subtitle}>
            Review reverse-geocoded GPS coordinates, selected vehicle, and upfront GST itemization before 5km mechanic sonar search.
          </p>
        </div>

        {/* Offline Fallback Banner */}
        <div style={styles.offlineBanner}>
          <WifiOff size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
          <span>Low-Network Highway Fallback: Offline queue enabled if data drops</span>
        </div>

        {/* Responsive 2-Column Split: Controls + Price Preview */}
        <div className="responsive-grid-2" style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
          <div style={styles.specBox}>
            <p style={styles.specTitle}>Breakdown Details & Location:</p>
            <ul style={styles.specList}>
              <li><strong>Issue:</strong> {serviceTitle}</li>
              <li><strong>Vehicle:</strong> {vehicleModel} ({vehicleType})</li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '4px 0' }}>
                <strong>Number Plate:</strong>
                <span style={styles.plateBadge}>
                  <span style={styles.plateIndMini}>IND</span>
                  <span style={styles.plateNumberText}>{vehicleNumber}</span>
                </span>
              </li>
              {vehiclePlatePhoto && (
                <li style={{ marginTop: '0.5rem', listStyle: 'none' }}>
                  <p style={{ fontWeight: 700, margin: '0 0 4px 0', color: '#0F172A', fontSize: '0.8rem' }}>
                    Roadside Spotting Photo:
                  </p>
                  <div style={styles.spottingThumbnailCard}>
                    <img
                      src={vehiclePlatePhoto}
                      alt="Vehicle and plate photo"
                      style={styles.spottingThumbnailImg}
                    />
                    <div style={styles.spottingBadge}>
                      <ShieldCheck size={12} color="#16A34A" />
                      <span>Plate Photo Attached for Mechanic</span>
                    </div>
                  </div>
                </li>
              )}
              <li><strong>Address:</strong> {address}</li>
              {landmark && <li><strong>Landmark:</strong> {landmark}</li>}
              {issueAudio && (
                <li><strong>Voice Note:</strong> 🎙️ Recorded audio attached</li>
              )}
              {issueMedia.length > 0 && (
                <li>
                  <strong>Attached Media:</strong> 📎 {issueMedia.filter((m) => m.mediaType === 'image').length} Photo(s), {issueMedia.filter((m) => m.mediaType === 'video').length} Video(s)
                </li>
              )}
              {notes && <li><strong>Notes:</strong> {notes}</li>}
              {coordinates && (
                <li>
                  <strong>GPS:</strong> {coordinates.latitude?.toFixed(5)}, {coordinates.longitude?.toFixed(5)}
                </li>
              )}
            </ul>
          </div>

          <div style={styles.specBox}>
            <p style={styles.specTitle}>Estimated Upfront Rate Breakdown:</p>
            <ul style={styles.specList}>
              <li>Base Diagnostic & Service Fee: ₹{basePrice}.00</li>
              <li>Material & Consumables Reserve: ₹100.00</li>
              <li>Statutory GST (18%): ₹{gst}.00</li>
              <li style={{ color: '#0F172A', fontWeight: '700', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                Total Estimated Payable: ₹{totalFare}.00
              </li>
            </ul>
          </div>
        </div>

        <div className="responsive-button-group" style={{ justifyContent: 'center' }}>
          <button onClick={handleConfirmAndSearch} style={styles.primaryButton}>
            Confirm & Search Mechanics <ArrowRight size={18} />
          </button>
          <Link to="/services" style={styles.secondaryButton}>
            Change Issue / Location
          </Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  card: {
    maxWidth: '840px',
    width: '100%',
    padding: 'clamp(1.25rem, 3vw, 2.5rem)',
    boxSizing: 'border-box'
  },
  header: {
    textAlign: 'center',
    marginBottom: '1rem'
  },
  iconCircle: {
    width: '60px',
    height: '60px',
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
  offlineBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: 'var(--demo)',
    border: '1px solid #FDE68A',
    borderRadius: '10px',
    padding: '0.75rem 1rem',
    fontSize: '0.85rem',
    color: 'var(--demo-foreground)',
    fontWeight: '600',
    textAlign: 'left',
    marginBottom: '1.5rem'
  },
  specBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-xl)',
    padding: '1.25rem',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-soft)',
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
    backgroundColor: 'var(--primary)',
    color: 'var(--primary-foreground)',
    fontWeight: '700',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    boxShadow: 'var(--shadow-soft)',
    transition: 'all 0.15s ease'
  },
  secondaryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.75rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontWeight: '500',
    borderRadius: '12px',
    textDecoration: 'none'
  },
  plateBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    border: '1.5px solid #0F172A',
    borderRadius: '6px',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
  },
  plateIndMini: {
    backgroundColor: '#1D4ED8',
    color: '#FFFFFF',
    fontSize: '9px',
    fontWeight: 900,
    padding: '2px 5px',
    letterSpacing: '0.5px',
  },
  plateNumberText: {
    padding: '2px 8px',
    fontSize: '12px',
    fontWeight: 800,
    color: '#0F172A',
    fontFamily: 'monospace, var(--font-heading)',
    letterSpacing: '1px',
  },
  spottingThumbnailCard: {
    marginTop: '4px',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    maxWidth: '280px',
  },
  spottingThumbnailImg: {
    width: '100%',
    height: '130px',
    objectFit: 'cover',
    display: 'block',
  },
  spottingBadge: {
    padding: '6px 8px',
    backgroundColor: '#DCFCE7',
    color: '#16A34A',
    fontSize: '11px',
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
};
