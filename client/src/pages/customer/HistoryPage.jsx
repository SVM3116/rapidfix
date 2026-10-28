import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  Plus,
  Trash2,
  CheckCircle2,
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
  ChevronRight,
  ArrowLeft,
  RefreshCw,
  Bike,
  Truck,
  Zap,
  Flame,
  BatteryCharging
} from 'lucide-react';
import { userAPI, requestAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { downloadInvoicePdf } from '../../utils/generateInvoicePdf';
import CustomSelect from '../../components/ui/CustomSelect';
import AlertModal from '../../components/ui/AlertModal';
import Input from '../../components/ui/Input';
import Card from '../../components/ui/Card';

export default function HistoryPage() {
  const { user } = useAuth();

  // Data state
  const [vehicles, setVehicles] = useState([]);
  const [serviceHistory, setServiceHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalSuccess, setModalSuccess] = useState('');

  // Standardized Alert / Warning Modal State
  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    fieldId: null,
    type: 'warning',
  });

  const showAlert = ({ title, message, fieldId = null, type = 'warning' }) => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      fieldId,
      type,
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // Category & Fuel Options with strictly Lucide React SVG components
  const categoryOptions = [
    { value: 'car', label: 'Car (Sedan / Hatchback)', icon: Car },
    { value: 'suv', label: 'SUV / Compact SUV', icon: Car },
    { value: 'bike', label: 'Bike / Motorcycle', icon: Bike },
    { value: 'scooter', label: 'Scooter / Moped', icon: Bike },
    { value: 'other', label: 'Commercial / Other', icon: Truck },
  ];

  const fuelOptions = [
    { value: 'petrol', label: 'Petrol', icon: Fuel },
    { value: 'diesel', label: 'Diesel', icon: Fuel },
    { value: 'electric', label: 'Electric (EV)', icon: Zap },
    { value: 'cng', label: 'CNG', icon: Flame },
    { value: 'hybrid', label: 'Hybrid', icon: BatteryCharging },
  ];

  // Form state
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

  const getCategoryDetails = (category) => {
    switch ((category || '').toLowerCase()) {
      case 'suv':
        return { label: 'SUV', icon: <Car size={13} color="#0F172A" /> };
      case 'bike':
        return { label: 'Bike', icon: <Bike size={13} color="#0F172A" /> };
      case 'scooter':
        return { label: 'Scooter', icon: <Bike size={13} color="#0F172A" /> };
      case 'other':
        return { label: 'Commercial / Other', icon: <Truck size={13} color="#0F172A" /> };
      case 'car':
      default:
        return { label: 'Car', icon: <Car size={13} color="#0F172A" /> };
    }
  };

  // Filter state for service history
  const [statusFilter, setStatusFilter] = useState('all');

  // Load vehicles and past service history on mount
  useEffect(() => {
    fetchGarageData();
  }, []);

  const fetchGarageData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [vehiclesRes, historyRes] = await Promise.allSettled([
        userAPI.getVehicles(),
        requestAPI.getUserHistory(1, 20)
      ]);

      if (vehiclesRes.status === 'fulfilled' && vehiclesRes.value.success) {
        setVehicles(vehiclesRes.value.vehicles || []);
      } else if (vehiclesRes.status === 'rejected') {
        console.error('Failed to load vehicles:', vehiclesRes.reason);
      }

      if (historyRes.status === 'fulfilled' && historyRes.value.success) {
        setServiceHistory(historyRes.value.data || []);
      } else if (historyRes.status === 'rejected') {
        console.error('Failed to load service history:', historyRes.reason);
      }
    } catch (err) {
      console.error('Error fetching garage data:', err);
      setError('Unable to load garage records. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleAddVehicle = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setModalSuccess('');

    // Concise, professional client-side validations with auto-focus
    if (!formData.make.trim()) {
      showAlert({
        title: 'Manufacturer Required',
        message: 'Please enter the vehicle manufacturer or brand (e.g. Honda, Hyundai, Maruti).',
        fieldId: 'vehicle-make-input',
        type: 'warning',
      });
      return;
    }
    if (!formData.model.trim()) {
      showAlert({
        title: 'Model Name Required',
        message: 'Please enter the vehicle model name (e.g. Creta SX, Activa 6G, Swift).',
        fieldId: 'vehicle-model-input',
        type: 'warning',
      });
      return;
    }
    const yearNum = Number(formData.year);
    const currentYear = new Date().getFullYear();
    if (isNaN(yearNum) || yearNum < 1980 || yearNum > currentYear + 1) {
      showAlert({
        title: 'Valid Year Required',
        message: `Please enter a manufacturing year between 1980 and ${currentYear + 1}.`,
        fieldId: 'vehicle-year-input',
        type: 'warning',
      });
      return;
    }
    if (!formData.registrationNo.trim()) {
      showAlert({
        title: 'Number Plate Required',
        message: 'Please enter the vehicle registration plate (e.g. KA-01-AB-1234).',
        fieldId: 'vehicle-reg-input',
        type: 'warning',
      });
      return;
    }

    setActionLoading(true);
    try {
      const res = await userAPI.addVehicle({
        ...formData,
        registrationNo: formData.registrationNo.trim().toUpperCase()
      });

      if (res.success) {
        setVehicles(res.vehicles || []);
        setModalSuccess('Vehicle registered to garage successfully!');
        setTimeout(() => {
          setIsAddModalOpen(false);
          setModalSuccess('');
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
        }, 800);
      } else {
        showAlert({
          title: 'Could Not Save Vehicle',
          message: res.message || 'Please check your vehicle details and try again.',
          type: 'error',
        });
      }
    } catch (err) {
      console.error('Add vehicle error:', err);
      showAlert({
        title: 'Registration Error',
        message: err.response?.data?.message || 'Could not register vehicle. Please verify plate number and try again.',
        type: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetDefault = async (vehicleId) => {
    setActionLoading(true);
    try {
      const res = await userAPI.setDefaultVehicle(vehicleId);
      if (res.success) {
        setVehicles(res.vehicles || []);
      }
    } catch (err) {
      console.error('Failed to set default vehicle:', err);
      alert(err.response?.data?.message || 'Could not update default vehicle.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteVehicle = async (vehicleId, vehicleName) => {
    if (!window.confirm(`Are you sure you want to remove ${vehicleName} from your garage?`)) {
      return;
    }

    setActionLoading(true);
    try {
      const res = await userAPI.deleteVehicle(vehicleId);
      if (res.success) {
        setVehicles(res.vehicles || []);
      }
    } catch (err) {
      console.error('Failed to delete vehicle:', err);
      alert(err.response?.data?.message || 'Could not remove vehicle.');
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered service requests
  const filteredHistory = serviceHistory.filter((req) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'completed') return req.status === 'completed';
    if (statusFilter === 'cancelled') return req.status === 'cancelled';
    return true;
  });

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Breadcrumb / Navigation Header */}
        <div style={styles.topHeader}>
          <div style={styles.titleWrap}>
            <Link to="/services" style={styles.backLink}>
              <ArrowLeft size={16} /> Services
            </Link>
            <div style={styles.headerTagWrap}>
              <span style={styles.liveTag}>
                <span style={styles.liveDot} /> Verified Garage
              </span>
            </div>
            <h1 style={styles.pageTitle}>Saved Vehicles & Service Garage</h1>
            <p style={styles.pageSubtitle}>
              Manage your registered vehicle fleet, inspect verified roadside repair timelines, and retrieve statutory IRDAI GST tax invoices.
            </p>
          </div>

          <div style={styles.topActions}>
            <button
              onClick={() => setIsAddModalOpen(true)}
              style={styles.primaryAddBtn}
              id="btn-add-vehicle-top"
            >
              <Plus size={18} /> Add New Vehicle
            </button>
            <button
              onClick={fetchGarageData}
              disabled={loading}
              style={styles.refreshBtn}
              title="Refresh garage records"
            >
              <RefreshCw size={16} className={loading ? 'spin-animation' : ''} />
            </button>
          </div>
        </div>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={18} color="#DC2626" />
            <span>{error}</span>
            <button onClick={fetchGarageData} style={styles.retryBtn}>Retry</button>
          </div>
        )}

        {/* SECTION 1: SAVED VEHICLES FLEET */}
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <div>
              <h2 style={styles.sectionTitle}>
                <Car size={20} color="#0F172A" /> Registered Vehicles Fleet ({vehicles.length})
              </h2>
              <p style={styles.sectionSub}>
                Your default vehicle automatically fills when launching an emergency breakdown dispatch.
              </p>
            </div>
            <button
              onClick={() => setIsAddModalOpen(true)}
              style={styles.secondaryAddBtn}
              id="btn-add-vehicle-inline"
            >
              <Plus size={16} /> Add Vehicle
            </button>
          </div>

          {loading ? (
            <div style={styles.skeletonGrid}>
              {[1, 2].map((i) => (
                <div key={i} style={styles.skeletonCard} />
              ))}
            </div>
          ) : vehicles.length === 0 ? (
            <div style={styles.emptyCard}>
              <div style={styles.emptyIconCircle}>
                <Car size={36} color="#64748B" />
              </div>
              <h3 style={styles.emptyTitle}>No Vehicles in Garage Yet</h3>
              <p style={styles.emptyDesc}>
                Add your car, motorcycle, or scooter to speed up roadside assistance dispatches and receive GST invoices.
              </p>
              <button
                onClick={() => setIsAddModalOpen(true)}
                style={styles.emptyCtaBtn}
              >
                <Plus size={18} /> Register Your First Vehicle
              </button>
            </div>
          ) : (
            <div style={styles.vehicleGrid}>
              {vehicles.map((v) => (
                <Card
                  key={v._id}
                  variant={v.isDefault ? 'selected' : 'default'}
                  padding="lg"
                  style={styles.vehicleCard}
                >
                  <div style={styles.cardTopRow}>
                    <div style={styles.vehicleBrandWrap}>
                      <span style={styles.vehicleMake}>{v.make}</span>
                      <h3 style={styles.vehicleModel}>{v.model}</h3>
                    </div>
                    {v.isDefault ? (
                      <span style={styles.defaultBadge}>
                        <CheckCircle2 size={13} /> Primary
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSetDefault(v._id)}
                        disabled={actionLoading}
                        style={styles.setDefaultBtn}
                        title="Set as primary default vehicle"
                      >
                        Make Default
                      </button>
                    )}
                  </div>

                  <div style={styles.plateRow}>
                    <span style={styles.plateBadge}>
                      {v.registrationNo || 'NO PLATE'}
                    </span>
                    <span style={styles.categoryBadge}>
                      {getCategoryDetails(v.category).icon} {getCategoryDetails(v.category).label}
                    </span>
                    <span style={styles.fuelBadge}>
                      <Fuel size={12} /> {v.fuelType?.toUpperCase() || 'PETROL'}
                    </span>
                    <span style={styles.yearBadge}>
                      <Calendar size={12} /> {v.year}
                    </span>
                  </div>

                  {v.color && (
                    <p style={styles.colorText}>
                      Color: <strong>{v.color}</strong>
                    </p>
                  )}

                  <div style={styles.cardFooter}>
                    <span style={styles.vehicleVerifiedNote}>
                      <ShieldCheck size={14} color="#16A34A" /> FastTag & Insurance Ready
                    </span>
                    <button
                      onClick={() => handleDeleteVehicle(v._id, `${v.make} ${v.model}`)}
                      disabled={actionLoading}
                      style={styles.deleteVehicleBtn}
                      title="Remove vehicle from garage"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 2: PAST SERVICE TIMELINE */}
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <div>
              <h2 style={styles.sectionTitle}>
                <Clock size={20} color="#0F172A" /> Past Service Timeline & Invoices
              </h2>
              <p style={styles.sectionSub}>
                Authorized audit history of emergency breakdown dispatches and official IRDAI insurance reimbursement receipts.
              </p>
            </div>

            {/* Filter Tabs */}
            <div style={styles.filterGroup}>
              {['all', 'completed', 'cancelled'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  style={{
                    ...styles.filterBtn,
                    ...(statusFilter === tab ? styles.filterBtnActive : {}),
                  }}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={styles.skeletonTimeline}>
              {[1, 2, 3].map((i) => (
                <div key={i} style={styles.skeletonTimelineCard} />
              ))}
            </div>
          ) : filteredHistory.length === 0 ? (
            <div style={styles.emptyCard}>
              <div style={styles.emptyIconCircle}>
                <Wrench size={36} color="#64748B" />
              </div>
              <h3 style={styles.emptyTitle}>
                {statusFilter === 'all'
                  ? 'No Breakdown Requests Recorded'
                  : `No ${statusFilter} Services Found`}
              </h3>
              <p style={styles.emptyDesc}>
                When you request roadside assistance, your verified service records, technician diagnostics, and statutory GST insurance dossiers will appear here.
              </p>
              <Link to="/services" style={styles.emptyCtaLink}>
                Book Roadside Assistance
              </Link>
            </div>
          ) : (
            <div style={styles.timelineList}>
              {filteredHistory.map((item) => {
                const finalAmt = (item.fare && (
                  (item.fare.finalFare && Number(item.fare.finalFare) > 0)
                    ? Number(item.fare.finalFare)
                    : (item.fare.estimatedFare || item.fare.totalFare || 0)
                )) || 0;
                const statusColor =
                  item.status === 'completed' ? '#16A34A' :
                    item.status === 'cancelled' ? '#DC2626' : '#D97706';

                return (
                  <Card key={item._id} variant="default" padding="md" style={styles.timelineCard}>
                    {/* Left Indicator & Date */}
                    <div style={styles.timelineLeftCol}>
                      <div style={{ ...styles.timelineDot, backgroundColor: statusColor }} />
                      <span style={styles.timelineDate}>
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                      <span style={styles.timelineTime}>
                        {new Date(item.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      <span
                        style={{
                          ...styles.statusBadge,
                          color: statusColor,
                          backgroundColor: `${statusColor}14`,
                          borderColor: `${statusColor}33`
                        }}
                      >
                        {item.status.toUpperCase()}
                      </span>
                    </div>

                    {/* Middle: Service & Mechanic Specs */}
                    <div style={styles.timelineMidCol}>
                      <div style={styles.serviceTitleRow}>
                        <h4 style={styles.serviceName}>
                          {item.serviceTitle || item.issueType || 'Emergency Breakdown Service'}
                        </h4>
                        <span style={styles.amountPill}>
                          ₹{Number(finalAmt).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div style={styles.timelineMetaGrid}>
                        {/* Vehicle Spec */}
                        <div style={styles.metaItem}>
                          <Car size={14} color="#64748B" />
                          <span>
                            {item.vehicle?.make ? `${item.vehicle.make} ${item.vehicle.model}` : 'Registered Vehicle'}
                            {item.vehicle?.registrationNo ? ` • ${item.vehicle.registrationNo}` : ''}
                          </span>
                        </div>

                        {/* Location */}
                        <div style={styles.metaItem}>
                          <MapPin size={14} color="#64748B" />
                          <span style={styles.metaAddress}>
                            {item.address || item.location?.address || 'Breakdown Location'}
                          </span>
                        </div>

                        {/* Mechanic Partner */}
                        <div style={styles.metaItem}>
                          <Wrench size={14} color="#64748B" />
                          <span>
                            Technician: <strong>{item.mechanicId?.name || 'Assigned Partner'}</strong>
                            {item.mechanicId?.shopName ? ` (${item.mechanicId.shopName})` : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div style={styles.timelineRightCol}>
                      {item.status === 'completed' ? (
                        <button
                          type="button"
                          onClick={() => downloadInvoicePdf(item)}
                          style={styles.invoiceActionBtn}
                          title="Download statutory IRDAI GST Tax Invoice (PDF)"
                        >
                          <FileText size={15} />
                          <span>Download Invoice (PDF)</span>
                        </button>
                      ) : (
                        <span style={styles.invoiceUnavailableNote}>
                          Invoice upon completion
                        </span>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* MODAL: ADD NEW VEHICLE */}
      {isAddModalOpen && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <div style={styles.modalTitleWrap}>
                <Car size={22} color="#0F172A" />
                <h3 style={styles.modalTitle}>Add Vehicle to Garage</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={styles.closeModalBtn}
              >
                <X size={18} />
              </button>
            </div>

            {modalSuccess && (
              <div style={styles.modalAlertSuccess}>
                <CheckCircle2 size={16} />
                <span>{modalSuccess}</span>
              </div>
            )}

            <form onSubmit={handleAddVehicle} noValidate style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <Input
                    label="Manufacturer / Make"
                    id="vehicle-make-input"
                    name="make"
                    value={formData.make}
                    onChange={handleInputChange}
                    placeholder="e.g. Hyundai, Honda, Maruti"
                    required
                    autoComplete="off"
                  />
                </div>
                <div style={styles.formGroup}>
                  <Input
                    label="Model Name"
                    id="vehicle-model-input"
                    name="model"
                    value={formData.model}
                    onChange={handleInputChange}
                    placeholder="e.g. Creta SX, Activa 6G"
                    required
                    autoComplete="off"
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <Input
                    label="Manufacturing Year"
                    id="vehicle-year-input"
                    name="year"
                    type="number"
                    value={formData.year}
                    onChange={handleInputChange}
                    min="1980"
                    max={new Date().getFullYear() + 1}
                    required
                  />
                </div>
                <div style={styles.formGroup}>
                  <Input
                    label="Registration Number Plate"
                    id="vehicle-reg-input"
                    name="registrationNo"
                    value={formData.registrationNo}
                    onChange={handleInputChange}
                    placeholder="e.g. KA-01-AB-1234"
                    required
                    inputStyle={{ textTransform: 'uppercase' }}
                    autoComplete="off"
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <CustomSelect
                    label="Vehicle Category"
                    id="vehicle-category-select"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    options={categoryOptions}
                    required
                  />
                </div>
                <div style={styles.formGroup}>
                  <CustomSelect
                    label="Fuel / Engine Type"
                    id="vehicle-fuel-select"
                    name="fuelType"
                    value={formData.fuelType}
                    onChange={handleInputChange}
                    options={fuelOptions}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <Input
                    label="Vehicle Color (Optional)"
                    id="vehicle-color-input"
                    name="color"
                    value={formData.color}
                    onChange={handleInputChange}
                    placeholder="e.g. White, Red, Black"
                    autoComplete="off"
                  />
                </div>
              </div>

              <div style={styles.checkboxGroup}>
                <label style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={formData.isDefault}
                    onChange={handleInputChange}
                    style={styles.checkbox}
                  />
                  <span>Set as primary default vehicle for breakdown dispatches</span>
                </label>
              </div>

              <div style={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  style={styles.cancelBtn}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={styles.submitBtn}
                >
                  {actionLoading ? 'Saving Vehicle...' : 'Save Vehicle to Garage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Standardized RapidFix Alert / Warning Popup Modal */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        fieldId={alertConfig.fieldId}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN SYSTEM STYLES (Midnight Slate #0F172A, Canvas #F8FAFC)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    padding: '1.25rem 1rem 5.5rem 1rem',
    fontFamily: 'var(--font-body)',
  },
  container: {
    width: '100%',
    maxWidth: '100%',
    margin: '0 auto',
  },
  topHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '1.25rem',
    marginBottom: '2rem',
    paddingBottom: '1.5rem',
    borderBottom: '1px solid #E2E8F0',
  },
  titleWrap: {
    flex: '1 1 500px',
  },
  backLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.85rem',
    color: '#64748B',
    textDecoration: 'none',
    fontWeight: '500',
    marginBottom: '0.5rem',
  },
  headerTagWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    marginBottom: '0.5rem',
  },
  screenTag: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#475569',
    backgroundColor: '#E2E8F0',
    padding: '0.2rem 0.55rem',
    borderRadius: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  liveTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    padding: '0.2rem 0.55rem',
    borderRadius: '999px',
  },
  liveDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#16A34A',
  },
  pageTitle: {
    fontSize: '1.45rem',
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: '-0.025em',
    margin: '0 0 0.35rem 0',
  },
  pageSubtitle: {
    fontSize: '0.85rem',
    color: '#64748B',
    lineHeight: '1.45',
    margin: 0,
    maxWidth: '680px',
  },
  topActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  primaryAddBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '0.7rem 1.15rem',
    fontSize: '0.875rem',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(15,23,42,0.12)',
    transition: 'background-color 0.15s ease',
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
    backgroundColor: '#FFFFFF',
    color: '#475569',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: '#FEF2F2',
    color: '#991B1B',
    border: '1px solid #FCA5A5',
    borderRadius: '8px',
    padding: '0.85rem 1rem',
    marginBottom: '1.5rem',
    fontSize: '0.875rem',
  },
  retryBtn: {
    marginLeft: 'auto',
    backgroundColor: '#991B1B',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '4px',
    padding: '0.35rem 0.75rem',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  section: {
    marginBottom: '3rem',
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: '0.75rem',
    marginBottom: '1.25rem',
  },
  sectionTitle: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1.15rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 0.25rem 0',
  },
  sectionSub: {
    fontSize: '0.85rem',
    color: '#64748B',
    margin: 0,
  },
  secondaryAddBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '0.45rem 0.85rem',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  filterGroup: {
    display: 'flex',
    backgroundColor: '#E2E8F0',
    padding: '3px',
    borderRadius: '8px',
  },
  filterBtn: {
    border: 'none',
    backgroundColor: 'transparent',
    color: '#64748B',
    fontSize: '0.8rem',
    fontWeight: '600',
    padding: '0.35rem 0.75rem',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  filterBtnActive: {
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
  },
  vehicleGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    gap: '0.85rem',
  },
  vehicleCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '1.25rem',
    boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    position: 'relative',
    transition: 'border-color 0.15s ease',
  },
  vehicleCardDefault: {
    borderColor: '#16A34A',
    boxShadow: '0 2px 6px rgba(22,163,74,0.08)',
  },
  cardTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  vehicleBrandWrap: {
    display: 'flex',
    flexDirection: 'column',
  },
  vehicleMake: {
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    color: '#64748B',
    fontWeight: '700',
    letterSpacing: '0.04em',
  },
  vehicleModel: {
    fontSize: '1.2rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0.15rem 0 0 0',
  },
  defaultBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    padding: '0.25rem 0.6rem',
    borderRadius: '999px',
  },
  setDefaultBtn: {
    backgroundColor: '#F1F5F9',
    color: '#475569',
    border: '1px solid #E2E8F0',
    borderRadius: '6px',
    padding: '0.25rem 0.55rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  plateRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  plateBadge: {
    fontFamily: 'monospace',
    fontWeight: '700',
    fontSize: '0.9rem',
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    border: '1.5px solid #0F172A',
    borderRadius: '4px',
    padding: '0.25rem 0.55rem',
    letterSpacing: '0.05em',
  },
  categoryBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#0369A1',
    backgroundColor: '#E0F2FE',
    border: '1px solid #BAE6FD',
    borderRadius: '4px',
    padding: '0.25rem 0.55rem',
    letterSpacing: '0.02em',
  },
  fuelBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    padding: '0.25rem 0.5rem',
    borderRadius: '4px',
  },
  yearBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#64748B',
    backgroundColor: '#F1F5F9',
    padding: '0.25rem 0.5rem',
    borderRadius: '4px',
  },
  colorText: {
    fontSize: '0.8rem',
    color: '#64748B',
    margin: 0,
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid #F1F5F9',
    paddingTop: '0.75rem',
    marginTop: 'auto',
  },
  vehicleVerifiedNote: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontSize: '0.75rem',
    color: '#16A34A',
    fontWeight: '600',
  },
  deleteVehicleBtn: {
    backgroundColor: 'transparent',
    color: '#94A3B8',
    border: 'none',
    cursor: 'pointer',
    padding: '0.3rem',
    borderRadius: '4px',
    transition: 'color 0.15s ease',
  },
  timelineList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  timelineCard: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '1.25rem',
    boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '1.5rem',
    flexWrap: 'wrap',
  },
  timelineLeftCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '0.25rem',
    minWidth: '110px',
  },
  timelineDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    marginBottom: '0.2rem',
  },
  timelineDate: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#0F172A',
  },
  timelineTime: {
    fontSize: '0.75rem',
    color: '#64748B',
    marginBottom: '0.25rem',
  },
  statusBadge: {
    fontSize: '0.7rem',
    fontWeight: '800',
    padding: '0.2rem 0.45rem',
    borderRadius: '4px',
    border: '1px solid transparent',
    letterSpacing: '0.04em',
  },
  timelineMidCol: {
    flex: '1 1 320px',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
  },
  serviceTitleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serviceName: {
    fontSize: '1.05rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: 0,
  },
  amountPill: {
    fontSize: '1.05rem',
    fontWeight: '800',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    padding: '0.25rem 0.65rem',
    borderRadius: '6px',
  },
  timelineMetaGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.825rem',
    color: '#475569',
  },
  metaAddress: {
    color: '#64748B',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '240px',
  },
  timelineRightCol: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: '150px',
    marginLeft: 'auto',
  },
  invoiceActionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    cursor: 'pointer',
    textDecoration: 'none',
    fontSize: '0.8rem',
    fontWeight: '600',
    padding: '0.6rem 0.95rem',
    borderRadius: '8px',
    boxShadow: '0 1px 2px rgba(15,23,42,0.1)',
  },
  invoiceUnavailableNote: {
    fontSize: '0.75rem',
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    border: '1px dashed #CBD5E1',
    borderRadius: '12px',
    padding: '3rem 1.5rem',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem',
  },
  emptyTitle: {
    fontSize: '1.15rem',
    fontWeight: '700',
    color: '#0F172A',
    margin: '0 0 0.5rem 0',
  },
  emptyDesc: {
    fontSize: '0.875rem',
    color: '#64748B',
    maxWidth: '440px',
    lineHeight: '1.5',
    margin: '0 0 1.25rem 0',
  },
  emptyCtaBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '8px',
    padding: '0.65rem 1.1rem',
    fontSize: '0.875rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  emptyCtaLink: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    textDecoration: 'none',
    borderRadius: '8px',
    padding: '0.65rem 1.1rem',
    fontSize: '0.875rem',
    fontWeight: '600',
  },
  skeletonGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '1.25rem',
  },
  skeletonCard: {
    height: '160px',
    backgroundColor: '#E2E8F0',
    borderRadius: '12px',
    animation: 'pulse 1.5s infinite',
  },
  skeletonTimeline: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  skeletonTimelineCard: {
    height: '110px',
    backgroundColor: '#E2E8F0',
    borderRadius: '12px',
    animation: 'pulse 1.5s infinite',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    zIndex: 9999,
    backdropFilter: 'blur(3px)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    maxWidth: '540px',
    width: '100%',
    padding: '1.75rem',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.25rem',
  },
  modalTitleWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  modalTitle: {
    fontSize: '1.25rem',
    fontWeight: '800',
    color: '#0F172A',
    margin: 0,
  },
  closeModalBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#64748B',
    cursor: 'pointer',
    padding: '0.25rem',
  },
  modalAlertError: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#FEF2F2',
    color: '#991B1B',
    border: '1px solid #FCA5A5',
    borderRadius: '6px',
    padding: '0.65rem 0.85rem',
    fontSize: '0.825rem',
    marginBottom: '1rem',
  },
  modalAlertSuccess: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    backgroundColor: '#F0FDF4',
    color: '#166534',
    border: '1px solid #86EFAC',
    borderRadius: '6px',
    padding: '0.65rem 0.85rem',
    fontSize: '0.825rem',
    marginBottom: '1rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  formRow: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  formGroup: {
    flex: '1 1 220px',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#334155',
  },
  input: {
    width: '100%',
    padding: '0.65rem 0.85rem',
    fontSize: '0.875rem',
    borderRadius: '6px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    outline: 'none',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '0.65rem 0.85rem',
    fontSize: '0.875rem',
    borderRadius: '6px',
    border: '1px solid #CBD5E1',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    outline: 'none',
    boxSizing: 'border-box',
  },
  checkboxGroup: {
    padding: '0.5rem 0',
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    color: '#334155',
    cursor: 'pointer',
  },
  checkbox: {
    width: '16px',
    height: '16px',
    cursor: 'pointer',
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.75rem',
    marginTop: '0.75rem',
  },
  cancelBtn: {
    backgroundColor: '#FFFFFF',
    color: '#64748B',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    padding: '0.6rem 1rem',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  submitBtn: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '6px',
    padding: '0.6rem 1.25rem',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(15,23,42,0.15)',
  },
};
