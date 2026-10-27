/**
 * ============================================================================
 * FILE: client/src/pages/mechanic/KYCPage.jsx
 * ============================================================================
 *
 * RAPIDFIX MECHANIC ONBOARDING & KYC VERIFICATION SCREEN (STITCH SCREEN 8)
 * Strict PWA Mobile-First Architecture (Centered 480px shell on desktop, 100% on mobile)
 *
 * RECENT REFINEMENTS:
 * 1. REMOVED "Operating City" everywhere (Backend, Frontend, Database).
 * 2. MULTIPLE SERVICE VEHICLES SELECTION: Multi-select enabled across recovery fleet
 *    (Motorcycle, Scooter, Service Car / Van, Recovery Truck) with visual check indicators.
 * 3. ELIMINATED REDUNDANT LOGOUT BUTTON: Removed duplicate logout button from top app bar
 *    leaving the single authoritative account avatar dropdown in the global navigation bar.
 * 4. STRICT DASHBOARD GATE: Unregistered / pending partners strictly see onboarding / review.
 * ============================================================================
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mechanicAPI } from '../../services/api';
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Building2,
  Wrench,
  Truck,
  Car,
  Bike,
  FileText,
  Camera,
  UploadCloud,
  Trash2,
  Loader2,
  RefreshCw,
  ExternalLink,
  Info,
  MapPin,
  Phone,
  User,
  Check,
  AlertOctagon,
  Sparkles,
  ChevronRight,
  CreditCard,
  AlertTriangle,
  X
} from 'lucide-react';

const SKILL_OPTIONS = [
  {
    id: 'puncture_repair',
    label: 'Tyre Puncture & Replacement',
    desc: 'Tubeless puncture plug, tube replacement & stepney wheel swap',
    priceText: '₹249 – ₹449',
    category: 'All Vehicles',
    requiredVehicles: ['bike', 'scooter', 'car', 'truck'],
  },
  {
    id: 'battery_jumpstart',
    label: 'Battery Jumpstart & Boost',
    desc: '12V/24V booster cables, dead battery kickstart & boost',
    priceText: '₹299 – ₹599',
    category: 'All Vehicles',
    requiredVehicles: ['bike', 'scooter', 'car', 'truck'],
  },
  {
    id: 'fuel_delivery',
    label: 'Emergency Fuel Delivery',
    desc: 'Emergency 3L–5L petrol or diesel canister delivery to spot',
    priceText: '₹299 – ₹499',
    category: 'All Vehicles',
    requiredVehicles: ['bike', 'scooter', 'car', 'truck'],
  },
  {
    id: 'key_unlock',
    label: 'Vehicle Key Lockout Assist',
    desc: 'Under-seat scooter lock, car door lockout & key extraction',
    priceText: '₹349 – ₹499',
    category: 'All Vehicles',
    requiredVehicles: ['bike', 'scooter', 'car', 'truck'],
  },
  {
    id: 'engine_repair',
    label: 'Engine Mechanical Diagnosis',
    desc: 'Chain/CVT belt snap, clutch/accelerator cable & engine stall',
    priceText: '₹299 – ₹899',
    category: 'All Vehicles',
    requiredVehicles: ['bike', 'scooter', 'car', 'truck'],
  },
  {
    id: 'electrical_repair',
    label: 'Alternator & Fuse Wiring',
    desc: 'Spark plug, alternator, wiring short & lighting harness',
    priceText: '₹349 – ₹799',
    category: 'All Vehicles',
    requiredVehicles: ['bike', 'scooter', 'car', 'truck'],
  },
  {
    id: 'overheating',
    label: 'Coolant & Radiator Flush',
    desc: 'Radiator boil, coolant refill, thermostat & pressure test',
    priceText: '₹599 – ₹749',
    category: 'Service Car / Van Required',
    requiredVehicles: ['car', 'truck'],
  },
  {
    id: 'battery_replacement',
    label: 'Battery Replacement',
    desc: 'New automotive battery delivery, on-site install & disposal',
    priceText: '₹499 + Battery',
    category: 'Service Car / Van Required',
    requiredVehicles: ['car', 'truck'],
  },
  {
    id: 'towing',
    label: 'Wheel-Lift & Flatbed Towing',
    desc: 'Hydraulic under-lift, flatbed carrier & accident recovery',
    priceText: '₹799 – ₹1,799',
    category: 'Recovery Truck Required',
    requiredVehicles: ['truck'],
  },
  {
    id: 'general',
    label: 'General Roadside Assistance',
    desc: 'Comprehensive on-site emergency inspection & minor fixes',
    priceText: '₹349 – ₹599',
    category: 'All Vehicles',
    requiredVehicles: ['bike', 'scooter', 'car', 'truck'],
  },
];

const VEHICLE_TYPES = [
  { id: 'bike', label: 'Motorcycle', sub: 'Standard 2W', icon: Bike },
  { id: 'scooter', label: 'Scooter', sub: 'Gearless 2W', icon: Bike },
  { id: 'car', label: 'Service Car / Van', sub: 'Mobile Workshop', icon: Car },
  { id: 'truck', label: 'Recovery Truck', sub: 'Towing & Flatbed', icon: Truck },
];

export default function KYCPage() {
  const { user, login, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  // Screen View: 'loading' | 'form' | 'status'
  const [viewMode, setViewMode] = useState('loading');
  const [currentStep, setCurrentStep] = useState(1);
  const [profileData, setProfileData] = useState(null);

  // Form Fields State (Operating City fully removed; Multiple Vehicles enabled)
  const [formData, setFormData] = useState({
    name: '',
    shopName: '',
    shopAddress: '',
    experienceYears: 3,
    aadharNumber: '',
    drivingLicenceNo: '',
    panNumber: '',
    ownVehicleTypes: ['bike'], // Multi-select array of vehicle IDs
    ownVehicleNumber: '',
    ownVehicleModel: '',
    skills: ['puncture_repair', 'battery_jumpstart'],
  });

  // Dynamically computed skill capability based on selected vehicle fleet
  const availableSkills = useMemo(() => {
    return SKILL_OPTIONS.filter((s) =>
      s.requiredVehicles.some((v) => formData.ownVehicleTypes.includes(v))
    );
  }, [formData.ownVehicleTypes]);

  const lockedSkills = useMemo(() => {
    return SKILL_OPTIONS.filter(
      (s) => !s.requiredVehicles.some((v) => formData.ownVehicleTypes.includes(v))
    );
  }, [formData.ownVehicleTypes]);

  // Uploaded Files State
  const [files, setFiles] = useState({
    workshopPhoto: null,
    toolkitPhoto: null,
    aadhaar: null,
    drivingLicence: null,
    policeCertificate: null,
    vehicleRC: null,
  });

  // Local Previews
  const [filePreviews, setFilePreviews] = useState({});

  // Submission & Validation States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [declarationAgreed, setDeclarationAgreed] = useState(false);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);

  // Friendly Alert / Warning Popup Modal State (No legalistic audit banners)
  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    fieldId: null,
    step: null,
    type: 'warning', // 'warning' | 'error' | 'info'
  });

  /**
   * Trigger Friendly Alert / Warning Popup Modal
   */
  const showAlert = ({ title, message, fieldId = null, step = null, type = 'warning' }) => {
    setAlertModal({
      isOpen: true,
      title: title || 'Attention Required',
      message: message || 'Please check the required information.',
      fieldId,
      step,
      type,
    });
  };

  /**
   * Close Alert Popup and smoothly focus the field requiring attention
   */
  const closeAlert = () => {
    const targetFieldId = alertModal.fieldId;
    const targetStep = alertModal.step;
    setAlertModal((prev) => ({ ...prev, isOpen: false }));

    if (targetStep && targetStep !== currentStep) {
      jumpToStepAndFocus(targetStep, targetFieldId);
    } else if (targetFieldId) {
      setTimeout(() => {
        const el = document.getElementById(targetFieldId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
          el.classList.add('field-highlight-pulse');
          setTimeout(() => el.classList.remove('field-highlight-pulse'), 2500);
        }
      }, 100);
    }
  };

  /**
   * Load real mechanic profile on mount to inspect current verification status
   */
  const loadProfile = async (silent = false) => {
    if (!silent) setViewMode('loading');
    setSubmitError(null);
    try {
      const res = await mechanicAPI.getKYCStatus();
      if (res && res.success && res.user) {
        const u = res.user;
        setProfileData(u);
        if (updateUser) {
          updateUser(u);
        }

        // Normalize multiple vehicle types
        let initialVehicles = ['bike'];
        if (Array.isArray(u.ownVehicleTypes) && u.ownVehicleTypes.length > 0) {
          initialVehicles = u.ownVehicleTypes;
        } else if (u.ownVehicleType) {
          initialVehicles = [u.ownVehicleType];
        }

        // Populate existing form fields
        setFormData((prev) => ({
          ...prev,
          name: u.name && u.name !== 'Mechanic Partner' ? u.name : prev.name,
          shopName: u.shopName || u.workshopName || prev.shopName,
          shopAddress: u.shopAddress || u.address || prev.shopAddress,
          experienceYears: u.experienceYears ?? prev.experienceYears,
          aadharNumber: u.aadharNumber || prev.aadharNumber,
          drivingLicenceNo: u.drivingLicenceNo || prev.drivingLicenceNo,
          panNumber: u.panNumber || prev.panNumber,
          ownVehicleTypes: initialVehicles,
          ownVehicleNumber: u.ownVehicleNumber || prev.ownVehicleNumber,
          ownVehicleModel: u.ownVehicleModel || prev.ownVehicleModel,
          skills: (() => {
            const allowed = SKILL_OPTIONS
              .filter((s) => s.requiredVehicles.some((v) => initialVehicles.includes(v)))
              .map((s) => s.id);
            const raw = Array.isArray(u.skills) && u.skills.length > 0 ? u.skills : prev.skills;
            const filtered = raw.filter((sk) => allowed.includes(sk));
            return filtered.length > 0 ? filtered : [allowed[0] || 'puncture_repair'];
          })(),
        }));

        // Strict Onboarding Gate:
        // Show status view only if mechanic has submitted an application
        const hasSubmitted = 
          u.verificationStatus === 'approved' ||
          u.verificationStatus === 'rejected' ||
          u.verificationStatus === 'suspended' ||
          (u.verificationStatus === 'pending' && ((Array.isArray(u.documents) && u.documents.length > 0) || u.workshopName || u.shopName));

        if (hasSubmitted) {
          setViewMode('status');
        } else {
          setViewMode('form');
        }
      } else {
        setViewMode('form');
      }
    } catch (err) {
      console.warn('KYC status fetch fallback:', err);
      setViewMode('form');
    } finally {
      setIsRefreshingStatus(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  /**
   * Manual refresh of KYC verification status from MongoDB Atlas
   */
  const handleRefreshStatus = async () => {
    setIsRefreshingStatus(true);
    await loadProfile(true);
  };

  /**
   * Launch Shift Dashboard with synchronized live partner verification state
   */
  const handleLaunchDashboard = () => {
    if (profileData && updateUser) {
      updateUser({
        ...profileData,
        verificationStatus: profileData.verificationStatus || 'approved',
        isVerified: true,
      });
    }
    navigate('/mechanic/dashboard');
  };

  /**
   * Field Change Handler
   */
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  /**
   * Strict 12-Digit Aadhaar Formatter (UIDAI Format: XXXX XXXX XXXX)
   */
  const handleAadhaarChange = (e) => {
    // Strictly strip non-numeric keystrokes and cap at exactly 12 digits
    const rawDigits = e.target.value.replace(/\D/g, '').slice(0, 12);
    // Format into standard 4-digit spaced groups
    const formatted = rawDigits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setFormData((prev) => ({ ...prev, aadharNumber: formatted }));

    if (validationErrors.aadharNumber) {
      if (rawDigits.length === 12 || rawDigits.length === 0) {
        setValidationErrors((prev) => {
          const copy = { ...prev };
          delete copy.aadharNumber;
          return copy;
        });
      }
    }
  };

  /**
   * Interactive Error Quick Action: Jump to Step & Focus Invalid Field
   */
  const jumpToStepAndFocus = (step, fieldId) => {
    setCurrentStep(step);
    setTimeout(() => {
      const el = document.getElementById(fieldId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
        el.classList.add('field-highlight-pulse');
        setTimeout(() => el.classList.remove('field-highlight-pulse'), 2500);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 120);
  };

  /**
   * Multi-Select Vehicle Types Toggle
   */
  const toggleVehicleType = (typeId) => {
    setFormData((prev) => {
      const exists = prev.ownVehicleTypes.includes(typeId);
      let updatedVehicles;
      if (exists) {
        // Retain at least one selected vehicle
        if (prev.ownVehicleTypes.length === 1) return prev;
        updatedVehicles = prev.ownVehicleTypes.filter((t) => t !== typeId);
      } else {
        updatedVehicles = [...prev.ownVehicleTypes, typeId];
      }

      // Compute allowed skills matching the new vehicle fleet
      const allowedSkillIds = SKILL_OPTIONS
        .filter((s) => s.requiredVehicles.some((v) => updatedVehicles.includes(v)))
        .map((s) => s.id);

      // Prune out any skills no longer supported by their fleet
      const prunedSkills = prev.skills.filter((sk) => allowedSkillIds.includes(sk));
      const finalSkills = prunedSkills.length > 0 ? prunedSkills : [allowedSkillIds[0] || 'puncture_repair'];

      return {
        ...prev,
        ownVehicleTypes: updatedVehicles,
        skills: finalSkills,
      };
    });
    if (validationErrors.ownVehicleTypes) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy.ownVehicleTypes;
        return copy;
      });
    }
  };

  /**
   * Skill Checkbox Toggle
   */
  const toggleSkill = (skillId) => {
    setFormData((prev) => {
      const exists = prev.skills.includes(skillId);
      const updated = exists ? prev.skills.filter((s) => s !== skillId) : [...prev.skills, skillId];
      return { ...prev, skills: updated };
    });
    if (validationErrors.skills) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy.skills;
        return copy;
      });
    }
  };

  /**
   * File Selection Handler
   */
  const handleFileChange = (field, event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setValidationErrors((prev) => ({
        ...prev,
        [field]: 'File exceeds maximum limit of 10MB.',
      }));
      showAlert({
        title: 'File Too Large',
        message: 'The selected file exceeds 10MB. Please choose a smaller photo or PDF document.',
        fieldId: `kyc-doc-${field}`,
        step: 3,
        type: 'warning',
      });
      return;
    }

    setFiles((prev) => ({ ...prev, [field]: file }));
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFilePreviews((prev) => ({ ...prev, [field]: e.target.result }));
      };
      reader.readAsDataURL(file);
    } else {
      setFilePreviews((prev) => ({ ...prev, [field]: null }));
    }
  };

  const removeFile = (field) => {
    setFiles((prev) => ({ ...prev, [field]: null }));
    setFilePreviews((prev) => {
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  };

  /**
   * Step-by-Step Validation with Instant Warning Popup Alerts
   */
  const validateStep = (step) => {
    const errors = {};

    if (step === 1) {
      if (!formData.name.trim()) {
        errors.name = 'Full legal name is required.';
        setValidationErrors(errors);
        showAlert({
          title: 'Full Name Required',
          message: 'Please enter your full legal name as per government records.',
          fieldId: 'kyc-name',
          step: 1,
          type: 'warning',
        });
        return false;
      }
      if (!formData.shopName.trim()) {
        errors.shopName = 'Workshop or garage name is required.';
        setValidationErrors(errors);
        showAlert({
          title: 'Workshop Name Required',
          message: 'Please enter your workshop, garage, or emergency service trade name.',
          fieldId: 'kyc-shopName',
          step: 1,
          type: 'warning',
        });
        return false;
      }
      if (!formData.shopAddress.trim()) {
        errors.shopAddress = 'Physical workshop street address is required.';
        setValidationErrors(errors);
        showAlert({
          title: 'Workshop Address Required',
          message: 'Please enter your physical workshop street address for customer navigation.',
          fieldId: 'kyc-shopAddress',
          step: 1,
          type: 'warning',
        });
        return false;
      }

      const cleanAadhaar = (formData.aadharNumber || '').replace(/\D/g, '');
      if (cleanAadhaar.length > 0 && cleanAadhaar.length !== 12) {
        errors.aadharNumber = `Aadhaar must be 12 digits (${cleanAadhaar.length}/12 entered).`;
        setValidationErrors(errors);
        showAlert({
          title: 'Aadhaar Card Incomplete',
          message: `Aadhaar number must be exactly 12 digits (currently ${cleanAadhaar.length} digits entered). Please enter all 12 digits.`,
          fieldId: 'kyc-aadharNumber',
          step: 1,
          type: 'warning',
        });
        return false;
      }

      if (formData.experienceYears !== undefined && formData.experienceYears !== '') {
        const exp = Number(formData.experienceYears);
        if (isNaN(exp) || exp < 0 || exp > 75) {
          errors.experienceYears = 'Experience must be an integer between 0 and 75 years.';
          setValidationErrors(errors);
          showAlert({
            title: 'Experience Check',
            message: 'Please enter valid mechanical experience between 0 and 75 years.',
            fieldId: 'kyc-experienceYears',
            step: 1,
            type: 'warning',
          });
          return false;
        }
      }
    }

    if (step === 2) {
      if (!formData.ownVehicleTypes || formData.ownVehicleTypes.length === 0) {
        errors.ownVehicleTypes = 'Select at least one emergency recovery vehicle.';
        setValidationErrors(errors);
        showAlert({
          title: 'Vehicle Selection Required',
          message: 'Please select at least one vehicle type you use for emergency recovery.',
          fieldId: 'kyc-vehicleGrid',
          step: 2,
          type: 'warning',
        });
        return false;
      }
      if (!formData.ownVehicleNumber.trim()) {
        errors.ownVehicleNumber = 'Vehicle registration number (HSRP) is required.';
        setValidationErrors(errors);
        showAlert({
          title: 'Vehicle Number Required',
          message: 'Please enter your primary vehicle registration plate number (e.g. KA 01 AB 1234).',
          fieldId: 'kyc-vehicleNumber',
          step: 2,
          type: 'warning',
        });
        return false;
      }
      if (!formData.ownVehicleModel.trim()) {
        errors.ownVehicleModel = 'Vehicle make and model is required.';
        setValidationErrors(errors);
        showAlert({
          title: 'Vehicle Model Required',
          message: 'Please enter your vehicle make and model (e.g. Hero Splendor, Tata Ace).',
          fieldId: 'kyc-vehicleModel',
          step: 2,
          type: 'warning',
        });
        return false;
      }
      if (!formData.skills || formData.skills.length === 0) {
        errors.skills = 'Select at least one emergency repair skill.';
        setValidationErrors(errors);
        showAlert({
          title: 'Skills Required',
          message: 'Please select at least one repair service you are equipped to perform.',
          fieldId: 'kyc-skills',
          step: 2,
          type: 'warning',
        });
        return false;
      }
    }

    if (step === 3) {
      const existingTypes = (profileData?.documents || []).map((d) => d.type);
      const hasAadhaar = files.aadhaar || existingTypes.includes('aadhar');
      const hasDL = files.drivingLicence || existingTypes.includes('driving_licence');
      const hasWorkshop = files.workshopPhoto || existingTypes.includes('workshop_photo');
      const hasToolkit = files.toolkitPhoto || existingTypes.includes('toolkit_photo');

      if (!hasAadhaar) {
        errors.aadhaar = 'Aadhaar card upload is mandatory.';
        setValidationErrors(errors);
        showAlert({
          title: 'Aadhaar Photo Required',
          message: 'Please upload a photo of your Aadhaar card for identity verification.',
          fieldId: 'kyc-doc-aadhaar',
          step: 3,
          type: 'warning',
        });
        return false;
      }
      if (!hasDL) {
        errors.drivingLicence = 'Commercial driving licence upload is required.';
        setValidationErrors(errors);
        showAlert({
          title: 'Driving Licence Required',
          message: 'Please upload a photo of your commercial driving licence.',
          fieldId: 'kyc-doc-drivingLicence',
          step: 3,
          type: 'warning',
        });
        return false;
      }
      if (!hasWorkshop) {
        errors.workshopPhoto = 'Workshop or vehicle photo is required.';
        setValidationErrors(errors);
        showAlert({
          title: 'Workshop Photo Required',
          message: 'Please upload a photo of your workshop exterior or recovery vehicle.',
          fieldId: 'kyc-doc-workshopPhoto',
          step: 3,
          type: 'warning',
        });
        return false;
      }
      if (!hasToolkit) {
        errors.toolkitPhoto = 'Mobile emergency toolkit photo is required.';
        setValidationErrors(errors);
        showAlert({
          title: 'Toolkit Photo Required',
          message: 'Please upload a photo of your repair tools and equipment.',
          fieldId: 'kyc-doc-toolkitPhoto',
          step: 3,
          type: 'warning',
        });
        return false;
      }
    }

    setValidationErrors({});
    return true;
  };

  /**
   * Complete Cross-Step Validation (Used prior to final submission)
   */
  const validateAllSteps = () => {
    // Step 1 Validation
    if (!formData.name.trim()) {
      setValidationErrors({ name: 'Full legal name is required.' });
      showAlert({
        title: 'Full Name Required',
        message: 'Please enter your full legal name as per government records.',
        fieldId: 'kyc-name',
        step: 1,
        type: 'warning',
      });
      return false;
    }
    if (!formData.shopName.trim()) {
      setValidationErrors({ shopName: 'Workshop name is required.' });
      showAlert({
        title: 'Workshop Name Required',
        message: 'Please enter your workshop or garage name.',
        fieldId: 'kyc-shopName',
        step: 1,
        type: 'warning',
      });
      return false;
    }
    if (!formData.shopAddress.trim()) {
      setValidationErrors({ shopAddress: 'Workshop address is required.' });
      showAlert({
        title: 'Workshop Address Required',
        message: 'Please enter your physical workshop street address for customer navigation.',
        fieldId: 'kyc-shopAddress',
        step: 1,
        type: 'warning',
      });
      return false;
    }
    const cleanAadhaar = (formData.aadharNumber || '').replace(/\D/g, '');
    if (cleanAadhaar.length > 0 && cleanAadhaar.length !== 12) {
      setValidationErrors({ aadharNumber: `Aadhaar must be 12 digits.` });
      showAlert({
        title: 'Aadhaar Card Incomplete',
        message: `Aadhaar number must be exactly 12 digits (currently ${cleanAadhaar.length} digits entered). Please enter all 12 digits.`,
        fieldId: 'kyc-aadharNumber',
        step: 1,
        type: 'warning',
      });
      return false;
    }
    if (formData.experienceYears !== undefined && formData.experienceYears !== '') {
      const exp = Number(formData.experienceYears);
      if (isNaN(exp) || exp < 0 || exp > 75) {
        setValidationErrors({ experienceYears: 'Experience must be between 0 and 75 years.' });
        showAlert({
          title: 'Experience Check',
          message: 'Please enter valid mechanical experience between 0 and 75 years.',
          fieldId: 'kyc-experienceYears',
          step: 1,
          type: 'warning',
        });
        return false;
      }
    }

    // Step 2 Validation
    if (!formData.ownVehicleTypes || formData.ownVehicleTypes.length === 0) {
      setValidationErrors({ ownVehicleTypes: 'Select at least one vehicle.' });
      showAlert({
        title: 'Vehicle Selection Required',
        message: 'Please select at least one vehicle type you use for emergency recovery.',
        fieldId: 'kyc-vehicleGrid',
        step: 2,
        type: 'warning',
      });
      return false;
    }
    if (!formData.ownVehicleNumber.trim()) {
      setValidationErrors({ ownVehicleNumber: 'Vehicle registration plate is required.' });
      showAlert({
        title: 'Vehicle Number Required',
        message: 'Please enter your primary vehicle registration plate number.',
        fieldId: 'kyc-vehicleNumber',
        step: 2,
        type: 'warning',
      });
      return false;
    }
    if (!formData.ownVehicleModel.trim()) {
      setValidationErrors({ ownVehicleModel: 'Vehicle make and model is required.' });
      showAlert({
        title: 'Vehicle Model Required',
        message: 'Please enter your vehicle make and model.',
        fieldId: 'kyc-vehicleModel',
        step: 2,
        type: 'warning',
      });
      return false;
    }
    if (!formData.skills || formData.skills.length === 0) {
      setValidationErrors({ skills: 'Select at least one repair skill.' });
      showAlert({
        title: 'Skills Required',
        message: 'Please select at least one repair service you are equipped to perform.',
        fieldId: 'kyc-skills',
        step: 2,
        type: 'warning',
      });
      return false;
    }

    // Step 3 Validation
    const existingTypes = (profileData?.documents || []).map((d) => d.type);
    const hasAadhaar = files.aadhaar || existingTypes.includes('aadhar');
    const hasDL = files.drivingLicence || existingTypes.includes('driving_licence');
    const hasWorkshop = files.workshopPhoto || existingTypes.includes('workshop_photo');
    const hasToolkit = files.toolkitPhoto || existingTypes.includes('toolkit_photo');

    if (!hasAadhaar) {
      setValidationErrors({ aadhaar: 'Aadhaar card upload is mandatory.' });
      showAlert({
        title: 'Aadhaar Photo Required',
        message: 'Please upload a photo of your Aadhaar card for identity verification.',
        fieldId: 'kyc-doc-aadhaar',
        step: 3,
        type: 'warning',
      });
      return false;
    }
    if (!hasDL) {
      setValidationErrors({ drivingLicence: 'Driving licence upload is required.' });
      showAlert({
        title: 'Driving Licence Required',
        message: 'Please upload a photo of your commercial driving licence.',
        fieldId: 'kyc-doc-drivingLicence',
        step: 3,
        type: 'warning',
      });
      return false;
    }
    if (!hasWorkshop) {
      setValidationErrors({ workshopPhoto: 'Workshop photo is required.' });
      showAlert({
        title: 'Workshop Photo Required',
        message: 'Please upload a photo of your workshop exterior or recovery vehicle.',
        fieldId: 'kyc-doc-workshopPhoto',
        step: 3,
        type: 'warning',
      });
      return false;
    }
    if (!hasToolkit) {
      setValidationErrors({ toolkitPhoto: 'Toolkit photo is required.' });
      showAlert({
        title: 'Toolkit Photo Required',
        message: 'Please upload a photo of your repair tools and equipment.',
        fieldId: 'kyc-doc-toolkitPhoto',
        step: 3,
        type: 'warning',
      });
      return false;
    }

    // Step 4 Validation
    if (!declarationAgreed) {
      setValidationErrors({ declaration: 'Declaration agreement is required.' });
      showAlert({
        title: 'Agreement Required',
        message: 'Please check the box to agree to the Partner Code of Conduct before submitting.',
        fieldId: 'kyc-declaration',
        step: 4,
        type: 'warning',
      });
      return false;
    }

    setValidationErrors({});
    return true;
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 4));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /**
   * Final Form Submission (Multipart FormData to POST /api/mechanics/register)
   */
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    // Verify all steps with friendly alerts
    if (!validateAllSteps()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const data = new FormData();

      data.append('name', formData.name.trim());
      data.append('shopName', formData.shopName.trim());
      data.append('shopAddress', formData.shopAddress.trim());
      data.append('experienceYears', formData.experienceYears !== undefined && formData.experienceYears !== '' ? Number(formData.experienceYears) : 0);
      
      const cleanAadhar = (formData.aadharNumber || '').replace(/\D/g, '').trim();
      if (cleanAadhar) {
        data.append('aadharNumber', cleanAadhar);
      }

      const cleanDL = (formData.drivingLicenceNo || '').trim();
      if (cleanDL) {
        data.append('drivingLicenceNo', cleanDL);
      }

      const cleanPAN = (formData.panNumber || '').replace(/[\s-]/g, '').trim().toUpperCase();
      if (cleanPAN) {
        data.append('panNumber', cleanPAN);
      }

      data.append('ownVehicleTypes', formData.ownVehicleTypes.join(','));
      data.append('ownVehicleType', formData.ownVehicleTypes[0]);
      data.append('ownVehicleNumber', formData.ownVehicleNumber.trim().toUpperCase());
      data.append('ownVehicleModel', formData.ownVehicleModel.trim());
      data.append('skills', formData.skills.join(','));

      if (files.workshopPhoto) data.append('workshopPhoto', files.workshopPhoto);
      if (files.toolkitPhoto) data.append('toolkitPhoto', files.toolkitPhoto);
      if (files.aadhaar) data.append('aadhaar', files.aadhaar);
      if (files.drivingLicence) data.append('drivingLicence', files.drivingLicence);
      if (files.policeCertificate) data.append('policeCertificate', files.policeCertificate);
      if (files.vehicleRC) data.append('vehicleRC', files.vehicleRC);

      const res = await mechanicAPI.register(data);

      if (res && res.success) {
        if (updateUser) {
          updateUser({
            name: formData.name.trim(),
            shopName: formData.shopName.trim(),
            workshopName: formData.shopName.trim(),
            ownVehicleTypes: formData.ownVehicleTypes,
            ownVehicleType: formData.ownVehicleTypes[0],
            verificationStatus: 'pending',
            isVerified: false,
          });
        }
        await loadProfile(true);
        setViewMode('status');
      } else {
        throw new Error(res?.message || 'Failed to submit registration documents.');
      }
    } catch (err) {
      console.error('Registration submission error:', err);
      const serverErrors = err.response?.data?.errors;
      if (Array.isArray(serverErrors) && serverErrors.length > 0) {
        const firstErr = serverErrors[0];
        const field = firstErr.field || firstErr.path || '';
        let title = 'Check Details';
        let fieldId = `kyc-${field}`;
        let step = 1;

        if (field === 'aadharNumber') {
          title = 'Aadhaar Number Check';
          fieldId = 'kyc-aadharNumber';
          step = 1;
        } else if (field === 'experienceYears') {
          title = 'Experience Check';
          fieldId = 'kyc-experienceYears';
          step = 1;
        } else if (['name', 'shopName', 'shopAddress', 'drivingLicenceNo', 'panNumber'].includes(field)) {
          title = 'Profile Details';
          fieldId = `kyc-${field}`;
          step = 1;
        } else if (['ownVehicleTypes', 'ownVehicleType', 'ownVehicleNumber', 'ownVehicleModel', 'skills'].includes(field)) {
          title = 'Vehicle & Skills';
          fieldId = `kyc-${field === 'ownVehicleNumber' ? 'vehicleNumber' : field === 'ownVehicleModel' ? 'vehicleModel' : field === 'ownVehicleTypes' ? 'vehicleGrid' : field}`;
          step = 2;
        } else if (['aadhaar', 'drivingLicence', 'workshopPhoto', 'toolkitPhoto'].includes(field)) {
          title = 'Document Photo Check';
          fieldId = `kyc-doc-${field}`;
          step = 3;
        }

        setValidationErrors({ [field]: firstErr.message || firstErr.msg });
        showAlert({
          title,
          message: firstErr.message || firstErr.msg || 'Please check and correct the highlighted field.',
          fieldId,
          step,
          type: 'warning',
        });
      } else {
        showAlert({
          title: 'Submission Notice',
          message: err.response?.data?.message || err.message || 'Could not submit your application. Please check your network and try again.',
          type: 'error',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // 1. LOADING VIEW
  // ───────────────────────────────────────────────────────────────────────────
  if (viewMode === 'loading') {
    return (
      <div style={styles.appContainer}>
        <div style={styles.screenWrapper}>
          <div style={styles.loadingBody}>
            <Loader2 size={36} color="var(--primary)" style={{ animation: 'rfSpin 1s linear infinite' }} />
            <p style={styles.loadingTitle}>Connecting to Verification Desk...</p>
            <span style={styles.loadingSub}>Verifying RapidFix partner compliance records</span>
          </div>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 2. AUTHORITATIVE STATUS VIEW (NO REDUNDANT LOGOUT BUTTON, CLEAN SYMMETRY)
  // ───────────────────────────────────────────────────────────────────────────
  if (viewMode === 'status') {
    const status = profileData?.verificationStatus || (user?.verificationStatus) || 'pending';
    const isApproved = status === 'approved' || profileData?.isVerified === true || user?.isVerified === true;
    const isRejected = status === 'rejected';
    const isPending = !isApproved && !isRejected;

    // Format selected vehicles display
    const selectedVehiclesDisplay = Array.isArray(profileData?.ownVehicleTypes) && profileData.ownVehicleTypes.length > 0
      ? profileData.ownVehicleTypes.map((id) => VEHICLE_TYPES.find((v) => v.id === id)?.label || id).join(', ')
      : profileData?.ownVehicleType
      ? VEHICLE_TYPES.find((v) => v.id === profileData.ownVehicleType)?.label || profileData.ownVehicleType
      : 'Motorcycle';

    return (
      <div style={styles.appContainer}>
        <div style={styles.screenWrapper}>
          
          {/* Top Sticky App Bar (Zero Redundant Logout) */}
          <div style={styles.topAppBar}>
            <div style={styles.topAppBrand}>
              <div style={styles.brandIconCircle}>
                <Wrench size={18} color="#0F172A" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={styles.topBrandTitle}>RapidFix Partner Console</span>
                <span style={styles.topBrandSub}>Compliance & Dispatch Access</span>
              </div>
            </div>
            {/* Right placeholder maintaining clean header structure */}
            <div style={{ width: '34px' }} />
          </div>

          {/* Scrollable Status Body */}
          <div style={styles.scrollBody}>

            {/* ── A. APPROVED STATE ────────────────────────────────────────── */}
            {isApproved && (
              <div style={styles.statusHeroApproved}>
                <div style={styles.approvedIconCircle}>
                  <ShieldCheck size={36} color="#16A34A" />
                </div>
                <div style={styles.approvedPill}>
                  <Check size={12} strokeWidth={3} />
                  <span>VERIFIED SERVICE PARTNER</span>
                </div>
                <h1 style={styles.statusHeroTitle}>Cleared for Live Dispatches!</h1>
                <p style={styles.statusHeroDesc}>
                  Your trade credentials, government identity, and workshop inspection have been officially approved. Your GPS radar is ready to receive emergency breakdown calls.
                </p>

                <button
                  id="launch-shift-dashboard-btn"
                  onClick={handleLaunchDashboard}
                  style={styles.launchDashboardBtn}
                >
                  <span>Launch Shift Dashboard</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            )}

            {/* ── B. PENDING UNDER-REVIEW STATE (EXECUTIVE BADGES & CARDS) ──── */}
            {isPending && (
              <div>
                {/* Hero Verification Card */}
                <div style={styles.statusHeroPending}>
                  {/* Concentric Animated Radar Ring */}
                  <div style={styles.pendingRadarWrapper}>
                    <div style={styles.pendingRadarPulse} />
                    <div style={styles.pendingIconCircle}>
                      <Clock size={32} color="#D97706" />
                    </div>
                  </div>

                  <div style={styles.pendingPill}>
                    <span style={styles.pendingPillDot} />
                    <span>MODERATION QUEUE ACTIVE</span>
                  </div>

                  <h1 style={styles.statusHeroTitle}>KYC Verification In Progress</h1>
                  <p style={styles.statusHeroDesc}>
                    Your mechanic profile and service credentials are being actively reviewed by the RapidFix Operations Desk.
                  </p>

                  <div style={styles.slaBadgeBox}>
                    <Sparkles size={14} color="#D97706" />
                    <span>Estimated Decision: Within 2 to 4 Business Hours</span>
                  </div>
                </div>

                {/* 3-Step Verification Pipeline Card */}
                <div style={styles.cardSection}>
                  <h3 style={styles.cardSectionTitle}>Verification Pipeline</h3>

                  <div style={styles.pipelineList}>
                    {/* Step 1 */}
                    <div style={styles.pipelineItem}>
                      <div style={styles.pipelineCheckDone}>
                        <Check size={14} color="#FFFFFF" strokeWidth={3} />
                      </div>
                      <div style={styles.pipelineContent}>
                        <p style={styles.pipelineStepTitle}>Profile & Credentials Submitted</p>
                        <span style={styles.pipelineStepSub}>Workshop details & identity registered in database</span>
                      </div>
                      <span style={styles.pipelineDoneBadge}>Done</span>
                    </div>

                    <div style={styles.pipelineConnector} />

                    {/* Step 2 */}
                    <div style={styles.pipelineItem}>
                      <div style={styles.pipelineCheckActive}>
                        <Loader2 size={14} color="#D97706" style={{ animation: 'rfSpin 1.2s linear infinite' }} />
                      </div>
                      <div style={styles.pipelineContent}>
                        <p style={styles.pipelineStepTitle}>Forensic Document Moderation</p>
                        <span style={styles.pipelineStepSub}>Inspector verifying Aadhaar, DL & emergency toolkit</span>
                      </div>
                      <span style={styles.pipelineActiveBadge}>In Review</span>
                    </div>

                    <div style={styles.pipelineConnector} />

                    {/* Step 3 */}
                    <div style={styles.pipelineItem}>
                      <div style={styles.pipelineCheckLocked}>
                        <ShieldAlert size={14} color="#94A3B8" />
                      </div>
                      <div style={styles.pipelineContent}>
                        <p style={{ ...styles.pipelineStepTitle, color: '#94A3B8' }}>Radar Dispatch Activation</p>
                        <span style={styles.pipelineStepSub}>Automatic duty shift unlock upon supervisor clearance</span>
                      </div>
                      <span style={styles.pipelineLockedBadge}>Locked</span>
                    </div>
                  </div>
                </div>

                {/* Registered Dossier Summary Card (Zero Operating City) */}
                <div style={styles.cardSection}>
                  <h3 style={styles.cardSectionTitle}>Applicant Dossier Snapshot</h3>
                  <div style={styles.dossierGrid}>
                    <div style={styles.dossierRow}>
                      <span style={styles.dossierLabel}>Partner Name</span>
                      <strong style={styles.dossierValue}>{profileData?.name || 'Registered Mechanic'}</strong>
                    </div>
                    <div style={styles.dossierRow}>
                      <span style={styles.dossierLabel}>Primary Workshop</span>
                      <strong style={styles.dossierValue}>{profileData?.shopName || profileData?.workshopName || 'RapidFix Field Partner'}</strong>
                    </div>
                    <div style={styles.dossierRow}>
                      <span style={styles.dossierLabel}>Service Fleet</span>
                      <strong style={styles.dossierValue}>{selectedVehiclesDisplay}</strong>
                    </div>
                    <div style={styles.dossierRow}>
                      <span style={styles.dossierLabel}>Service Plate</span>
                      <strong style={styles.dossierValue}>{profileData?.ownVehicleNumber || 'Pending Plate'}</strong>
                    </div>
                  </div>
                </div>

                {/* Submitted Documents Inspection Checklist */}
                <div style={styles.cardSection}>
                  <h3 style={styles.cardSectionTitle}>Uploaded Compliance Files</h3>
                  <div style={styles.docsCheckGrid}>
                    {(profileData?.documents && profileData.documents.length > 0) ? (
                      profileData.documents.map((doc, idx) => (
                        <div key={idx} style={styles.docItemRow}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={styles.docFileIconWrap}>
                              <FileText size={16} color="var(--primary)" />
                            </div>
                            <div>
                              <p style={styles.docItemName}>
                                {doc.type === 'aadhar'
                                  ? 'Aadhaar Identity Record'
                                  : doc.type === 'driving_licence'
                                  ? 'Commercial Driving Licence'
                                  : doc.type === 'workshop_photo'
                                  ? 'Workshop Exterior Proof'
                                  : doc.type === 'toolkit_photo'
                                  ? 'Emergency Toolkit Inspection'
                                  : doc.type === 'police_clearance'
                                  ? 'Police Clearance Certificate'
                                  : 'Supporting Document'}
                              </p>
                              <span style={styles.docItemSub}>
                                Uploaded {new Date(doc.uploadedAt || Date.now()).toLocaleDateString('en-IN')}
                              </span>
                            </div>
                          </div>
                          <span style={styles.docStatusPendingPill}>Under Review ⏳</span>
                        </div>
                      ))
                    ) : (
                      <p style={{ fontSize: '12px', color: '#64748B', margin: 0 }}>
                        Documents submitted and registered for supervisory review.
                      </p>
                    )}
                  </div>
                </div>

                {/* IRDAI Notice Banner */}
                <div style={styles.complianceNoticeBox}>
                  <Info size={16} color="#1D4ED8" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={styles.complianceNoticeText}>
                    RapidFix complies with IRDAI roadside emergency protocols & Central Motor Vehicles Rules. Shift radar access remains locked until mandatory identity and insurance clearance.
                  </p>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
                  <button
                    onClick={handleRefreshStatus}
                    disabled={isRefreshingStatus}
                    style={styles.refreshStatusBtn}
                  >
                    <RefreshCw
                      size={16}
                      style={{ animation: isRefreshingStatus ? 'rfSpin 1s linear infinite' : 'none' }}
                    />
                    <span>{isRefreshingStatus ? 'Checking Decision Status...' : 'Check Approval Status'}</span>
                  </button>

                  <button
                    onClick={() => setViewMode('form')}
                    style={styles.editApplicationBtn}
                  >
                    <span>Edit / Update Application Dossier</span>
                  </button>

                  <button
                    onClick={() => logout()}
                    style={styles.subtleLogoutLink}
                  >
                    Sign Out of Partner Account
                  </button>
                </div>
              </div>
            )}

            {/* ── C. REJECTED / SUSPENDED STATE ────────────────────────────── */}
            {isRejected && (
              <div>
                {/* Executive Rejection Dossier Card */}
                <div style={styles.statusHeroRejected}>
                  <div style={styles.rejectedIconCircle}>
                    <AlertOctagon size={36} color="#DC2626" />
                  </div>
                  <div style={styles.rejectedPill}>
                    <span style={styles.rejectedPillDot} />
                    <span>DEFECT RESOLUTION REQUIRED</span>
                  </div>
                  <h1 style={styles.statusHeroTitle}>Application Requires Revision</h1>
                  <p style={styles.statusHeroDesc}>
                    Your onboarding submission could not be approved due to discrepancies or illegible records flagged by compliance operations.
                  </p>
                </div>

                {/* Administrator Decision Callout */}
                <div style={styles.rejectionReasonBox}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <ShieldAlert size={16} color="#DC2626" />
                    <span style={styles.rejectionReasonTitle}>Official Decision Note:</span>
                  </div>
                  <p style={styles.rejectionReasonText}>
                    "{profileData?.rejectionReason || 'Uploaded documents were blurry, mismatched, or expired.'}"
                  </p>
                </div>

                <div style={styles.cardSection}>
                  <h3 style={styles.cardSectionTitle}>How to resolve:</h3>
                  <ul style={styles.resolutionList}>
                    <li>Ensure Aadhaar and Driving Licence photos are crisp and fully legible.</li>
                    <li>Verify that the commercial driving licence has not expired.</li>
                    <li>Ensure your workshop exterior photo clearly shows your signage and tools.</li>
                  </ul>

                  <button
                    onClick={() => {
                      setCurrentStep(3); // Jump directly to document upload step
                      setViewMode('form');
                    }}
                    style={styles.updateDocsBtn}
                  >
                    <span>Update Defective Documents</span>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    onClick={() => logout()}
                    style={styles.subtleLogoutLink}
                  >
                    Sign Out of Partner Account
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 3. MULTI-STEP ONBOARDING FORM (PWA MOBILE-FIRST ARCHITECTURE)
  // ───────────────────────────────────────────────────────────────────────────
  return (
    <div style={styles.appContainer}>
      <div style={styles.screenWrapper}>

        {/* ─── 1. TOP APP BAR (NO REDUNDANT LOGOUT BUTTON, CLEAN SYMMETRY) ──── */}
        <div style={styles.topAppBar}>
          {currentStep > 1 ? (
            <button onClick={handlePrevStep} style={styles.backBtn} title="Back">
              <ArrowLeft size={18} color="#0F172A" />
            </button>
          ) : (
            <div style={styles.backBtnPlaceholder} />
          )}

          <div style={styles.stepTitleCol}>
            <span style={styles.stepBadge}>
              Step {currentStep} of 4 • {currentStep === 1 ? 'Profile' : currentStep === 2 ? 'Skills' : currentStep === 3 ? 'Docs' : 'Review'}
            </span>
            <h2 style={styles.topStepTitle}>
              {currentStep === 1
                ? 'Workshop & Profile'
                : currentStep === 2
                ? 'Vehicle & Trade Skills'
                : currentStep === 3
                ? 'Verification Documents'
                : 'Declaration & Review'}
            </h2>
          </div>

          {/* Symmetrical placeholder giving step title 100% center balance */}
          <div style={styles.backBtnPlaceholder} />
        </div>

        {/* ─── 2. SEGMENTED PROGRESS TRACK ─────────────────────────────────── */}
        <div style={styles.progressContainer}>
          <div style={styles.progressTrack}>
            <div
              style={{
                ...styles.progressBarFill,
                width: `${(currentStep / 4) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* ─── 3. SCROLLABLE SCREEN BODY ──────────────────────────────────── */}
        <div style={styles.scrollBody}>

          {/* ═════════════════════════════════════════════════════════════════ */}
          {/* STEP 1: PERSONAL & WORKSHOP PROFILE (NO OPERATING CITY)           */}
          {/* ═════════════════════════════════════════════════════════════════ */}
          {currentStep === 1 && (
            <div style={styles.stepContent}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionHeading}>Workshop & Personal Identity</h3>
                <p style={styles.sectionSub}>Required under IRDAI commercial breakdown compliance</p>
              </div>

              {/* Full Name */}
              <div style={styles.formGroup}>
                <label htmlFor="kyc-name" style={styles.fieldLabel}>
                  Full Legal Name <span style={styles.reqAsterisk}>*</span>
                </label>
                <input
                  id="kyc-name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="e.g. Ramesh Kumar Raju"
                  style={{
                    ...styles.textInput,
                    borderColor: validationErrors.name ? '#DC2626' : '#E2E8F0',
                  }}
                />
                {validationErrors.name && (
                  <div style={styles.fieldErrorBadge}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.name}</span>
                  </div>
                )}
              </div>

              {/* Registered Phone (Read-Only Verified) */}
              <div style={styles.formGroup}>
                <label style={styles.fieldLabel}>Registered Mobile Number</label>
                <div style={styles.readOnlyInputWrap}>
                  <Phone size={16} color="#64748B" />
                  <input
                    id="kyc-phone"
                    type="text"
                    value={profileData?.phone || user?.phone || '+91 98765 43210'}
                    readOnly
                    disabled
                    style={styles.readOnlyInput}
                  />
                  <span style={styles.verifiedTag}>Verified OTP</span>
                </div>
              </div>

              {/* Workshop Name */}
              <div style={styles.formGroup}>
                <label htmlFor="kyc-shopName" style={styles.fieldLabel}>
                  Workshop / Trade Service Name <span style={styles.reqAsterisk}>*</span>
                </label>
                <input
                  id="kyc-shopName"
                  type="text"
                  value={formData.shopName}
                  onChange={(e) => handleInputChange('shopName', e.target.value)}
                  placeholder="e.g. Shri Balaji Auto Works"
                  style={{
                    ...styles.textInput,
                    borderColor: validationErrors.shopName ? '#DC2626' : '#E2E8F0',
                  }}
                />
                {validationErrors.shopName && (
                  <div style={styles.fieldErrorBadge}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.shopName}</span>
                  </div>
                )}
              </div>

              {/* Workshop Address */}
              <div style={styles.formGroup}>
                <label htmlFor="kyc-shopAddress" style={styles.fieldLabel}>
                  Workshop Physical Address <span style={styles.reqAsterisk}>*</span>
                </label>
                <textarea
                  id="kyc-shopAddress"
                  rows={2}
                  value={formData.shopAddress}
                  onChange={(e) => handleInputChange('shopAddress', e.target.value)}
                  placeholder="Street name, landmark, industrial estate, pincode"
                  style={{
                    ...styles.textareaInput,
                    borderColor: validationErrors.shopAddress ? '#DC2626' : '#E2E8F0',
                  }}
                />
                {validationErrors.shopAddress && (
                  <div style={styles.fieldErrorBadge}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.shopAddress}</span>
                  </div>
                )}
              </div>

              {/* Mechanical Experience (Clean Full-Width Input) */}
              <div style={styles.formGroup}>
                <label htmlFor="kyc-experienceYears" style={styles.fieldLabel}>
                  Years of Mechanical / Breakdown Experience
                </label>
                <input
                  id="kyc-experienceYears"
                  type="number"
                  min="0"
                  max="75"
                  value={formData.experienceYears}
                  onChange={(e) => handleInputChange('experienceYears', Math.min(75, Math.max(0, parseInt(e.target.value) || 0)))}
                  placeholder="e.g. 5"
                  style={{
                    ...styles.textInput,
                    borderColor: validationErrors.experienceYears ? '#DC2626' : '#E2E8F0',
                  }}
                />
                {validationErrors.experienceYears && (
                  <div style={styles.fieldErrorBadge}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.experienceYears}</span>
                  </div>
                )}
              </div>

              {/* Aadhaar (Strict 12-Digit Auto-Formatted with Live Counter) */}
              <div style={styles.formGroup}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="kyc-aadharNumber" style={styles.fieldLabel}>
                    Aadhaar Card Number (12 Digits)
                  </label>
                  {/* Real-time UIDAI digit counter badge */}
                  {formData.aadharNumber.replace(/\D/g, '').length > 0 && (
                    <span
                      style={{
                        ...styles.fieldStatusBadge,
                        backgroundColor:
                          formData.aadharNumber.replace(/\D/g, '').length === 12
                            ? '#DCFCE7'
                            : '#FEF3C7',
                        color:
                          formData.aadharNumber.replace(/\D/g, '').length === 12
                            ? '#166534'
                            : '#B45309',
                        borderColor:
                          formData.aadharNumber.replace(/\D/g, '').length === 12
                            ? '#BBF7D0'
                            : '#FDE68A',
                      }}
                    >
                      {formData.aadharNumber.replace(/\D/g, '').length === 12 ? (
                        <>
                          <Check size={11} strokeWidth={3} />
                          <span>12 / 12 Digits (Valid)</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle size={11} />
                          <span>{formData.aadharNumber.replace(/\D/g, '').length} / 12 Digits</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div style={{ position: 'relative' }}>
                  <input
                    id="kyc-aadharNumber"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={14}
                    value={formData.aadharNumber}
                    onChange={handleAadhaarChange}
                    placeholder="1234  5678  9012"
                    style={{
                      ...styles.textInput,
                      letterSpacing: '1px',
                      fontWeight: '600',
                      borderColor: validationErrors.aadharNumber ? '#DC2626' : '#E2E8F0',
                    }}
                  />
                </div>

                {validationErrors.aadharNumber ? (
                  <div style={styles.fieldErrorBadge}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.aadharNumber}</span>
                  </div>
                ) : (
                  <span style={styles.fieldHelperText}>
                    12-digit UIDAI number. Digits only, auto-spaced in groups of 4.
                  </span>
                )}
              </div>

              {/* Driving Licence Number */}
              <div style={styles.formGroup}>
                <label htmlFor="kyc-drivingLicenceNo" style={styles.fieldLabel}>
                  Commercial Driving Licence Number
                </label>
                <input
                  id="kyc-drivingLicenceNo"
                  type="text"
                  value={formData.drivingLicenceNo}
                  onChange={(e) => handleInputChange('drivingLicenceNo', e.target.value.toUpperCase())}
                  placeholder="KA01 20210001234"
                  style={{
                    ...styles.textInput,
                    borderColor: validationErrors.drivingLicenceNo ? '#DC2626' : '#E2E8F0',
                  }}
                />
                {validationErrors.drivingLicenceNo && (
                  <div style={styles.fieldErrorBadge}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.drivingLicenceNo}</span>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════ */}
          {/* STEP 2: VEHICLE & SKILLS SPECIALIZATION (MULTI-VEHICLE ENABLED)   */}
          {/* ═════════════════════════════════════════════════════════════════ */}
          {currentStep === 2 && (
            <div style={styles.stepContent}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionHeading}>Emergency Service Vehicle(s)</h3>
                <p style={styles.sectionSub}>Select all vehicle types in your recovery fleet (Multi-select enabled)</p>
              </div>

              {validationErrors.ownVehicleTypes && (
                <div style={{ ...styles.fieldErrorBadge, marginBottom: '8px' }}>
                  <AlertCircle size={12} color="#DC2626" />
                  <span>{validationErrors.ownVehicleTypes}</span>
                </div>
              )}

              {/* 2x2 Multi-Select Vehicle Grid */}
              <div id="kyc-vehicleGrid" style={styles.vehiclesGrid}>
                {VEHICLE_TYPES.map((v) => {
                  const isSelected = formData.ownVehicleTypes.includes(v.id);
                  const Icon = v.icon;
                  return (
                    <div
                      key={v.id}
                      onClick={() => toggleVehicleType(v.id)}
                      style={{
                        ...styles.vehicleCard,
                        ...(isSelected ? styles.vehicleCardActive : {}),
                      }}
                    >
                      {/* Selection Check Circle */}
                      <div
                        style={{
                          ...styles.vehicleCardCheck,
                          backgroundColor: isSelected ? 'var(--primary)' : '#F8FAFC',
                          borderColor: isSelected ? 'var(--primary)' : '#CBD5E1',
                        }}
                      >
                        {isSelected && <Check size={11} color="#FFFFFF" strokeWidth={3} />}
                      </div>

                      <div
                        style={{
                          ...styles.vehicleIconWrapper,
                          backgroundColor: isSelected ? 'var(--primary-soft)' : '#F8FAFC',
                          borderColor: isSelected ? 'var(--primary)' : '#E2E8F0',
                        }}
                      >
                        <Icon size={24} color={isSelected ? 'var(--primary)' : '#475569'} />
                      </div>
                      <span style={styles.vehicleCardName}>{v.label}</span>
                      <span style={styles.vehicleCardSub}>{v.sub}</span>
                    </div>
                  );
                })}
              </div>

              {/* Authentic HSRP Number Plate Input */}
              <div style={styles.formGroup}>
                <label htmlFor="kyc-vehicleNumber" style={styles.fieldLabel}>
                  Primary Vehicle Registration Plate (HSRP) <span style={styles.reqAsterisk}>*</span>
                </label>
                <div style={styles.plateContainer}>
                  <div style={styles.plateIndStripe}>
                    <span style={styles.plateIndText}>IND</span>
                    <div style={styles.plateChakraDot} />
                  </div>
                  <input
                    id="kyc-vehicleNumber"
                    type="text"
                    value={formData.ownVehicleNumber}
                    onChange={(e) => handleInputChange('ownVehicleNumber', e.target.value.toUpperCase())}
                    placeholder="KA 01 AB 1234"
                    maxLength="13"
                    style={{
                      ...styles.plateInput,
                      borderColor: validationErrors.ownVehicleNumber ? '#DC2626' : '#0F172A',
                    }}
                  />
                </div>
                {validationErrors.ownVehicleNumber && (
                  <div style={styles.fieldErrorBadge}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.ownVehicleNumber}</span>
                  </div>
                )}
              </div>

              {/* Vehicle Model */}
              <div style={styles.formGroup}>
                <label htmlFor="kyc-vehicleModel" style={styles.fieldLabel}>
                  Primary Vehicle Make & Model <span style={styles.reqAsterisk}>*</span>
                </label>
                <input
                  id="kyc-vehicleModel"
                  type="text"
                  value={formData.ownVehicleModel}
                  onChange={(e) => handleInputChange('ownVehicleModel', e.target.value)}
                  placeholder="e.g. Hero Splendor Plus / Tata Ace"
                  style={{
                    ...styles.textInput,
                    borderColor: validationErrors.ownVehicleModel ? '#DC2626' : '#E2E8F0',
                  }}
                />
                {validationErrors.ownVehicleModel && (
                  <div style={styles.fieldErrorBadge}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.ownVehicleModel}</span>
                  </div>
                )}
              </div>

              {/* Skills Specialization Chips */}
              <div id="kyc-skills" style={{ marginTop: '8px' }}>
                <div style={styles.sectionHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
                    <h3 style={styles.sectionHeading}>Repair Specializations</h3>
                    <span style={styles.fleetCapabilityBadge}>
                      {availableSkills.length} of {SKILL_OPTIONS.length} Services Compatible
                    </span>
                  </div>
                  <p style={styles.sectionSub}>
                    Services matching your selected recovery vehicle fleet ({formData.ownVehicleTypes.map(t => VEHICLE_TYPES.find(v => v.id === t)?.label || t).join(', ')})
                  </p>
                </div>

                {validationErrors.skills && (
                  <div style={{ ...styles.fieldErrorBadge, marginBottom: '8px' }}>
                    <AlertCircle size={12} color="#DC2626" />
                    <span>{validationErrors.skills}</span>
                  </div>
                )}

                <div style={styles.skillsGrid}>
                  {availableSkills.map((s) => {
                    const isChecked = formData.skills.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleSkill(s.id)}
                        style={{
                          ...styles.skillChip,
                          ...(isChecked ? styles.skillChipActive : {}),
                        }}
                      >
                        <div style={styles.skillChipHeader}>
                          <div
                            style={{
                              ...styles.skillCheckDot,
                              backgroundColor: isChecked ? 'var(--primary)' : 'transparent',
                              borderColor: isChecked ? 'var(--primary)' : '#CBD5E1',
                            }}
                          >
                            {isChecked && <Check size={11} color="#FFFFFF" strokeWidth={3} />}
                          </div>
                          <span style={styles.skillChipText}>{s.label}</span>
                          <span style={styles.skillPriceTag}>{s.priceText}</span>
                        </div>
                        <p style={styles.skillChipDesc}>{s.desc}</p>
                        <span style={styles.skillCategoryPill}>{s.category}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Locked Fleet Notice (if mechanic has unselected Car or Truck) */}
                {lockedSkills.length > 0 && (
                  <div style={styles.fleetUnlockNotice}>
                    <Info size={16} color="#64748B" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div style={styles.fleetUnlockText}>
                      <strong style={{ color: '#0F172A' }}>{lockedSkills.length} Specialized Service{lockedSkills.length > 1 ? 's' : ''} Locked: </strong>
                      <span>
                        {lockedSkills.map(s => `${s.label} (${s.priceText})`).join(' • ')}.
                        Select <strong>Service Car / Van</strong> or <strong>Recovery Truck</strong> above to accept these higher-value roadside requests.
                      </span>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════ */}
          {/* STEP 3: REQUIRED DOCUMENTS (UPLOAD ZONE)                          */}
          {/* ═════════════════════════════════════════════════════════════════ */}
          {currentStep === 3 && (
            <div style={styles.stepContent}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionHeading}>Government & Workshop Proofs</h3>
                <p style={styles.sectionSub}>Clear photos or scanned PDFs (Max 10MB each)</p>
              </div>

              {/* Document 1: Aadhaar Card */}
              <DocumentUploadCard
                title="Aadhaar Card (Front & Back)"
                desc="Government of India biometric identity verification"
                fieldName="aadhaar"
                file={files.aadhaar}
                preview={filePreviews.aadhaar}
                error={validationErrors.aadhaar}
                onFileChange={handleFileChange}
                onRemove={removeFile}
                required
              />

              {/* Document 2: Driving Licence */}
              <DocumentUploadCard
                title="Commercial Driving Licence"
                desc="Valid state RTO motor driving licence"
                fieldName="drivingLicence"
                file={files.drivingLicence}
                preview={filePreviews.drivingLicence}
                error={validationErrors.drivingLicence}
                onFileChange={handleFileChange}
                onRemove={removeFile}
                required
              />

              {/* Document 3: Workshop Photo */}
              <DocumentUploadCard
                title="Workshop / Service Base Exterior"
                desc="Photo showing your shop board or service base"
                fieldName="workshopPhoto"
                file={files.workshopPhoto}
                preview={filePreviews.workshopPhoto}
                error={validationErrors.workshopPhoto}
                onFileChange={handleFileChange}
                onRemove={removeFile}
                required
              />

              {/* Document 4: Toolkit Inspection */}
              <DocumentUploadCard
                title="Emergency Mobile Toolkit"
                desc="Photo of your puncture kit, jumpstarter cables & tools"
                fieldName="toolkitPhoto"
                file={files.toolkitPhoto}
                preview={filePreviews.toolkitPhoto}
                error={validationErrors.toolkitPhoto}
                onFileChange={handleFileChange}
                onRemove={removeFile}
                required
              />

              {/* Document 5: Police Clearance (Optional) */}
              <DocumentUploadCard
                title="Police Clearance Certificate (Optional)"
                desc="Expedites verification clearance to 1 hour"
                fieldName="policeCertificate"
                file={files.policeCertificate}
                preview={filePreviews.policeCertificate}
                error={validationErrors.policeCertificate}
                onFileChange={handleFileChange}
                onRemove={removeFile}
                optional
              />
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════ */}
          {/* STEP 4: REVIEW & STATUTORY DECLARATION                            */}
          {/* ═════════════════════════════════════════════════════════════════ */}
          {currentStep === 4 && (
            <div style={styles.stepContent}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionHeading}>Review Dossier & Declaration</h3>
                <p style={styles.sectionSub}>Verify all submitted information before final submission</p>
              </div>

              {/* Review Snapshot Card (Zero Operating City) */}
              <div style={styles.cardSection}>
                <h4 style={styles.cardSectionTitle}>Application Summary</h4>
                <div style={styles.dossierGrid}>
                  <div style={styles.dossierRow}>
                    <span style={styles.dossierLabel}>Partner Name</span>
                    <strong style={styles.dossierValue}>{formData.name}</strong>
                  </div>
                  <div style={styles.dossierRow}>
                    <span style={styles.dossierLabel}>Workshop Name</span>
                    <strong style={styles.dossierValue}>{formData.shopName}</strong>
                  </div>
                  <div style={styles.dossierRow}>
                    <span style={styles.dossierLabel}>Trade Experience</span>
                    <strong style={styles.dossierValue}>{formData.experienceYears} Years</strong>
                  </div>
                  <div style={styles.dossierRow}>
                    <span style={styles.dossierLabel}>Service Fleet</span>
                    <strong style={styles.dossierValue}>
                      {formData.ownVehicleTypes.map((id) => VEHICLE_TYPES.find((v) => v.id === id)?.label || id).join(', ')}
                    </strong>
                  </div>
                  <div style={styles.dossierRow}>
                    <span style={styles.dossierLabel}>Primary Plate & Model</span>
                    <strong style={styles.dossierValue}>{formData.ownVehicleNumber} ({formData.ownVehicleModel})</strong>
                  </div>
                  <div style={styles.dossierRow}>
                    <span style={styles.dossierLabel}>Selected Skills</span>
                    <strong style={styles.dossierValue}>
                      {formData.skills.map(id => SKILL_OPTIONS.find(s => s.id === id)?.label || id).join(', ')} ({formData.skills.length})
                    </strong>
                  </div>
                </div>
              </div>

              {/* Document Count Checklist */}
              <div style={styles.cardSection}>
                <h4 style={styles.cardSectionTitle}>Uploaded Attachments</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <ReviewDocItem label="Aadhaar Card" attached={!!files.aadhaar} />
                  <ReviewDocItem label="Commercial Driving Licence" attached={!!files.drivingLicence} />
                  <ReviewDocItem label="Workshop Exterior Photo" attached={!!files.workshopPhoto} />
                  <ReviewDocItem label="Emergency Toolkit Photo" attached={!!files.toolkitPhoto} />
                  <ReviewDocItem label="Police Clearance (Optional)" attached={!!files.policeCertificate} />
                </div>
              </div>

              {/* Statutory Partner Code Declaration Checkbox */}
              <div
                id="kyc-declaration"
                onClick={() => setDeclarationAgreed(!declarationAgreed)}
                style={{
                  ...styles.declarationCard,
                  borderColor: validationErrors.declaration ? '#DC2626' : (declarationAgreed ? 'var(--primary)' : '#CBD5E1'),
                }}
              >
                <div
                  style={{
                    ...styles.declarationCheckbox,
                    backgroundColor: declarationAgreed ? 'var(--primary)' : '#FFFFFF',
                    borderColor: declarationAgreed ? 'var(--primary)' : '#CBD5E1',
                  }}
                >
                  {declarationAgreed && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={styles.declarationTitle}>RapidFix Partner Service Pledge</p>
                  <p style={styles.declarationText}>
                    I solemnly declare that all trade credentials, government IDs, and workshop inspection details provided are authentic. I agree to adhere to IRDAI fair roadside pricing, prompt customer response standards, and emergency vehicle road safety guidelines.
                  </p>
                </div>
              </div>

              {validationErrors.declaration && (
                <div style={{ ...styles.fieldErrorBadge, marginTop: '8px' }}>
                  <AlertCircle size={12} color="#DC2626" />
                  <span>{validationErrors.declaration}</span>
                </div>
              )}

            </div>
          )}

        </div>

        {/* ─── 4. STICKY BOTTOM ACTION TRAY ─────────────────────────────────── */}
        <div style={styles.bottomTray}>
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrevStep}
              style={styles.trayBackBtn}
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>
          ) : (
            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>
              Step 1 of 4: Profile
            </div>
          )}

          {currentStep < 4 ? (
            <button
              id="kyc-next-btn"
              type="button"
              onClick={handleNextStep}
              style={styles.trayNextBtn}
            >
              <span>Continue</span>
              <ChevronRight size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              style={{
                ...styles.traySubmitBtn,
                opacity: isSubmitting ? 0.7 : 1,
              }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} color="#FFFFFF" style={{ animation: 'rfSpin 1s linear infinite' }} />
                  <span>Submitting Dossier...</span>
                </>
              ) : (
                <>
                  <span>Submit for Verification</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          )}
        </div>

        {/* ─── 4. ALERT & WARNING POPUP MODAL ─────────────────────────────── */}
        {alertModal.isOpen && (
          <div
            style={styles.modalOverlay}
            onClick={closeAlert}
            className="modal-backdrop-fade"
          >
            <div
              style={styles.modalCard}
              onClick={(e) => e.stopPropagation()}
              className="modal-content-pop"
              role="alertdialog"
              aria-modal="true"
            >
              <button
                type="button"
                onClick={closeAlert}
                style={styles.modalCloseBtn}
                title="Close Alert"
                aria-label="Close"
              >
                <X size={18} color="#64748B" />
              </button>

              <div
                style={{
                  ...styles.modalIconWrap,
                  backgroundColor: alertModal.type === 'error' ? '#FEE2E2' : '#FEF3C7',
                  border: alertModal.type === 'error' ? '1px solid #FECACA' : '1px solid #FDE68A',
                }}
              >
                {alertModal.type === 'error' ? (
                  <AlertCircle size={28} color="#DC2626" />
                ) : (
                  <AlertTriangle size={28} color="#D97706" />
                )}
              </div>

              <span
                style={{
                  ...styles.modalTypeBadge,
                  backgroundColor: alertModal.type === 'error' ? '#FEE2E2' : '#FEF3C7',
                  color: alertModal.type === 'error' ? '#991B1B' : '#92400E',
                }}
              >
                {alertModal.type === 'error' ? 'ACTION REQUIRED' : 'PLEASE CHECK'}
              </span>

              <h3 style={styles.modalTitle}>{alertModal.title}</h3>
              <p style={styles.modalMessage}>{alertModal.message}</p>

              {alertModal.step && alertModal.step !== currentStep && (
                <div style={styles.modalStepNotice}>
                  <span>This field is located in <strong>Step {alertModal.step}</strong>.</span>
                </div>
              )}

              <div style={styles.modalActionWrap}>
                <button
                  type="button"
                  onClick={closeAlert}
                  style={{
                    ...styles.modalPrimaryBtn,
                    backgroundColor: alertModal.type === 'error' ? '#DC2626' : 'var(--primary)',
                  }}
                >
                  <span>{alertModal.fieldId ? 'Fix This Field' : 'OK, Got It'}</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

/**
 * Reusable Document Upload Box with drag/drop area and live preview
 */
function DocumentUploadCard({
  title,
  desc,
  fieldName,
  file,
  preview,
  error,
  onFileChange,
  onRemove,
  required,
  optional
}) {
  const fileInputRef = useRef(null);

  return (
    <div
      id={`kyc-doc-${fieldName}`}
      style={{
        ...styles.uploadCard,
        borderColor: error ? '#DC2626' : file ? '#93C5FD' : '#E2E8F0',
        backgroundColor: file ? '#F8FAFC' : '#FFFFFF',
      }}
    >
      <div style={styles.uploadCardHeader}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={styles.uploadCardTitle}>{title}</span>
            {required && <span style={styles.reqTag}>REQUIRED</span>}
            {optional && <span style={styles.optTag}>OPTIONAL</span>}
          </div>
          <p style={styles.uploadCardDesc}>{desc}</p>
        </div>

        {file && (
          <button
            type="button"
            onClick={() => onRemove(fieldName)}
            style={styles.removeFileBtn}
            title="Remove attachment"
          >
            <Trash2 size={15} color="#EF4444" />
          </button>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => onFileChange(fieldName, e)}
        accept="image/*,application/pdf"
        style={{ display: 'none' }}
      />

      {file ? (
        <div style={styles.fileAttachedRow}>
          {preview ? (
            <img src={preview} alt={title} style={styles.fileThumbnail} />
          ) : (
            <div style={styles.pdfFilePlaceholder}>
              <FileText size={20} color="var(--primary)" />
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={styles.attachedFileName}>{file.name}</p>
            <span style={styles.attachedFileSize}>
              {(file.size / 1024).toFixed(1)} KB • Ready for submission
            </span>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={styles.replaceBtn}
          >
            Replace
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          style={styles.uploadDropArea}
        >
          <div style={styles.uploadIconCircle}>
            <Camera size={18} color="var(--primary)" />
          </div>
          <div style={{ textAlign: 'left' }}>
            <span style={styles.uploadDropText}>Take Photo or Upload Document</span>
            <span style={styles.uploadDropHint}>Supports JPG, PNG, PDF up to 10MB</span>
          </div>
        </button>
      )}

      {error && (
        <div style={styles.fieldErrorBadge}>
          <AlertCircle size={12} color="#DC2626" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Reusable Document Checklist Item in Step 4 Review
 */
function ReviewDocItem({ label, attached }) {
  return (
    <div style={styles.reviewDocRow}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <FileText size={15} color={attached ? 'var(--primary)' : '#94A3B8'} />
        <span style={{ fontSize: '12px', fontWeight: 600, color: attached ? '#0F172A' : '#94A3B8' }}>
          {label}
        </span>
      </div>
      <span
        style={{
          ...styles.reviewDocBadge,
          backgroundColor: attached ? '#DCFCE7' : '#F1F5F9',
          color: attached ? '#166534' : '#64748B',
        }}
      >
        {attached ? 'Ready ✓' : 'Not Uploaded'}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES: PWA MOBILE-FIRST VIEWPORT STANDARD (MAX-WIDTH 480PX)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  appContainer: {
    minHeight: 'calc(100vh - 62px)',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    justifyContent: 'center',
    fontFamily: 'var(--font-body)',
  },
  screenWrapper: {
    width: '100%',
    maxWidth: '480px',
    backgroundColor: '#FFFFFF',
    minHeight: 'calc(100vh - 62px)',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 0 25px rgba(15, 23, 42, 0.05)',
    position: 'relative',
  },

  // Top App Bar
  topAppBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderBottom: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    position: 'sticky',
    top: 0,
    zIndex: 20,
  },
  topAppBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  brandIconCircle: {
    width: '34px',
    height: '34px',
    borderRadius: '10px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBrandTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 800,
    color: '#0F172A',
    lineHeight: 1.2,
  },
  topBrandSub: {
    fontSize: '10px',
    color: '#64748B',
    lineHeight: 1.2,
  },
  backBtn: {
    width: '34px',
    height: '34px',
    borderRadius: '10px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  backBtnPlaceholder: {
    width: '34px',
    height: '34px',
  },
  stepTitleCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  stepBadge: {
    fontSize: '10px',
    fontWeight: 800,
    color: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    padding: '2px 8px',
    borderRadius: '9999px',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  topStepTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '14px',
    fontWeight: 800,
    color: '#0F172A',
    margin: '2px 0 0',
  },

  // Progress Track
  progressContainer: {
    backgroundColor: '#F8FAFC',
    borderBottom: '1px solid #E2E8F0',
  },
  progressTrack: {
    height: '3px',
    backgroundColor: '#E2E8F0',
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: 'var(--primary)',
    transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },

  // Scroll Body
  scrollBody: {
    flex: 1,
    padding: '16px 16px 100px 16px',
    overflowY: 'auto',
  },

  // Loading Body
  loadingBody: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '32px 16px',
    textAlign: 'center',
  },
  loadingTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '15px',
    fontWeight: 800,
    color: '#0F172A',
    margin: '14px 0 4px',
  },
  loadingSub: {
    fontSize: '12px',
    color: '#64748B',
  },

  // Sticky Bottom Action Tray
  bottomTray: {
    position: 'sticky',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTop: '1px solid #E2E8F0',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    boxShadow: '0 -4px 16px rgba(15, 23, 42, 0.08)',
    zIndex: 100,
  },
  trayBackBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    border: '1px solid #CBD5E1',
    padding: '10px 16px',
    borderRadius: '12px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
  },
  trayNextBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    backgroundColor: 'var(--primary, #1D4ED8)',
    color: '#FFFFFF',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 4px 14px rgba(29, 78, 216, 0.3)',
    marginLeft: 'auto',
  },
  traySubmitBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    border: 'none',
    padding: '11px 22px',
    borderRadius: '12px',
    fontSize: '13px',
    fontWeight: 800,
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(29, 78, 216, 0.25)',
    marginLeft: 'auto',
  },

  // Step Section & Form Typography
  stepContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  sectionHeader: {
    display: 'flex',
    flexDirection: 'column',
    marginBottom: '2px',
  },
  sectionHeading: {
    fontFamily: 'var(--font-heading)',
    fontSize: '15px',
    fontWeight: 800,
    color: '#0F172A',
    margin: 0,
  },
  sectionSub: {
    fontSize: '11px',
    color: '#64748B',
    margin: '2px 0 0',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  fieldLabel: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
  },
  reqAsterisk: {
    color: '#DC2626',
    fontWeight: 800,
  },
  textInput: {
    width: '100%',
    height: '46px',
    padding: '0 12px',
    borderRadius: '12px',
    border: '1.5px solid #E2E8F0',
    fontSize: '13px',
    fontFamily: 'var(--font-body)',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    outline: 'none',
    boxSizing: 'border-box',
  },
  textareaInput: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '12px',
    border: '1.5px solid #E2E8F0',
    fontSize: '13px',
    fontFamily: 'var(--font-body)',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    outline: 'none',
    resize: 'none',
    boxSizing: 'border-box',
  },
  readOnlyInputWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #CBD5E1',
    borderRadius: '12px',
    padding: '0 12px',
    height: '46px',
  },
  readOnlyInput: {
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: '13px',
    fontWeight: 600,
    color: '#475569',
    width: '100%',
    outline: 'none',
  },
  verifiedTag: {
    fontSize: '10px',
    fontWeight: 800,
    color: '#166534',
    backgroundColor: '#DCFCE7',
    padding: '2px 8px',
    borderRadius: '4px',
    whiteSpace: 'nowrap',
  },
  fieldError: {
    fontSize: '11px',
    color: '#DC2626',
    fontWeight: 600,
    marginTop: '2px',
  },

  // 2x2 Vehicles Grid with Multi-Select
  vehiclesGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
  },
  vehicleCard: {
    position: 'relative',
    padding: '14px 10px',
    borderRadius: '14px',
    border: '2px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  vehicleCardActive: {
    borderColor: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    boxShadow: '0 0 0 1px var(--primary)',
  },
  vehicleCardCheck: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    border: '1.5px solid #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease',
  },
  vehicleIconWrapper: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '6px',
    border: '1px solid #E2E8F0',
  },
  vehicleCardName: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 700,
    color: '#0F172A',
  },
  vehicleCardSub: {
    fontSize: '10px',
    color: '#64748B',
    marginTop: '2px',
  },

  // HSRP Number Plate
  plateContainer: {
    display: 'flex',
    alignItems: 'stretch',
    backgroundColor: '#FFFFFF',
    border: '2px solid #0F172A',
    borderRadius: '10px',
    overflow: 'hidden',
    height: '46px',
  },
  plateIndStripe: {
    width: '32px',
    backgroundColor: '#1D4ED8',
    color: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    padding: '4px 0',
    flexShrink: 0,
  },
  plateIndText: {
    fontSize: '10px',
    fontWeight: 900,
    letterSpacing: '0.5px',
    lineHeight: 1,
  },
  plateChakraDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
  },
  plateInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    padding: '0 12px',
    fontSize: '14px',
    fontWeight: 800,
    letterSpacing: '1.5px',
    textTransform: 'uppercase',
    color: '#0F172A',
    fontFamily: 'monospace',
  },

  // Skills Grid
  skillsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '10px',
  },
  skillChip: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1.5px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.15s ease',
  },
  skillChipActive: {
    borderColor: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
  },
  skillChipHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    width: '100%',
  },
  skillCheckDot: {
    width: '18px',
    height: '18px',
    borderRadius: '6px',
    border: '1.5px solid #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  skillChipText: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#0F172A',
    flex: 1,
  },
  skillPriceTag: {
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--primary)',
    backgroundColor: 'rgba(15, 23, 42, 0.06)',
    padding: '2px 8px',
    borderRadius: '6px',
    whiteSpace: 'nowrap',
  },
  skillChipDesc: {
    fontSize: '11px',
    color: '#64748B',
    lineHeight: 1.4,
    margin: '0 0 0 28px',
  },
  skillCategoryPill: {
    fontSize: '10px',
    fontWeight: 600,
    color: '#475569',
    backgroundColor: '#F1F5F9',
    padding: '2px 7px',
    borderRadius: '4px',
    alignSelf: 'flex-start',
    margin: '0 0 0 28px',
  },
  fleetCapabilityBadge: {
    fontSize: '11px',
    fontWeight: 600,
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    padding: '3px 8px',
    borderRadius: '20px',
  },
  fleetUnlockNotice: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    backgroundColor: '#F8FAFC',
    border: '1px dashed #CBD5E1',
    borderRadius: '10px',
    padding: '12px',
    marginTop: '12px',
  },
  fleetUnlockText: {
    fontSize: '11px',
    color: '#64748B',
    lineHeight: 1.5,
  },

  // Document Upload Card
  uploadCard: {
    padding: '14px',
    borderRadius: '14px',
    border: '1.5px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  uploadCardHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '10px',
  },
  uploadCardTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 800,
    color: '#0F172A',
  },
  uploadCardDesc: {
    fontSize: '11px',
    color: '#64748B',
    margin: '2px 0 0',
  },
  reqTag: {
    fontSize: '9px',
    fontWeight: 800,
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    padding: '2px 6px',
    borderRadius: '4px',
    letterSpacing: '0.04em',
  },
  optTag: {
    fontSize: '9px',
    fontWeight: 800,
    color: '#64748B',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  uploadDropArea: {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '10px',
    backgroundColor: '#F8FAFC',
    border: '1.5px dashed #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  uploadIconCircle: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  uploadDropText: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
    display: 'block',
  },
  uploadDropHint: {
    fontSize: '10px',
    color: '#64748B',
    display: 'block',
    marginTop: '2px',
  },
  fileAttachedRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 10px',
    backgroundColor: '#FFFFFF',
    borderRadius: '10px',
    border: '1px solid #CBD5E1',
  },
  fileThumbnail: {
    width: '38px',
    height: '38px',
    borderRadius: '6px',
    objectFit: 'cover',
    border: '1px solid #E2E8F0',
  },
  pdfFilePlaceholder: {
    width: '38px',
    height: '38px',
    borderRadius: '6px',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachedFileName: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  attachedFileSize: {
    fontSize: '10px',
    color: '#64748B',
  },
  removeFileBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
  },
  replaceBtn: {
    padding: '4px 8px',
    borderRadius: '6px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    fontSize: '11px',
    fontWeight: 700,
    color: '#0F172A',
    cursor: 'pointer',
    flexShrink: 0,
  },

  // Review & Declaration (Step 4)
  declarationCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '14px',
    borderRadius: '14px',
    border: '1.5px solid #CBD5E1',
    backgroundColor: '#F8FAFC',
    cursor: 'pointer',
    marginTop: '4px',
  },
  declarationCheckbox: {
    width: '20px',
    height: '20px',
    borderRadius: '6px',
    border: '1.5px solid #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: '2px',
  },
  declarationTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '12px',
    fontWeight: 800,
    color: '#0F172A',
    margin: 0,
  },
  declarationText: {
    fontSize: '11px',
    color: '#475569',
    margin: '4px 0 0',
    lineHeight: 1.4,
  },

  // Shared Card Section & Dossier
  cardSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1px solid #E2E8F0',
    padding: '14px',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
    marginBottom: '12px',
  },
  cardSectionTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 800,
    color: '#0F172A',
    margin: '0 0 10px 0',
  },
  dossierGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  dossierRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '12px',
    paddingBottom: '6px',
    borderBottom: '1px solid #F1F5F9',
  },
  dossierLabel: {
    color: '#64748B',
    fontWeight: 500,
  },
  dossierValue: {
    color: '#0F172A',
    fontWeight: 700,
    textAlign: 'right',
  },
  reviewDocRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '6px 0',
  },
  reviewDocBadge: {
    fontSize: '10px',
    fontWeight: 700,
    padding: '2px 8px',
    borderRadius: '4px',
  },

  // Friendly Alert / Warning Popup Modal
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(6px)',
    WebkitBackdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '20px',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: '22px',
    maxWidth: '380px',
    width: '100%',
    padding: '28px 22px 22px',
    boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.25), 0 1px 3px rgba(0, 0, 0, 0.05)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    position: 'relative',
    border: '1px solid rgba(226, 232, 240, 0.8)',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: '14px',
    right: '14px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#64748B',
  },
  modalIconWrap: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '12px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
  },
  modalTypeBadge: {
    fontSize: '10px',
    fontWeight: '800',
    letterSpacing: '0.06em',
    padding: '3px 10px',
    borderRadius: '9999px',
    marginBottom: '10px',
    textTransform: 'uppercase',
  },
  modalTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '17px',
    fontWeight: '800',
    color: '#0F172A',
    margin: '0 0 8px 0',
    lineHeight: '1.3',
  },
  modalMessage: {
    fontSize: '13px',
    lineHeight: '1.5',
    color: '#475569',
    margin: '0 0 16px 0',
  },
  modalStepNotice: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '11px',
    color: '#92400E',
    backgroundColor: '#FEF3C7',
    border: '1px solid #FDE68A',
    padding: '6px 14px',
    borderRadius: '8px',
    marginBottom: '16px',
    width: '100%',
  },
  modalActionWrap: {
    width: '100%',
  },
  modalPrimaryBtn: {
    width: '100%',
    padding: '13px 18px',
    borderRadius: '12px',
    color: '#FFFFFF',
    border: 'none',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.18)',
  },
  fieldStatusBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '10px',
    fontWeight: '800',
    padding: '2px 8px',
    borderRadius: '9999px',
    border: '1px solid transparent',
  },
  fieldErrorBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '8px',
    padding: '4px 8px',
    marginTop: '4px',
    fontSize: '11px',
    fontWeight: '600',
    color: '#DC2626',
  },
  fieldHelperText: {
    fontSize: '10px',
    color: '#64748B',
    marginTop: '3px',
    display: 'block',
  },

  // Status Views (Approved, Pending, Rejected)
  statusHeroApproved: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1.5px solid #BBF7D0',
    padding: '24px 16px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    boxShadow: '0 4px 16px rgba(22, 163, 74, 0.08)',
    marginBottom: '14px',
  },
  approvedIconCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#DCFCE7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '12px',
  },
  approvedPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#DCFCE7',
    color: '#166534',
    padding: '4px 10px',
    borderRadius: '9999px',
    fontSize: '10px',
    fontWeight: 800,
    letterSpacing: '0.04em',
    marginBottom: '8px',
  },
  launchDashboardBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#16A34A',
    color: '#FFFFFF',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: 800,
    cursor: 'pointer',
    marginTop: '16px',
    boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)',
  },

  statusHeroPending: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1.5px solid #FDE68A',
    padding: '24px 16px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    boxShadow: '0 4px 16px rgba(217, 119, 6, 0.08)',
    marginBottom: '14px',
  },
  pendingRadarWrapper: {
    position: 'relative',
    width: '68px',
    height: '68px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '12px',
  },
  pendingRadarPulse: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    animation: 'rfPing 2s cubic-bezier(0, 0, 0.2, 1) infinite',
  },
  pendingIconCircle: {
    position: 'relative',
    width: '54px',
    height: '54px',
    borderRadius: '50%',
    backgroundColor: '#FEF3C7',
    border: '2px solid #FDE68A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  pendingPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    padding: '4px 10px',
    borderRadius: '9999px',
    fontSize: '10px',
    fontWeight: 800,
    letterSpacing: '0.04em',
    marginBottom: '8px',
  },
  pendingPillDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#D97706',
  },
  statusHeroTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '17px',
    fontWeight: 800,
    color: '#0F172A',
    margin: 0,
  },
  statusHeroDesc: {
    fontSize: '12px',
    color: '#64748B',
    margin: '6px 0 0',
    lineHeight: 1.5,
  },
  slaBadgeBox: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    padding: '6px 12px',
    borderRadius: '10px',
    fontSize: '11px',
    fontWeight: 700,
    color: '#0F172A',
    marginTop: '14px',
  },

  // Pipeline
  pipelineList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  pipelineItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  pipelineCheckDone: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: '#16A34A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pipelineCheckActive: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: '#FEF3C7',
    border: '1.5px solid #D97706',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pipelineCheckLocked: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: '#F1F5F9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pipelineContent: {
    flex: 1,
  },
  pipelineStepTitle: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  pipelineStepSub: {
    fontSize: '10px',
    color: '#64748B',
    display: 'block',
  },
  pipelineDoneBadge: {
    fontSize: '10px',
    fontWeight: 800,
    color: '#166534',
    backgroundColor: '#DCFCE7',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  pipelineActiveBadge: {
    fontSize: '10px',
    fontWeight: 800,
    color: '#92400E',
    backgroundColor: '#FEF3C7',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  pipelineLockedBadge: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#94A3B8',
    backgroundColor: '#F1F5F9',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  pipelineConnector: {
    width: '2px',
    height: '14px',
    backgroundColor: '#E2E8F0',
    marginLeft: '12px',
  },

  // Document Checklist in Status Screen
  docsCheckGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  docItemRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 10px',
    borderRadius: '10px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
  },
  docFileIconWrap: {
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  docItemName: {
    fontSize: '11px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  docItemSub: {
    fontSize: '9px',
    color: '#64748B',
  },
  docStatusPendingPill: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#92400E',
    backgroundColor: '#FEF3C7',
    padding: '2px 8px',
    borderRadius: '4px',
    whiteSpace: 'nowrap',
  },

  complianceNoticeBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '12px',
    borderRadius: '12px',
    backgroundColor: '#EFF6FF',
    border: '1px solid #BFDBFE',
    marginTop: '12px',
  },
  complianceNoticeText: {
    fontSize: '11px',
    color: '#1E40AF',
    lineHeight: 1.4,
    margin: 0,
  },

  refreshStatusBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    padding: '12px',
    borderRadius: '12px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)',
  },
  editApplicationBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    border: '1.5px solid #CBD5E1',
    padding: '11px',
    borderRadius: '12px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
  },
  subtleLogoutLink: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#64748B',
    fontSize: '12px',
    fontWeight: '600',
    padding: '8px 0',
    cursor: 'pointer',
    textAlign: 'center',
    display: 'block',
    width: '100%',
    marginTop: '6px',
    textDecoration: 'underline',
  },

  // Rejected Screen
  statusHeroRejected: {
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    border: '1.5px solid #FECACA',
    padding: '24px 16px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    boxShadow: '0 4px 16px rgba(220, 38, 38, 0.08)',
    marginBottom: '14px',
  },
  rejectedIconCircle: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#FEE2E2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '12px',
  },
  rejectedPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#FEE2E2',
    color: '#991B1B',
    padding: '4px 10px',
    borderRadius: '9999px',
    fontSize: '10px',
    fontWeight: 800,
    letterSpacing: '0.04em',
    marginBottom: '8px',
  },
  rejectedPillDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#DC2626',
  },
  rejectionReasonBox: {
    backgroundColor: '#FFF1F2',
    border: '1.5px solid #FECDD3',
    borderRadius: '14px',
    padding: '14px',
    marginBottom: '12px',
  },
  rejectionReasonTitle: {
    fontSize: '12px',
    fontWeight: 800,
    color: '#9F1239',
  },
  rejectionReasonText: {
    fontSize: '13px',
    color: '#881337',
    fontWeight: 600,
    margin: 0,
    lineHeight: 1.4,
    fontStyle: 'italic',
  },
  resolutionList: {
    fontSize: '12px',
    color: '#475569',
    lineHeight: 1.6,
    paddingLeft: '18px',
    margin: '0 0 14px 0',
  },
  updateDocsBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
    border: 'none',
    padding: '12px',
    borderRadius: '12px',
    fontSize: '13px',
    fontWeight: 800,
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)',
  },
};
