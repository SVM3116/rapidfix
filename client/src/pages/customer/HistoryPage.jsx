/**
 * ============================================================================
 * FILE: client/src/pages/customer/HistoryPage.jsx
 * ============================================================================
 * 
 * RAPIDFIX CUSTOMER GARAGE & SERVICE TIMELINE (PWA EDITION)
 * 
 * ARCHITECTURE & FEATURES:
 * 1. PWA Segmented Controller:
 *    [ 🚗 My Garage Fleet ]  |  [ ⏱️ Past Services & Invoices ]
 * 2. Authentic Indian HSRP License Plate Styling (IND Blue Stripe & Stencil Font).
 * 3. Primary Vehicle Handshake: Default vehicle auto-fills on roadside dispatches.
 * 4. Human-Readable Issue Formatting: Translates raw enums (puncture_repair -> Puncture & Tube Repair).
 * 5. Direct IRDAI GST Tax Invoice Generation via downloadInvoicePdf.
 * 6. Zero Neon / Master Slate Navy & Crisp Surface Design System.
 * 7. PWA Bottom Navigation Clearance (pb-24 / 96px).
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  Bike,
  Truck,
  Plus,
  Trash2,
  CheckCircle2,
  Star,
  Clock,
  Wrench,
  MapPin,
  FileText,
  Download,
  AlertCircle,
  Fuel,
  Calendar,
  ShieldCheck,
  X,
  ArrowLeft,
  RefreshCw,
  Zap,
  Flame,
  BatteryCharging,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { userAPI, requestAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { downloadInvoicePdf } from '../../utils/generateInvoicePdf';
import { formatVehicleName } from '../../utils/vehicleUtils';

// Human-friendly mapping for service types
const ISSUE_TYPE_LABELS = {
  puncture_repair: 'Puncture & Tubeless Repair',
  flat_tyre: 'Flat Tyre Replacement',
  battery_jumpstart: 'Battery Jumpstart & Health Test',
  dead_battery: 'Battery Replacement & Boost',
  fuel_delivery: 'Emergency Fuel Delivery',
  empty_tank: 'Fuel System Bleed & Refill',
  towing: 'Flatbed Towing & Crane Recovery',
  minor_repair: 'On-Spot Mechanical Diagnostics',
  brake_failure: 'Brake Inspection & Fluid Top-Up',
  engine_overheat: 'Coolant Flush & Overheat Check',
  lockout: 'Emergency Vehicle Lockout Assistance',
  general_service: 'Roadside General Assistance'
};

export default function HistoryPage() {
  const { user } = useAuth();

  // Active PWA Tab: 'garage' | 'history'
  const [activeTab, setActiveTab] = useState('garage');

  // Garage & History State
  const [vehicles, setVehicles] = useState([]);
  const [serviceHistory, setServiceHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  // Status Filter for History: 'all' | 'completed' | 'cancelled'
  const [statusFilter, setStatusFilter] = useState('all');

  // Add Vehicle Modal / Drawer State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const [formData, setFormData] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear().toString(),
    color: '',
    registrationNo: '',
    fuelType: 'petrol',
    category: 'car',
    isDefault: false
  });

  // Load Vehicles & History
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [vehiclesRes, historyRes] = await Promise.allSettled([
        userAPI.getVehicles(),
        requestAPI.getUserHistory(1, 30)
      ]);

      if (vehiclesRes.status === 'fulfilled' && vehiclesRes.value?.success) {
        setVehicles(vehiclesRes.value.vehicles || []);
      }

      if (historyRes.status === 'fulfilled' && historyRes.value?.success) {
        setServiceHistory(historyRes.value.data || []);
      }
    } catch (err) {
      console.error('[HistoryPage] Error loading garage records:', err);
      setError('Unable to synchronize garage telemetry. Please tap retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setFormError('');
  };

  // Add Vehicle Handler
  const handleAddVehicle = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const make = formData.make.trim();
    const model = formData.model.trim();
    const regNo = formData.registrationNo.trim().toUpperCase().replace(/\s+/g, ' ');
    const yearNum = Number(formData.year);
    const currentYear = new Date().getFullYear();

    if (!make) {
      setFormError('Please specify vehicle brand / manufacturer (e.g. Hyundai, Honda, Tata).');
      return;
    }
    if (!model) {
      setFormError('Please specify model name (e.g. Creta SX, Activa 6G, Swift).');
      return;
    }
    if (!regNo) {
      setFormError('Please enter registration plate number (e.g. KA 01 AB 1234).');
      return;
    }
    if (isNaN(yearNum) || yearNum < 1980 || yearNum > currentYear + 1) {
      setFormError(`Please enter a valid year between 1980 and ${currentYear + 1}.`);
      return;
    }

    setFormSubmitting(true);
    try {
      const res = await userAPI.addVehicle({
        ...formData,
        make,
        model,
        registrationNo: regNo,
      });

      if (res && res.success) {
        setVehicles(res.vehicles || []);
        setFormSuccess('Vehicle added to your verified garage!');
        setTimeout(() => {
          setIsAddModalOpen(false);
          setFormSuccess('');
          setFormData({
            make: '',
            model: '',
            year: new Date().getFullYear().toString(),
            color: '',
            registrationNo: '',
            fuelType: 'petrol',
            category: 'car',
            isDefault: false
          });
        }, 650);
      } else {
        setFormError(res?.message || 'Could not register vehicle. Please try again.');
      }
    } catch (err) {
      console.error('[HistoryPage] Add vehicle failed:', err);
      setFormError(err.response?.data?.message || 'Failed to save vehicle. Check plate number.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Set Default Primary Vehicle
  const handleSetDefault = async (vehicleId) => {
    setActionLoadingId(vehicleId);
    try {
      const res = await userAPI.setDefaultVehicle(vehicleId);
      if (res && res.success) {
        setVehicles(res.vehicles || []);
      }
    } catch (err) {
      console.error('[HistoryPage] Set default failed:', err);
      alert(err.response?.data?.message || 'Could not update primary vehicle.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Delete Vehicle
  const handleDeleteVehicle = async (vehicleId, name) => {
    if (!window.confirm(`Are you sure you want to remove ${name} from your garage?`)) {
      return;
    }
    setActionLoadingId(vehicleId);
    try {
      const res = await userAPI.deleteVehicle(vehicleId);
      if (res && res.success) {
        setVehicles(res.vehicles || []);
      }
    } catch (err) {
      console.error('[HistoryPage] Delete vehicle failed:', err);
      alert(err.response?.data?.message || 'Could not remove vehicle.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Download Invoice PDF
  const handleDownloadInvoice = async (item) => {
    setDownloadingId(item._id);
    try {
      await downloadInvoicePdf(item);
    } catch (err) {
      console.error('[HistoryPage] Invoice download error:', err);
      alert('Could not generate PDF invoice. Please check network connection.');
    } finally {
      setDownloadingId(null);
    }
  };

  // History filtering
  const filteredHistory = serviceHistory.filter((req) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'completed') return req.status === 'completed';
    if (statusFilter === 'cancelled') return req.status === 'cancelled';
    return true;
  });

  const getCategoryIcon = (category) => {
    switch ((category || '').toLowerCase()) {
      case 'bike':
      case 'scooter':
        return <Bike size={16} />;
      case 'truck':
      case 'other':
        return <Truck size={16} />;
      case 'car':
      case 'suv':
      default:
        return <Car size={16} />;
    }
  };

  const getFuelBadge = (fuel) => {
    switch ((fuel || '').toLowerCase()) {
      case 'electric':
      case 'ev':
        return { label: 'EV', icon: <Zap size={11} />, color: '#0284C7', bg: '#E0F2FE' };
      case 'cng':
        return { label: 'CNG', icon: <Flame size={11} />, color: '#16A34A', bg: '#DCFCE7' };
      case 'hybrid':
        return { label: 'Hybrid', icon: <BatteryCharging size={11} />, color: '#7C3AED', bg: '#F3E8FF' };
      case 'diesel':
        return { label: 'Diesel', icon: <Fuel size={11} />, color: '#D97706', bg: '#FEF3C7' };
      case 'petrol':
      default:
        return { label: 'Petrol', icon: <Fuel size={11} />, color: '#475569', bg: '#F1F5F9' };
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        
        {/* ─── PWA TOP APP BAR ────────────────────────────────────────── */}
        <header style={styles.topAppBar}>
          <div style={styles.topBarLeft}>
            <Link to="/services" style={styles.backButton} aria-label="Back to Services">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <div style={styles.appBarBreadcrumb}>
                <span style={styles.statusDot} />
                <span style={styles.statusText}>RapidFix Garage & History</span>
              </div>
              <h1 style={styles.appBarTitle}>Saved Vehicles & Past Trips</h1>
            </div>
          </div>

          <div style={styles.topBarRight}>
            <button
              onClick={() => loadData(true)}
              disabled={loading || refreshing}
              style={styles.iconButton}
              title="Refresh garage records"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              style={styles.addVehicleBtn}
              id="btn-register-vehicle"
            >
              <Plus size={16} />
              <span>Add Vehicle</span>
            </button>
          </div>
        </header>

        {/* ─── ERROR BANNER ───────────────────────────────────────────── */}
        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} color="#DC2626" />
            <span style={{ flex: 1, fontSize: '13px', color: '#991B1B' }}>{error}</span>
            <button onClick={() => loadData(false)} style={styles.retryBtn}>Retry</button>
          </div>
        )}

        {/* ─── PWA SEGMENTED CONTROLLER TABS ──────────────────────────── */}
        <nav style={styles.tabNavContainer}>
          <button
            type="button"
            onClick={() => setActiveTab('garage')}
            style={{
              ...styles.tabButton,
              ...(activeTab === 'garage' ? styles.tabButtonActive : {})
            }}
          >
            <Car size={16} />
            <span>My Garage Fleet ({vehicles.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            style={{
              ...styles.tabButton,
              ...(activeTab === 'history' ? styles.tabButtonActive : {})
            }}
          >
            <Clock size={16} />
            <span>Past Service Timeline ({serviceHistory.length})</span>
          </button>
        </nav>

        {/* ─── TAB 1: REGISTERED VEHICLES FLEET ────────────────────────── */}
        {activeTab === 'garage' && (
          <section style={styles.tabSection}>
            <div style={styles.sectionHeaderRow}>
              <div>
                <h2 style={styles.sectionHeading}>Emergency Roadside Fleet</h2>
                <p style={styles.sectionSub}>
                  Your primary default vehicle auto-populates when launching instant breakdown rescue.
                </p>
              </div>
            </div>

            {loading ? (
              <div style={styles.cardGrid}>
                {[1, 2].map((i) => (
                  <div key={i} style={styles.skeletonCard} />
                ))}
              </div>
            ) : vehicles.length === 0 ? (
              <div style={styles.emptyCard}>
                <div style={styles.emptyIconWrap}>
                  <Car size={36} color="#64748B" />
                </div>
                <h3 style={styles.emptyTitle}>No Vehicles in Your Garage</h3>
                <p style={styles.emptySub}>
                  Add your car, motorcycle, or scooter to speed up emergency breakdown dispatches and receive GST tax invoices with registration details.
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  style={styles.emptyCtaBtn}
                >
                  <Plus size={16} /> Register First Vehicle
                </button>
              </div>
            ) : (
              <div style={styles.cardGrid}>
                {vehicles.map((v) => {
                  const fuelInfo = getFuelBadge(v.fuelType);
                  const isPrimary = v.isDefault;

                  return (
                    <article
                      key={v._id}
                      style={{
                        ...styles.vehicleCard,
                        ...(isPrimary ? styles.vehicleCardPrimary : {})
                      }}
                    >
                      {/* Top Plate Row: Authentic Indian HSRP Style */}
                      <div style={styles.hsrpPlateWrapper}>
                        <div style={styles.hsrpPlate}>
                          <div style={styles.hsrpIndStrip}>
                            <div style={styles.hsrpChakra} />
                            <span style={styles.hsrpIndText}>IND</span>
                          </div>
                          <span style={styles.hsrpPlateNumber}>
                            {v.registrationNo || 'KA 01 AB 0000'}
                          </span>
                        </div>

                        {isPrimary ? (
                          <span style={styles.primaryBadge}>
                            <Star size={12} fill="#16A34A" color="#16A34A" /> Primary Dispatch
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(v._id)}
                            disabled={actionLoadingId === v._id}
                            style={styles.makeDefaultBtn}
                          >
                            Set as Primary
                          </button>
                        )}
                      </div>

                      {/* Vehicle Identity */}
                      <div style={styles.vehicleInfoWrap}>
                        <div style={styles.vehicleCategoryIconWrap}>
                          {getCategoryIcon(v.category)}
                        </div>
                        <div style={{ flex: 1 }}>
                          {v.model && v.model.toLowerCase() !== v.make.toLowerCase() ? (
                            <>
                              <span style={styles.vehicleMakeTag}>{v.make}</span>
                              <h3 style={styles.vehicleModelHeading}>{v.model}</h3>
                            </>
                          ) : (
                            <h3 style={styles.vehicleModelHeading}>{v.make}</h3>
                          )}
                        </div>
                      </div>

                      {/* Spec Badges Row */}
                      <div style={styles.specBadgesRow}>
                        <span style={{ ...styles.specBadge, backgroundColor: fuelInfo.bg, color: fuelInfo.color }}>
                          {fuelInfo.icon} {fuelInfo.label}
                        </span>
                        <span style={styles.specBadge}>
                          <Calendar size={11} /> {v.year || '2024'}
                        </span>
                        <span style={styles.specBadge}>
                          {v.color ? `Color: ${v.color}` : 'Standard Finish'}
                        </span>
                      </div>

                      {/* Card Footer Actions */}
                      <div style={styles.vehicleCardFooter}>
                        <span style={styles.insurancePill}>
                          <ShieldCheck size={13} color="#16A34A" /> FastTag & Insurance Ready
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteVehicle(v._id, formatVehicleName(v))}
                          disabled={actionLoadingId === v._id}
                          style={styles.deleteVehicleBtn}
                          aria-label={`Remove ${formatVehicleName(v)}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ─── TAB 2: SERVICE TIMELINE & INVOICES ──────────────────────── */}
        {activeTab === 'history' && (
          <section style={styles.tabSection}>
            <div style={styles.filterBarRow}>
              <div>
                <h2 style={styles.sectionHeading}>Roadside Service Audit Ledger</h2>
                <p style={styles.sectionSub}>
                  Official breakdown history, technician handshakes, and statutory IRDAI GST tax receipts.
                </p>
              </div>

              {/* Status Filter Chips */}
              <div style={styles.filterChipGroup}>
                {['all', 'completed', 'cancelled'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    style={{
                      ...styles.filterChip,
                      ...(statusFilter === f ? styles.filterChipActive : {})
                    }}
                  >
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div style={styles.timelineList}>
                {[1, 2, 3].map((i) => (
                  <div key={i} style={styles.skeletonTimelineCard} />
                ))}
              </div>
            ) : filteredHistory.length === 0 ? (
              <div style={styles.emptyCard}>
                <div style={styles.emptyIconWrap}>
                  <Clock size={36} color="#64748B" />
                </div>
                <h3 style={styles.emptyTitle}>No Past Roadside Dispatches</h3>
                <p style={styles.emptySub}>
                  When you request an emergency breakdown dispatch, your real-time incident dossier, mechanic telemetry, and GST invoice will appear here.
                </p>
                <Link to="/services" style={styles.emptyCtaLink}>
                  <Sparkles size={16} /> Explore Emergency Services
                </Link>
              </div>
            ) : (
              <div style={styles.timelineList}>
                {filteredHistory.map((item) => {
                  const dateStr = item.createdAt
                    ? new Date(item.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      })
                    : 'Recent Dispatch';

                  const isCompleted = item.status === 'completed';
                  const isCancelled = item.status === 'cancelled';
                  const technician = item.mechanicId || item.mechanic || {};
                  const vehicleSnapshot = item.vehicleSnapshot || item.vehicle || {};
                  const finalFare = Number(
                    item.fare?.finalFare ??
                    item.fare?.fareBreakdown?.totalFare ??
                    item.fare?.financialBreakdown?.grandTotal ??
                    0
                  ).toFixed(2);

                  const issueTitle = ISSUE_TYPE_LABELS[item.issueType] || (item.issueType ? item.issueType.replace(/_/g, ' ') : 'Roadside Assistance');
                  const locationText = item.location?.address || item.userLocation?.addressName || 'Roadside Coordinate Point';
                  const ticketNumber = item.serviceNumber || item._id?.slice(-6).toUpperCase() || 'UNKNOWN';

                  return (
                    <article key={item._id} style={styles.timelineCard}>
                      {/* Timeline Header Row */}
                      <div style={styles.timelineCardHeader}>
                        <div style={styles.timelineTicketInfo}>
                          <span style={styles.ticketPill}>TICKET #{ticketNumber}</span>
                          <span style={styles.timelineDateText}>{dateStr}</span>
                        </div>

                        <span
                          style={{
                            ...styles.statusBadge,
                            ...(isCompleted ? styles.statusBadgeCompleted : styles.statusBadgeCancelled)
                          }}
                        >
                          <span style={styles.statusDotInner} />
                          {item.status?.toUpperCase() || 'COMPLETED'}
                        </span>
                      </div>

                      {/* Main Service Details */}
                      <div style={styles.timelineBody}>
                        <div style={styles.serviceRow}>
                          <div style={styles.serviceIconWrap}>
                            <Wrench size={18} color="#0F172A" />
                          </div>
                          <div style={{ flex: 1 }}>
                            <h3 style={styles.serviceTitleText}>{issueTitle}</h3>
                            <p style={styles.serviceSubText}>
                              {formatVehicleName(item.vehicleSnapshot || item.vehicle, 'Registered Vehicle Dispatch')}
                              {item.vehicleSnapshot?.registrationNo || item.vehicle?.registrationNo ? ` • ${item.vehicleSnapshot?.registrationNo || item.vehicle?.registrationNo}` : ''}
                            </p>
                          </div>
                          <div style={styles.fareAmountWrap}>
                            <span style={styles.fareLabel}>SETTLED FARE</span>
                            <span style={styles.fareValue}>₹{finalFare}</span>
                          </div>
                        </div>

                        {/* Telemetry Row */}
                        <div style={styles.telemetryGrid}>
                          <div style={styles.telemetryItem}>
                            <MapPin size={14} color="#64748B" />
                            <span style={styles.telemetryText} title={locationText}>
                              {locationText}
                            </span>
                          </div>

                          <div style={styles.telemetryItem}>
                            <ShieldCheck size={14} color="#16A34A" />
                            <span style={styles.telemetryText}>
                              Technician: <strong>{technician.name || 'Verified RapidFix Partner'}</strong>
                              {technician.workshopName ? ` (${technician.workshopName})` : ''}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div style={styles.timelineFooter}>
                        <div style={styles.timelineFooterLeft}>
                          {item.handshakePin && (
                            <span style={styles.pinRecordPill}>
                              PIN Verified: <strong>{item.handshakePin}</strong>
                            </span>
                          )}
                          <span style={styles.irdaPill}>IRDAI Compliant</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(item)}
                          disabled={downloadingId === item._id}
                          style={styles.invoiceDownloadBtn}
                          title="Download statutory IRDAI GST Tax Invoice (PDF)"
                        >
                          {downloadingId === item._id ? (
                            <>
                              <RefreshCw size={14} className="animate-spin" />
                              <span>Generating PDF...</span>
                            </>
                          ) : (
                            <>
                              <Download size={14} />
                              <span>Download Tax Invoice (PDF)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ─── MODAL / BOTTOM SHEET: ADD VEHICLE ───────────────────────── */}
        {isAddModalOpen && (
          <div style={styles.modalOverlay} onClick={() => !formSubmitting && setIsAddModalOpen(false)}>
            <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <div>
                  <h3 style={styles.modalHeading}>Register Vehicle to Garage</h3>
                  <p style={styles.modalSub}>
                    Enables one-tap breakdown dispatching and automated GST invoice tax filing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  style={styles.modalCloseBtn}
                  disabled={formSubmitting}
                >
                  <X size={18} />
                </button>
              </div>

              {formError && (
                <div style={styles.modalErrorBanner}>
                  <AlertCircle size={15} color="#DC2626" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div style={styles.modalSuccessBanner}>
                  <CheckCircle2 size={15} color="#16A34A" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <form onSubmit={handleAddVehicle} style={styles.formContainer}>
                {/* Plate Number */}
                <div style={styles.formGroup}>
                  <label style={styles.formLabel}>
                    REGISTRATION NUMBER PLATE *
                  </label>
                  <div style={styles.plateInputWrap}>
                    <span style={styles.platePrefixInd}>IND</span>
                    <input
                      type="text"
                      name="registrationNo"
                      value={formData.registrationNo}
                      onChange={handleInputChange}
                      placeholder="e.g. KA 01 AB 1234"
                      maxLength={15}
                      style={styles.plateInputField}
                      autoFocus
                    />
                  </div>
                </div>

                {/* Make & Model */}
                <div style={styles.formRow}>
                  <div style={{ flex: 1 }}>
                    <label style={styles.formLabel}>MANUFACTURER / BRAND *</label>
                    <input
                      type="text"
                      name="make"
                      value={formData.make}
                      onChange={handleInputChange}
                      placeholder="e.g. Hyundai, Honda, Tata"
                      style={styles.formInput}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.formLabel}>MODEL VARIANT *</label>
                    <input
                      type="text"
                      name="model"
                      value={formData.model}
                      onChange={handleInputChange}
                      placeholder="e.g. Creta SX, Activa 6G"
                      style={styles.formInput}
                    />
                  </div>
                </div>

                {/* Category & Fuel */}
                <div style={styles.formRow}>
                  <div style={{ flex: 1 }}>
                    <label style={styles.formLabel}>VEHICLE TYPE</label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      style={styles.formSelect}
                    >
                      <option value="car">Car (Hatchback / Sedan)</option>
                      <option value="suv">SUV / Crossover</option>
                      <option value="bike">Bike / Motorcycle</option>
                      <option value="scooter">Scooter / Moped</option>
                      <option value="other">Commercial / Truck</option>
                    </select>
                  </div>

                  <div style={{ flex: 1 }}>
                    <label style={styles.formLabel}>FUEL TYPE</label>
                    <select
                      name="fuelType"
                      value={formData.fuelType}
                      onChange={handleInputChange}
                      style={styles.formSelect}
                    >
                      <option value="petrol">Petrol</option>
                      <option value="diesel">Diesel</option>
                      <option value="electric">Electric (EV)</option>
                      <option value="cng">CNG</option>
                      <option value="hybrid">Hybrid</option>
                    </select>
                  </div>
                </div>

                {/* Year & Color */}
                <div style={styles.formRow}>
                  <div style={{ flex: 1 }}>
                    <label style={styles.formLabel}>MFG YEAR</label>
                    <input
                      type="number"
                      name="year"
                      value={formData.year}
                      onChange={handleInputChange}
                      min="1980"
                      max={new Date().getFullYear() + 1}
                      style={styles.formInput}
                    />
                  </div>

                  <div style={{ flex: 1 }}>
                    <label style={styles.formLabel}>VEHICLE COLOR (OPTIONAL)</label>
                    <input
                      type="text"
                      name="color"
                      value={formData.color}
                      onChange={handleInputChange}
                      placeholder="e.g. Polar White"
                      style={styles.formInput}
                    />
                  </div>
                </div>

                {/* Default Toggle Checkbox */}
                <label style={styles.checkboxRow}>
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={formData.isDefault}
                    onChange={handleInputChange}
                    style={styles.checkboxInput}
                  />
                  <div>
                    <span style={styles.checkboxHeading}>Set as Primary Breakdown Vehicle</span>
                    <p style={styles.checkboxSub}>
                      Automatically selects this vehicle when you request emergency roadside assistance.
                    </p>
                  </div>
                </label>

                {/* Submit Buttons */}
                <div style={styles.modalActionRow}>
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    disabled={formSubmitting}
                    style={styles.modalCancelBtn}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    style={styles.modalSubmitBtn}
                  >
                    {formSubmitting ? 'Saving...' : 'Add to Garage'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RAPIDFIX MODERN MASTER DESIGN SYSTEM STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    fontFamily: 'var(--font-body)',
    paddingBottom: '96px', // PWA bottom nav clearance
  },
  container: {
    width: '100%',
    maxWidth: '860px',
    margin: '0 auto',
    padding: '16px 16px 32px 16px',
  },
  topAppBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingBottom: '16px',
    borderBottom: '1px solid #E2E8F0',
    marginBottom: '16px',
    flexWrap: 'wrap',
  },
  topBarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  backButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    color: '#0F172A',
    textDecoration: 'none',
    transition: 'all 0.15s ease',
  },
  appBarBreadcrumb: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  statusDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: '#16A34A',
  },
  statusText: {
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    color: '#64748B',
  },
  appBarTitle: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#0F172A',
    margin: '2px 0 0 0',
    letterSpacing: '-0.02em',
  },
  topBarRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  iconButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    color: '#0F172A',
    cursor: 'pointer',
  },
  addVehicleBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    height: '36px',
    padding: '0 14px',
    borderRadius: '10px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.12)',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    backgroundColor: '#FEE2E2',
    border: '1px solid #FECACA',
    borderRadius: '12px',
    marginBottom: '16px',
  },
  retryBtn: {
    padding: '4px 10px',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },

  // ─── PWA Tab Switcher ───────────────────────────────────────────────────────
  tabNavContainer: {
    display: 'flex',
    gap: '6px',
    backgroundColor: '#F1F5F9',
    padding: '4px',
    borderRadius: '14px',
    marginBottom: '20px',
  },
  tabButton: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px 14px',
    border: 'none',
    borderRadius: '10px',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.18s ease',
  },
  tabButtonActive: {
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
  },

  // ─── Tab Section ────────────────────────────────────────────────────────────
  tabSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  sectionHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '4px',
  },
  sectionHeading: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
    letterSpacing: '-0.01em',
  },
  sectionSub: {
    fontSize: '13px',
    color: '#64748B',
    margin: '3px 0 0 0',
  },

  // ─── Cards Grid ─────────────────────────────────────────────────────────────
  cardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '14px',
  },
  vehicleCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
    transition: 'border-color 0.15s ease',
  },
  vehicleCardPrimary: {
    borderColor: '#93C5FD',
    backgroundColor: '#FAFCFF',
  },

  // ─── Indian HSRP License Plate Styling ───────────────────────────────────────
  hsrpPlateWrapper: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
  },
  hsrpPlate: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    border: '1.5px solid #0F172A',
    borderRadius: '6px',
    overflow: 'hidden',
    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.06)',
  },
  hsrpIndStrip: {
    backgroundColor: '#0284C7',
    color: '#FFFFFF',
    padding: '4px 6px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hsrpChakra: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    border: '1px solid #FFFFFF',
  },
  hsrpIndText: {
    fontSize: '7px',
    fontWeight: 800,
    letterSpacing: '0.05em',
    marginTop: '1px',
  },
  hsrpPlateNumber: {
    padding: '4px 10px',
    fontSize: '13px',
    fontWeight: 800,
    color: '#0F172A',
    letterSpacing: '0.08em',
    fontFamily: 'monospace',
  },
  primaryBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 8px',
    borderRadius: '8px',
    backgroundColor: '#DCFCE7',
    color: '#15803D',
    fontSize: '11px',
    fontWeight: 700,
  },
  makeDefaultBtn: {
    padding: '4px 10px',
    borderRadius: '8px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    border: '1px solid #E2E8F0',
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer',
  },

  // ─── Vehicle Info ───────────────────────────────────────────────────────────
  vehicleInfoWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  vehicleCategoryIconWrap: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: '#F1F5F9',
    color: '#0F172A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleMakeTag: {
    fontSize: '11px',
    fontWeight: 700,
    textTransform: 'uppercase',
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  vehicleModelHeading: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#0F172A',
    margin: '1px 0 0 0',
  },

  // ─── Spec Badges Row ────────────────────────────────────────────────────────
  specBadgesRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  specBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 8px',
    borderRadius: '6px',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    fontSize: '11px',
    fontWeight: 600,
  },

  // ─── Card Footer ────────────────────────────────────────────────────────────
  vehicleCardFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: '8px',
    borderTop: '1px solid #F1F5F9',
  },
  insurancePill: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '11px',
    color: '#15803D',
    fontWeight: 600,
  },
  deleteVehicleBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    backgroundColor: '#FEE2E2',
    color: '#DC2626',
    border: 'none',
    cursor: 'pointer',
    transition: 'opacity 0.15s ease',
  },

  // ─── Filter Bar ─────────────────────────────────────────────────────────────
  filterBarRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
    marginBottom: '4px',
  },
  filterChipGroup: {
    display: 'flex',
    gap: '6px',
  },
  filterChip: {
    padding: '5px 10px',
    borderRadius: '8px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    color: '#64748B',
    fontSize: '11px',
    fontWeight: 700,
    cursor: 'pointer',
  },
  filterChipActive: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderColor: '#0F172A',
  },

  // ─── Timeline List ──────────────────────────────────────────────────────────
  timelineList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  timelineCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
  },
  timelineCardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: '10px',
    borderBottom: '1px solid #F1F5F9',
  },
  timelineTicketInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  ticketPill: {
    padding: '2px 6px',
    borderRadius: '6px',
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '0.04em',
  },
  timelineDateText: {
    fontSize: '12px',
    color: '#64748B',
    fontWeight: 500,
  },
  statusBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 8px',
    borderRadius: '8px',
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.04em',
  },
  statusBadgeCompleted: {
    backgroundColor: '#DCFCE7',
    color: '#15803D',
  },
  statusBadgeCancelled: {
    backgroundColor: '#FEE2E2',
    color: '#B91C1C',
  },
  statusDotInner: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'currentColor',
  },
  timelineBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  serviceRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  serviceIconWrap: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: '#EFF6FF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceTitleText: {
    fontSize: '15px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  serviceSubText: {
    fontSize: '12px',
    color: '#64748B',
    margin: '2px 0 0 0',
  },
  fareAmountWrap: {
    textAlign: 'right',
  },
  fareLabel: {
    display: 'block',
    fontSize: '9px',
    fontWeight: 700,
    color: '#94A3B8',
    letterSpacing: '0.05em',
  },
  fareValue: {
    fontSize: '16px',
    fontWeight: 800,
    color: '#0F172A',
    fontVariantNumeric: 'tabular-nums',
  },
  telemetryGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '10px 12px',
    backgroundColor: '#F8FAFC',
    borderRadius: '10px',
  },
  telemetryItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  telemetryText: {
    fontSize: '12px',
    color: '#475569',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  timelineFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: '8px',
    borderTop: '1px solid #F1F5F9',
    gap: '8px',
    flexWrap: 'wrap',
  },
  timelineFooterLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  pinRecordPill: {
    fontSize: '11px',
    color: '#64748B',
  },
  irdaPill: {
    fontSize: '10px',
    color: '#15803D',
    fontWeight: 600,
    backgroundColor: '#DCFCE7',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  invoiceDownloadBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '7px 14px',
    borderRadius: '8px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },

  // ─── Empty & Skeletons ──────────────────────────────────────────────────────
  emptyCard: {
    backgroundColor: '#FFFFFF',
    border: '1px dashed #CBD5E1',
    borderRadius: '16px',
    padding: '36px 20px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '12px',
  },
  emptyTitle: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  emptySub: {
    fontSize: '13px',
    color: '#64748B',
    maxWidth: '380px',
    margin: '6px 0 16px 0',
    lineHeight: 1.45,
  },
  emptyCtaBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '9px 18px',
    borderRadius: '10px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  emptyCtaLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '9px 18px',
    borderRadius: '10px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    textDecoration: 'none',
    fontSize: '13px',
    fontWeight: 600,
  },
  skeletonCard: {
    height: '160px',
    borderRadius: '16px',
    backgroundColor: '#E2E8F0',
    animation: 'pulse 1.5s ease-in-out infinite',
  },
  skeletonTimelineCard: {
    height: '140px',
    borderRadius: '16px',
    backgroundColor: '#E2E8F0',
    animation: 'pulse 1.5s ease-in-out infinite',
  },

  // ─── Modal / Bottom Sheet ───────────────────────────────────────────────────
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    zIndex: 9999,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '20px',
    width: '100%',
    maxWidth: '480px',
    padding: '24px',
    boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.15)',
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px',
  },
  modalHeading: {
    fontSize: '17px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  modalSub: {
    fontSize: '12px',
    color: '#64748B',
    margin: '3px 0 0 0',
  },
  modalCloseBtn: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#F1F5F9',
    color: '#64748B',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalErrorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    backgroundColor: '#FEE2E2',
    color: '#991B1B',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 500,
    marginBottom: '14px',
  },
  modalSuccessBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    backgroundColor: '#DCFCE7',
    color: '#15803D',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 600,
    marginBottom: '14px',
  },
  formContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  formLabel: {
    fontSize: '11px',
    fontWeight: 700,
    color: '#475569',
    letterSpacing: '0.04em',
  },
  plateInputWrap: {
    display: 'flex',
    alignItems: 'center',
    border: '1.5px solid #0F172A',
    borderRadius: '8px',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  platePrefixInd: {
    backgroundColor: '#0284C7',
    color: '#FFFFFF',
    fontWeight: 800,
    fontSize: '10px',
    padding: '10px 10px',
    letterSpacing: '0.05em',
  },
  plateInputField: {
    flex: 1,
    border: 'none',
    padding: '10px 12px',
    fontSize: '14px',
    fontWeight: 700,
    textTransform: 'uppercase',
    color: '#0F172A',
    letterSpacing: '0.08em',
    outline: 'none',
  },
  formRow: {
    display: 'flex',
    gap: '12px',
  },
  formInput: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '13px',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    boxSizing: 'border-box',
    outline: 'none',
  },
  formSelect: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #CBD5E1',
    fontSize: '13px',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    boxSizing: 'border-box',
    outline: 'none',
  },
  checkboxRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '10px 12px',
    backgroundColor: '#F8FAFC',
    borderRadius: '10px',
    cursor: 'pointer',
  },
  checkboxInput: {
    marginTop: '3px',
    accentColor: '#0F172A',
  },
  checkboxHeading: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#0F172A',
  },
  checkboxSub: {
    fontSize: '11px',
    color: '#64748B',
    margin: '2px 0 0 0',
  },
  modalActionRow: {
    display: 'flex',
    gap: '10px',
    marginTop: '10px',
  },
  modalCancelBtn: {
    flex: 1,
    padding: '10px',
    borderRadius: '10px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#FFFFFF',
    color: '#475569',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  modalSubmitBtn: {
    flex: 2,
    padding: '10px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.1)',
  },
};
