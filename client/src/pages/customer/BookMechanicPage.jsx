/**
 * ============================================================================
 * FILE: client/src/pages/customer/BookMechanicPage.jsx
 * ============================================================================
 * 
 * RAPIDFIX DEDICATED 2-STEP BREAKDOWN SELECTION SCREEN (DAY 21)
 * Mobile App / PWA Viewport Standard (Centered, Max-width 480px)
 * 
 * Step 1/2: Select Vehicle (Bike, Scooter, Car, SUV/Commercial)
 * Step 2/2: Select Breakdown Problem(s) + Add Details/Voice + Verified Location
 * 
 * Submitting Step 2 routes directly to Day 22's Confirmation Sheet:
 * `/request/confirm`
 * ============================================================================
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useLocation as useRouterLocation } from 'react-router-dom';
import { formatVehicleName } from '../../utils/vehicleUtils';
import { 
  ArrowLeft, 
  ChevronRight, 
  Check, 
  ShieldCheck, 
  MapPin, 
  Mic, 
  Square,
  Play,
  Pause,
  Trash2,
  Camera,
  Video,
  Upload,
  X,
  Volume2,
  Bike, 
  Car, 
  Wrench, 
  BatteryCharging, 
  AlertOctagon, 
  Key, 
  Droplet, 
  Thermometer, 
  Snowflake, 
  FileText,
  Zap,
  Info,
  Truck,
  Disc,
  RotateCcw,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import { requestAPI } from '../../services/api';
import SecureImage from '../../components/common/SecureImage';

// Available Vehicles (Step 1)
const VEHICLES = [
  { id: 'bike', label: 'Bike', sub: 'Motorcycle', icon: Bike, multiplier: 1.0 },
  { id: 'scooter', label: 'Scooter', sub: 'Activa, Jupiter etc.', icon: Bike, multiplier: 1.0 },
  { id: 'car', label: 'Car', sub: 'Hatchback / Sedan', icon: Car, multiplier: 1.0 },
  { id: 'suv', label: 'SUV / Commercial', sub: 'Heavy 4×4 / MUV', icon: Car, multiplier: 1.0 },
];

/**
 * VEHICLE-SPECIFIC BREAKDOWN PROBLEMS
 * 100% Aligned with Backend MongoDB Mongoose Schema (server/models/ServiceRequest.js):
 * Valid issueType enums:
 * - 'puncture_repair'
 * - 'battery_jumpstart'
 * - 'battery_replacement'
 * - 'fuel_delivery'
 * - 'engine_repair'
 * - 'towing'
 * - 'overheating'
 * - 'key_unlock'
 * - 'electrical_repair'
 * - 'general'
 * - 'other'
 */
const VEHICLE_PROBLEMS = {
  bike: [
    { id: 'bike_puncture', title: 'Flat tyre / Tube puncture', backendIssueType: 'puncture_repair', basePrice: 249, icon: Wrench },
    { id: 'bike_chain', title: 'Drive chain snap / Jam', backendIssueType: 'engine_repair', basePrice: 349, icon: AlertOctagon },
    { id: 'bike_battery', title: 'Dead battery / Kickstart issue', backendIssueType: 'battery_jumpstart', basePrice: 299, icon: BatteryCharging },
    { id: 'bike_cable', title: 'Clutch / Accelerator cable snap', backendIssueType: 'engine_repair', basePrice: 299, icon: Wrench },
    { id: 'bike_spark', title: 'Spark plug / Ignition failure', backendIssueType: 'electrical_repair', basePrice: 349, icon: Zap },
    { id: 'bike_fuel', title: 'Emergency petrol delivery (3L)', backendIssueType: 'fuel_delivery', basePrice: 299, icon: Droplet },
    { id: 'bike_brake', title: 'Brake jam / Disc pad lock', backendIssueType: 'general', basePrice: 349, icon: Disc },
    { id: 'bike_towing', title: 'Bike flatbed towing', backendIssueType: 'towing', basePrice: 799, icon: Truck },
    { id: 'bike_other', title: 'Other motorcycle problem', backendIssueType: 'other', basePrice: 349, icon: FileText, isCustom: true },
  ],
  scooter: [
    { id: 'scooter_puncture', title: 'Flat tyre / Tubeless puncture', backendIssueType: 'puncture_repair', basePrice: 249, icon: Wrench },
    { id: 'scooter_start', title: 'Self-start failure / Battery drain', backendIssueType: 'battery_jumpstart', basePrice: 299, icon: BatteryCharging },
    { id: 'scooter_lock', title: 'Under-seat key locked inside', backendIssueType: 'key_unlock', basePrice: 349, icon: Key },
    { id: 'scooter_belt', title: 'CVT belt snap / Drive jam', backendIssueType: 'engine_repair', basePrice: 399, icon: AlertOctagon },
    { id: 'scooter_cable', title: 'Throttle / Rear brake cable snap', backendIssueType: 'engine_repair', basePrice: 299, icon: Wrench },
    { id: 'scooter_fuel', title: 'Emergency petrol / EV charge boost', backendIssueType: 'fuel_delivery', basePrice: 299, icon: Zap },
    { id: 'scooter_wiring', title: 'Headlight / Wiring harness short', backendIssueType: 'electrical_repair', basePrice: 349, icon: Zap },
    { id: 'scooter_towing', title: 'Scooter breakdown towing', backendIssueType: 'towing', basePrice: 799, icon: Truck },
    { id: 'scooter_other', title: 'Other scooter problem', backendIssueType: 'other', basePrice: 349, icon: FileText, isCustom: true },
  ],
  car: [
    { id: 'car_puncture', title: 'Flat tyre / Stepney wheel swap', backendIssueType: 'puncture_repair', basePrice: 349, icon: Wrench },
    { id: 'car_battery', title: '12V Battery dead / Jumpstart', backendIssueType: 'battery_jumpstart', basePrice: 449, icon: BatteryCharging },
    { id: 'car_overheating', title: 'Engine overheating / Coolant boil', backendIssueType: 'overheating', basePrice: 599, icon: Thermometer },
    { id: 'car_lock', title: 'Car key lockout / Door unlock', backendIssueType: 'key_unlock', basePrice: 499, icon: Key },
    { id: 'car_brake', title: 'Brake failure / Fluid leak', backendIssueType: 'general', basePrice: 599, icon: AlertOctagon },
    { id: 'car_ac', title: 'AC compressor / Climate failure', backendIssueType: 'electrical_repair', basePrice: 799, icon: Snowflake },
    { id: 'car_fuel', title: 'Emergency fuel (Petrol/Diesel 5L)', backendIssueType: 'fuel_delivery', basePrice: 399, icon: Droplet },
    { id: 'car_towing', title: 'Hydraulic flatbed car towing', backendIssueType: 'towing', basePrice: 1199, icon: Truck },
    { id: 'car_other', title: 'Other car mechanical issue', backendIssueType: 'other', basePrice: 499, icon: FileText, isCustom: true },
  ],
  suv: [
    { id: 'suv_puncture', title: 'Heavy wheel puncture / Spare swap', backendIssueType: 'puncture_repair', basePrice: 449, icon: Wrench },
    { id: 'suv_battery', title: 'Heavy 12V/24V dual battery boost', backendIssueType: 'battery_jumpstart', basePrice: 599, icon: BatteryCharging },
    { id: 'suv_overheating', title: 'Radiator boil / Heavy overheating', backendIssueType: 'overheating', basePrice: 749, icon: Thermometer },
    { id: 'suv_axle', title: '4×4 Axle / Propeller / Clutch jam', backendIssueType: 'engine_repair', basePrice: 899, icon: AlertOctagon },
    { id: 'suv_airbrake', title: 'Air brake pressure / Fluid loss', backendIssueType: 'general', basePrice: 849, icon: AlertOctagon },
    { id: 'suv_fuel', title: 'Commercial diesel / DEF delivery', backendIssueType: 'fuel_delivery', basePrice: 499, icon: Droplet },
    { id: 'suv_electrical', title: 'Alternator / Heavy electrical short', backendIssueType: 'electrical_repair', basePrice: 749, icon: Zap },
    { id: 'suv_towing', title: 'Heavy-duty winch & flatbed towing', backendIssueType: 'towing', basePrice: 1799, icon: Truck },
    { id: 'suv_other', title: 'Other commercial mechanical issue', backendIssueType: 'other', basePrice: 599, icon: FileText, isCustom: true },
  ],
};

export default function BookMechanicPage() {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { coordinates, formattedAddress, landmark } = useLocation();

  // Helper to read cached draft from sessionStorage
  const savedDraft = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('rapidfix_breakdown_draft') || '{}');
    } catch {
      return {};
    }
  }, []);

  const routeState = routerLocation.state || {};
  const activeDraft = Object.keys(routeState).length > 0 ? routeState : savedDraft;

  // Route state / draft pre-selection (e.g. from 1-tap home breakdown chips or back navigation)
  const initialVehicle = activeDraft.vehicleId || activeDraft.vehicle || 'car';
  const initialProblem = activeDraft.problem;
  const initialStep = activeDraft.step || 1;

  // Step state: 1 (Vehicle) | 2 (Breakdown Issue) | 3 (Vehicle & Plate)
  const [currentStep, setCurrentStep] = useState(initialStep);

  // Selections
  const [selectedVehicle, setSelectedVehicle] = useState(initialVehicle);

  // Resolve initial problem: match either by direct id or by backendIssueType
  const resolvedInitialProblem = useMemo(() => {
    if (!initialProblem) return 'car_puncture';
    const problemsList = VEHICLE_PROBLEMS[initialVehicle] || VEHICLE_PROBLEMS.car;
    const match = problemsList.find((p) => p.id === initialProblem || p.backendIssueType === initialProblem);
    return match ? match.id : initialProblem;
  }, [initialProblem, initialVehicle]);

  const [selectedProblems, setSelectedProblems] = useState(() => {
    if (activeDraft.selectedProblems && Array.isArray(activeDraft.selectedProblems) && activeDraft.selectedProblems.length > 0) {
      return activeDraft.selectedProblems;
    }
    if (activeDraft.problems && Array.isArray(activeDraft.problems) && activeDraft.problems.length > 0) {
      return activeDraft.problems;
    }
    return [resolvedInitialProblem];
  });
  const [problemDescription, setProblemDescription] = useState(
    activeDraft.problemDescription || activeDraft.notes || ''
  );

  // 1. Separate Dedicated Audio Note State
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState(
    activeDraft.issueAudio ? { localUrl: activeDraft.issueAudio, serverUrl: activeDraft.issueAudio, duration: 0 } : null
  );
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const audioPlayerRef = useRef(null);

  const [mediaList, setMediaList] = useState(
    Array.isArray(activeDraft.issueMedia) ? activeDraft.issueMedia : []
  );
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  // 3. Step 3: Vehicle Photo & Plate Identification State
  const { user } = useAuth();
  const [vehicleNumber, setVehicleNumber] = useState(
    activeDraft.vehicleNumber || user?.vehicleNumber || user?.vehicles?.[0]?.registrationNo || ''
  );
  const [vehicleModelName, setVehicleModelName] = useState(
    formatVehicleName(user?.vehicles?.[0] || activeDraft.vehicleModel || user?.vehicleModel, '')
  );
  const [vehiclePlatePhoto, setVehiclePlatePhoto] = useState(() => {
    if (activeDraft.vehiclePlatePhoto) {
      if (typeof activeDraft.vehiclePlatePhoto === 'object') return activeDraft.vehiclePlatePhoto;
      return {
        fileUrl: activeDraft.vehiclePlatePhoto,
        previewUrl: activeDraft.vehiclePlatePreview || activeDraft.vehiclePlatePhoto,
        fileName: 'vehicle_plate_photo.jpg',
      };
    }
    return null;
  });
  const [isUploadingPlatePhoto, setIsUploadingPlatePhoto] = useState(false);
  const plateCameraInputRef = useRef(null);
  const plateGalleryInputRef = useRef(null);

  const handlePlatePhotoUpload = async (file) => {
    if (!file) return;
    setIsUploadingPlatePhoto(true);

    // 1. Create immediate local preview with clean async base64 reading (eliminates FileReader race)
    const localBlob = URL.createObjectURL(file);
    let base64DataUrl = null;

    try {
      base64DataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
    } catch {
      base64DataUrl = null;
    }

    const safePreviewUrl = base64DataUrl || localBlob;

    // Immediately show preview to user while cloud upload proceeds in background
    setVehiclePlatePhoto({
      fileUrl: safePreviewUrl,
      previewUrl: safePreviewUrl,
      fileName: file.name,
    });

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await requestAPI.uploadMedia(formData);
      if (res && res.success && res.data) {
        setVehiclePlatePhoto({
          fileUrl: res.data.fileUrl,
          previewUrl: safePreviewUrl, // PRESERVE local base64/blob preview; NEVER overwrite with storage://
          fileName: file.name,
        });
      }
    } catch (err) {
      console.warn('Plate photo upload fallback:', err);
      // Retain local preview on network failure
      setVehiclePlatePhoto({
        fileUrl: safePreviewUrl,
        previewUrl: safePreviewUrl,
        fileName: file.name,
      });
    } finally {
      setIsUploadingPlatePhoto(false);
    }
  };

  // Active Vehicle Data & Problems List
  const vehicleObj = VEHICLES.find((v) => v.id === selectedVehicle) || VEHICLES[2];
  const currentProblems = VEHICLE_PROBLEMS[selectedVehicle] || VEHICLE_PROBLEMS.car;

  // Auto-sync current selections to sessionStorage draft so refresh never drops state
  useEffect(() => {
    const draft = {
      step: currentStep,
      vehicleId: selectedVehicle,
      vehicle: selectedVehicle,
      vehicleType: vehicleObj.label,
      selectedProblems,
      problems: selectedProblems,
      problemDescription,
      notes: problemDescription,
      vehicleNumber,
      vehicleModel: vehicleModelName,
      vehiclePlatePhoto: vehiclePlatePhoto?.fileUrl || null,
      vehiclePlatePreview: vehiclePlatePhoto?.previewUrl || vehiclePlatePhoto?.fileUrl || null,
      issueMedia: mediaList,
      issueAudio: recordedAudio?.serverUrl || recordedAudio?.localUrl || null,
    };
    try {
      sessionStorage.setItem('rapidfix_breakdown_draft', JSON.stringify(draft));
    } catch (e) {
      console.warn('Failed to sync breakdown draft to sessionStorage:', e);
    }
  }, [currentStep, selectedVehicle, selectedProblems, problemDescription, vehicleNumber, vehicleModelName, vehiclePlatePhoto, mediaList, recordedAudio, vehicleObj.label]);

  // Handle vehicle change and reset default problem
  const handleSelectVehicle = (vId) => {
    setSelectedVehicle(vId);
    const newProblems = VEHICLE_PROBLEMS[vId] || VEHICLE_PROBLEMS.car;
    setSelectedProblems([newProblems[0].id]);
  };

  // Toggle problem selection (multi-select supported)
  const toggleProblem = (id) => {
    if (selectedProblems.includes(id)) {
      if (selectedProblems.length > 1) {
        setSelectedProblems(selectedProblems.filter((p) => p !== id));
      }
    } else {
      setSelectedProblems([...selectedProblems, id]);
    }
  };

  // Calculate live total based on vehicle multiplier and vehicle-tier platform fee
  const calculateTotal = () => {
    let subtotal = 0;
    selectedProblems.forEach((pId) => {
      const prob = currentProblems.find((p) => p.id === pId);
      if (prob) {
        subtotal += Math.round(prob.basePrice * vehicleObj.multiplier);
      }
    });

    // Vehicle-tier dynamic platform fee: Bike 7%, Scooter 8%, Car 10%, SUV 12%
    const rateMap = { bike: 0.07, scooter: 0.08, car: 0.10, suv: 0.12 };
    const platformFeeRate = rateMap[selectedVehicle] || 0.10;
    const platformFee = Math.round(subtotal * platformFeeRate);
    const gst = Math.round((subtotal + platformFee) * 0.18);
    const total = subtotal + platformFee + gst;
    return { subtotal, platformFee, platformFeeRate, gst, total };
  };

  const { subtotal, platformFee, platformFeeRate, gst, total } = calculateTotal();

  // ─── AUDIO RECORDING HANDLERS ──────────────────────────────────────────────
  const startRecordingAudio = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Microphone access is not supported by your browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const localUrl = URL.createObjectURL(audioBlob);
        stream.getTracks().forEach((track) => track.stop());

        setRecordedAudio({
          localUrl,
          serverUrl: null,
          duration: recordingSeconds || 5,
        });

        // Background upload to server /uploads/
        try {
          const formData = new FormData();
          const audioFile = new File([audioBlob], `audio_note_${Date.now()}.webm`, { type: 'audio/webm' });
          formData.append('file', audioFile);
          const uploadRes = await requestAPI.uploadMedia(formData);
          if (uploadRes && uploadRes.success && uploadRes.data) {
            setRecordedAudio((prev) => ({
              ...prev,
              serverUrl: uploadRes.data.fileUrl,
            }));
          }
        } catch (uploadErr) {
          console.warn('Audio background upload note:', uploadErr);
        }
      };

      mediaRecorder.start();
      setIsRecordingAudio(true);
      setRecordingSeconds(0);
      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.warn('Microphone permission fallback mode:', err.message);
      // Fallback simulation for testing without physical mic hardware
      setIsRecordingAudio(true);
      setRecordingSeconds(0);
      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    }
  };

  const stopRecordingAudio = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setIsRecordingAudio(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      // Simulation fallback if getUserMedia wasn't active
      setRecordedAudio({
        localUrl: null,
        serverUrl: '/uploads/sample_audio_note.webm',
        duration: recordingSeconds || 8,
      });
    }
  };

  const deleteRecordedAudio = () => {
    if (recordedAudio?.localUrl) {
      URL.revokeObjectURL(recordedAudio.localUrl);
    }
    setRecordedAudio(null);
    setIsPlayingAudio(false);
    setRecordingSeconds(0);
  };

  const togglePlayAudio = () => {
    if (!audioPlayerRef.current) return;
    if (isPlayingAudio) {
      audioPlayerRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlayingAudio(true);
    }
  };

  const formatAudioTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // ─── PHOTO & VIDEO UPLOAD HANDLERS ─────────────────────────────────────────
  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploadingMedia(true);
    for (const file of files) {
      const previewUrl = URL.createObjectURL(file);
      const isVideo = file.type.startsWith('video/') || file.name.match(/\.(mp4|mov|webm|mkv)$/i);
      const mediaType = isVideo ? 'video' : 'image';

      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await requestAPI.uploadMedia(formData);
        if (res && res.success && res.data) {
          setMediaList((prev) => [
            ...prev,
            {
              fileUrl: res.data.fileUrl,
              mediaType: res.data.mediaType || mediaType,
              fileName: file.name,
              fileSize: file.size,
              previewUrl,
            },
          ]);
        }
      } catch (err) {
        console.warn('Media upload fallback preview:', err);
        setMediaList((prev) => [
          ...prev,
          {
            fileUrl: previewUrl,
            mediaType,
            fileName: file.name,
            fileSize: file.size,
            previewUrl,
          },
        ]);
      }
    }
    setIsUploadingMedia(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeMediaItem = (index) => {
    setMediaList((prev) => prev.filter((_, i) => i !== index));
  };

  // Navigation handlers
  const handleBack = () => {
    if (currentStep === 3) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(1);
    } else {
      navigate('/services');
    }
  };

  const handleNext = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    } else {
      // Step 3 Validation: Plate number & photo are strictly required
      const cleanPlate = vehicleNumber.trim().toUpperCase();
      if (!cleanPlate) {
        alert('Please enter your vehicle registration / plate number to proceed.');
        return;
      }
      if (!vehiclePlatePhoto) {
        alert('Please take or upload a photo showing your vehicle with its number plate clearly visible.');
        return;
      }

      // Step 3 Completed: Transition directly to Day 22 Confirmation Sheet
      const selectedObjs = selectedProblems
        .map((pId) => currentProblems.find((pr) => pr.id === pId))
        .filter(Boolean);
      const primaryIssueType = selectedObjs[0]?.backendIssueType || 'other';
      const problemTitle = selectedObjs.map((p) => p.title).join(', ');
      const selectedProblemItems = selectedObjs.map((p) => ({
        id: p.id,
        title: p.title,
        price: Math.round(p.basePrice * vehicleObj.multiplier),
      }));

      // Consolidate final media for database
      const finalMedia = [...mediaList];
      const audioUrl = recordedAudio?.serverUrl || recordedAudio?.localUrl;
      if (audioUrl) {
        finalMedia.push({
          mediaType: 'audio',
          fileUrl: audioUrl,
          fileName: 'audio_breakdown_note.webm',
          fileSize: 120000,
        });
      }

      const draftPayload = {
        vehicleId: vehicleObj.id,
        vehicleType: vehicleObj.label,
        vehicleSub: vehicleObj.sub,
        vehicleNumber: cleanPlate,
        vehicleModel: vehicleModelName.trim() || vehicleObj.label,
        vehiclePlatePhoto: vehiclePlatePhoto.fileUrl,
        vehiclePlatePreview: vehiclePlatePhoto.previewUrl || vehiclePlatePhoto.fileUrl,
        issueType: primaryIssueType,
        problems: selectedProblems,
        selectedProblems,
        selectedProblemItems,
        problemTitle,
        serviceTitle: problemTitle,
        notes: problemDescription,
        problemDescription,
        issueMedia: finalMedia,
        issueAudio: audioUrl || null,
        issuePhotos: [
          vehiclePlatePhoto.fileUrl,
          ...finalMedia.filter((m) => m.mediaType === 'image').map((m) => m.fileUrl),
        ],
        basePrice: subtotal,
        platformFee,
        platformFeeRate,
        gst,
        totalFare: total,
        coordinates,
        address: formattedAddress,
        landmark,
      };

      try {
        sessionStorage.setItem('rapidfix_breakdown_draft', JSON.stringify(draftPayload));
      } catch (e) {
        console.warn('Failed to save breakdown draft to sessionStorage:', e);
      }

      navigate('/request/confirm', {
        state: draftPayload,
      });
    }
  };

  return (
    <div style={styles.appContainer}>
      <div style={styles.screenWrapper}>
        
        {/* ─── 1. TOP APP BAR ────────────────────────────────────────────── */}
        <div style={styles.topAppBar}>
          <button onClick={handleBack} style={styles.backBtn} title="Back">
            <ArrowLeft size={20} color="#0F172A" />
          </button>
          
          <div style={styles.stepTitleCol}>
            <span style={styles.stepBadge}>Step {currentStep}/3</span>
            <h2 style={styles.stepTitle}>
              {currentStep === 1 
                ? 'Select Your Vehicle' 
                : currentStep === 2 
                  ? 'Select Breakdown Issue' 
                  : 'Vehicle & Plate Photo'}
            </h2>
          </div>

          <div style={{ width: '36px' }} /> {/* Spacer for balance */}
        </div>

        {/* ─── 2. PROGRESS STEP BAR (3 STEPS) ────────────────────────────── */}
        <div style={styles.progressContainer}>
          <div style={styles.progressTrack}>
            <div 
              style={{
                ...styles.progressBarFill,
                width: currentStep === 1 ? '33.33%' : currentStep === 2 ? '66.66%' : '100%'
              }} 
            />
          </div>

          <div style={styles.stepsRow}>
            <div style={styles.stepIndicatorItem}>
              <div style={{
                ...styles.stepIndicatorCircle,
                backgroundColor: currentStep >= 1 ? '#0F172A' : '#F1F5F9',
                color: currentStep >= 1 ? '#FFFFFF' : '#94A3B8',
              }}>
                {currentStep > 1 ? <Check size={14} /> : '1'}
              </div>
              <span style={{ ...styles.stepIndicatorLabel, fontWeight: currentStep === 1 ? 700 : 500 }}>
                Vehicle
              </span>
            </div>

            <div style={styles.stepIndicatorItem}>
              <div style={{
                ...styles.stepIndicatorCircle,
                backgroundColor: currentStep >= 2 ? '#0F172A' : '#F1F5F9',
                color: currentStep >= 2 ? '#FFFFFF' : '#94A3B8',
              }}>
                {currentStep > 2 ? <Check size={14} /> : '2'}
              </div>
              <span style={{ ...styles.stepIndicatorLabel, fontWeight: currentStep === 2 ? 700 : 500 }}>
                Issue
              </span>
            </div>

            <div style={styles.stepIndicatorItem}>
              <div style={{
                ...styles.stepIndicatorCircle,
                backgroundColor: currentStep === 3 ? '#0F172A' : '#F1F5F9',
                color: currentStep === 3 ? '#FFFFFF' : '#94A3B8',
              }}>
                3
              </div>
              <span style={{ ...styles.stepIndicatorLabel, fontWeight: currentStep === 3 ? 700 : 500 }}>
                Plate & Photo
              </span>
            </div>
          </div>
        </div>

        {/* ─── 3. SCROLLABLE SCREEN BODY ──────────────────────────────────── */}
        <div style={styles.scrollBody}>

          {/* ═════════════════════════════════════════════════════════════════ */}
          {/* STEP 1: VEHICLE SELECTION                                         */}
          {/* ═════════════════════════════════════════════════════════════════ */}
          {currentStep === 1 && (
            <div style={styles.stepContent}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionHeading}>Choose your broken-down vehicle</h3>
                <p style={styles.sectionSub}>Equipment and tools dispatched will match vehicle type</p>
              </div>

              {/* 4-Card Vehicle Grid */}
              <div style={styles.vehiclesGrid}>
                {VEHICLES.map((v) => {
                  const isSelected = selectedVehicle === v.id;
                  const Icon = v.icon;
                  return (
                    <div
                      key={v.id}
                      onClick={() => handleSelectVehicle(v.id)}
                      style={{
                        ...styles.vehicleCard,
                        ...(isSelected ? styles.vehicleCardActive : {})
                      }}
                    >
                      <div style={{
                        ...styles.vehicleIconWrapper,
                        backgroundColor: isSelected ? 'var(--primary-soft)' : '#F8FAFC',
                        borderColor: isSelected ? 'var(--primary)' : '#E2E8F0',
                      }}>
                        <Icon size={26} color={isSelected ? 'var(--primary)' : '#475569'} />
                      </div>
                      <span style={styles.vehicleCardName}>{v.label}</span>
                      <span style={styles.vehicleCardSub}>{v.sub}</span>
                    </div>
                  );
                })}
              </div>

              {/* Background-Verified Trust Banner */}
              <div style={styles.trustBanner}>
                <ShieldCheck size={20} color="var(--primary)" style={{ flexShrink: 0 }} />
                <p style={styles.trustBannerText}>
                  All roving mechanics are <strong>background-verified</strong> with verified Aadhaar, driving license & trade skill credentials.
                </p>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════ */}
          {/* STEP 2: BREAKDOWN ISSUE SELECTION & DETAILS                       */}
          {/* ═════════════════════════════════════════════════════════════════ */}
          {currentStep === 2 && (
            <div style={styles.stepContent}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionHeading}>What is the problem?</h3>
                <p style={styles.sectionSub}>Select one or more breakdown issues you are experiencing with your {vehicleObj.label}</p>
              </div>

              {/* Problem Cards Grid */}
              <div style={styles.problemsGrid}>
                {currentProblems.map((prob) => {
                  const isSelected = selectedProblems.includes(prob.id);
                  const Icon = prob.icon;
                  const price = Math.round(prob.basePrice * vehicleObj.multiplier);

                  return (
                    <div
                      key={prob.id}
                      onClick={() => toggleProblem(prob.id)}
                      style={{
                        ...styles.problemCard,
                        ...(isSelected ? styles.problemCardActive : {})
                      }}
                    >
                      <div style={styles.problemCardHeader}>
                        <div style={{
                          ...styles.problemIconCircle,
                          backgroundColor: isSelected ? 'var(--primary-soft)' : '#F8FAFC',
                          color: isSelected ? 'var(--primary)' : '#64748B',
                        }}>
                          <Icon size={18} />
                        </div>
                        <div style={{
                          ...styles.checkboxCircle,
                          backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
                          borderColor: isSelected ? 'var(--primary)' : '#CBD5E1',
                        }}>
                          {isSelected && <Check size={12} color="#FFFFFF" />}
                        </div>
                      </div>

                      <span style={styles.problemCardTitle}>{prob.title}</span>
                      <span style={styles.problemCardPrice}>
                        {prob.isCustom ? 'Describe below' : `~₹${price}`}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* 1. Details & Highway Landmark (Pure Text) */}
              <div style={styles.detailsBlock}>
                <label style={styles.detailsLabel}>Add specific details & highway landmark</label>
                <textarea
                  rows={3}
                  placeholder="Describe symptoms, noise, nearby toll plaza, or highway milestone..."
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  style={styles.detailsTextarea}
                />
              </div>

              {/* 2. Dedicated Voice Recording Card (Separate Input) */}
              <div style={styles.voiceCard}>
                <div style={styles.voiceCardHeader}>
                  <div style={styles.voiceIconCircle}>
                    <Volume2 size={18} color="var(--primary)" />
                  </div>
                  <div>
                    <h4 style={styles.voiceCardTitle}>Record Audio Regarding the Problem</h4>
                    <p style={styles.voiceCardSub}>Explain the breakdown or capture engine noise for the mechanic</p>
                  </div>
                </div>

                {!recordedAudio ? (
                  <div>
                    {!isRecordingAudio ? (
                      <button
                        type="button"
                        onClick={startRecordingAudio}
                        style={styles.recordStartBtn}
                      >
                        <div style={styles.redDotStatic} />
                        <Mic size={16} />
                        <span>Tap to Record Voice Note</span>
                      </button>
                    ) : (
                      <div style={styles.recordingLiveBar}>
                        <div style={styles.recordingLiveIndicator}>
                          <span style={styles.redPulseDot} />
                          <span style={styles.recordingTimerText}>
                            Recording: {formatAudioTime(recordingSeconds)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={stopRecordingAudio}
                          style={styles.recordStopBtn}
                        >
                          <Square size={14} fill="#FFFFFF" />
                          <span>Stop & Save</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={styles.recordedAudioPreview}>
                    {/* Hidden Audio Element */}
                    <audio
                      ref={audioPlayerRef}
                      src={recordedAudio.localUrl || recordedAudio.serverUrl}
                      onEnded={() => setIsPlayingAudio(false)}
                      style={{ display: 'none' }}
                    />
                    <div style={styles.audioPlayerCol}>
                      <button
                        type="button"
                        onClick={togglePlayAudio}
                        style={styles.playPauseBtn}
                        title={isPlayingAudio ? 'Pause' : 'Play'}
                      >
                        {isPlayingAudio ? <Pause size={16} color="#FFFFFF" fill="#FFFFFF" /> : <Play size={16} color="#FFFFFF" fill="#FFFFFF" />}
                      </button>
                      <div style={styles.audioInfoCol}>
                        <span style={styles.audioClipTitle}>Voice Note Recorded</span>
                        <span style={styles.audioClipDuration}>Duration: {formatAudioTime(recordedAudio.duration || 6)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={deleteRecordedAudio}
                      style={styles.audioDeleteBtn}
                      title="Delete and re-record"
                    >
                      <Trash2 size={16} color="#EF4444" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Dedicated Photo & Video Upload Card (Separate Input) */}
              <div style={styles.mediaCard}>
                <div style={styles.voiceCardHeader}>
                  <div style={{ ...styles.voiceIconCircle, backgroundColor: '#EFF6FF', color: '#1D4ED8' }}>
                    <Camera size={18} color="#1D4ED8" />
                  </div>
                  <div>
                    <h4 style={styles.voiceCardTitle}>Attach Photos & Video of Breakdown</h4>
                    <p style={styles.voiceCardSub}>Upload tyre condition, engine smoke, or warning lights (Max 5)</p>
                  </div>
                </div>

                {/* 1. Direct Phone Camera Snap */}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />

                {/* 2. Direct Phone Video Recording */}
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  capture="environment"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />

                {/* 3. Device Storage / Gallery Picker */}
                <input
                  ref={galleryInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />

                <div style={styles.mediaActionGrid}>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current && photoInputRef.current.click()}
                    disabled={isUploadingMedia || mediaList.length >= 5}
                    style={styles.directCaptureBtn}
                  >
                    <Camera size={15} color="#1D4ED8" />
                    <span>Take Photo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => videoInputRef.current && videoInputRef.current.click()}
                    disabled={isUploadingMedia || mediaList.length >= 5}
                    style={styles.directCaptureBtn}
                  >
                    <Video size={15} color="#DC2626" />
                    <span>Record Video</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => galleryInputRef.current && galleryInputRef.current.click()}
                    disabled={isUploadingMedia || mediaList.length >= 5}
                    style={styles.galleryUploadBtn}
                  >
                    <Upload size={14} color="#475569" />
                    <span>Gallery</span>
                  </button>
                </div>

                <div style={styles.mediaCountRow}>
                  <span style={styles.mediaHelperNote}>Direct phone camera with flashlight & night mode</span>
                  <span style={styles.mediaCountBadge}>{mediaList.length}/5 Attached</span>
                </div>

                {mediaList.length > 0 && (
                  <div style={styles.mediaThumbnailsGrid}>
                    {mediaList.map((item, idx) => (
                      <div key={idx} style={styles.mediaThumbCard}>
                        {item.mediaType === 'image' ? (
                          <img
                            src={item.previewUrl || item.fileUrl}
                            alt={item.fileName}
                            style={styles.mediaThumbImg}
                          />
                        ) : (
                          <div style={styles.mediaThumbVideoPlaceholder}>
                            <Video size={24} color="#1D4ED8" />
                            <span style={styles.videoBadge}>VIDEO</span>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => removeMediaItem(idx)}
                          style={styles.mediaRemoveBtn}
                          title="Remove media"
                        >
                          <X size={12} color="#FFFFFF" />
                        </button>
                        <span style={styles.mediaThumbName} title={item.fileName}>
                          {item.fileName.length > 14 ? item.fileName.substring(0, 12) + '...' : item.fileName}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════════ */}
          {/* STEP 3: VEHICLE & NUMBER PLATE IDENTIFICATION (MANDATORY PHOTO)   */}
          {/* ═════════════════════════════════════════════════════════════════ */}
          {currentStep === 3 && (
            <div style={styles.stepContent}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.sectionHeading}>Vehicle & Number Plate Identification</h3>
                <p style={styles.sectionSub}>
                  Helps your dispatched mechanic spot your exact {vehicleObj.label} at the roadside
                </p>
              </div>

              {/* 1. Vehicle Registration Plate Input (Authentic HSRP Style) */}
              <div style={styles.step3Card}>
                <div style={styles.step3CardHeader}>
                  <span style={styles.step3CardTitle}>Vehicle Number Plate</span>
                  <span style={styles.requiredTag}>REQUIRED</span>
                </div>
                <p style={styles.step3CardDesc}>
                  Enter the registration number exactly as printed on the number plate.
                </p>

                {/* HSRP License Plate Box */}
                <div style={styles.plateContainer}>
                  <div style={styles.plateIndStripe}>
                    <span style={styles.plateIndText}>IND</span>
                    <div style={styles.plateChakraDot} />
                  </div>
                  <input
                    type="text"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                    placeholder="KA 04 MB 1234"
                    maxLength={16}
                    style={styles.plateInput}
                    autoCapitalize="characters"
                  />
                </div>

                {/* Vehicle Model Input */}
                <div style={{ marginTop: '0.85rem' }}>
                  <label style={styles.smallInputLabel}>
                    Vehicle Model / Nickname (Optional):
                  </label>
                  <input
                    type="text"
                    value={vehicleModelName}
                    onChange={(e) => setVehicleModelName(e.target.value)}
                    placeholder={
                      selectedVehicle === 'bike'
                        ? 'e.g. Royal Enfield Classic 350 / Bajaj Pulsar'
                        : selectedVehicle === 'scooter'
                          ? 'e.g. Honda Activa 6G / TVS Jupiter'
                          : selectedVehicle === 'car'
                            ? 'e.g. Maruti Swift / Hyundai i20'
                            : 'e.g. Toyota Fortuner / Mahindra Bolero'
                    }
                    style={styles.modelInput}
                  />
                </div>
              </div>

              {/* 2. Mandatory Vehicle Photo Showing Number Plate */}
              <div style={styles.step3Card}>
                <div style={styles.step3CardHeader}>
                  <span style={styles.step3CardTitle}>Photo Showing Vehicle & Number Plate</span>
                  <span style={styles.requiredTag}>MANDATORY</span>
                </div>

                {/* Guide notice */}
                <div style={styles.photoGuideBox}>
                  <AlertCircle size={18} color="#0F172A" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={styles.photoGuideText}>
                    <strong>Roadside Spotting Rule:</strong> Stand 5–10 feet back and snap a clear photo showing the vehicle with its registration plate readable.
                  </p>
                </div>

                {/* Hidden File Inputs */}
                <input
                  type="file"
                  ref={plateCameraInputRef}
                  accept="image/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handlePlatePhotoUpload(e.target.files[0]);
                    }
                  }}
                />
                <input
                  type="file"
                  ref={plateGalleryInputRef}
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handlePlatePhotoUpload(e.target.files[0]);
                    }
                  }}
                />

                {isUploadingPlatePhoto ? (
                  <div style={styles.uploadingBox}>
                    <div style={styles.spinner} />
                    <span style={styles.uploadingText}>Uploading vehicle identification photo...</span>
                  </div>
                ) : !vehiclePlatePhoto ? (
                  /* Capture Box */
                  <div style={styles.captureBox}>
                    <div style={styles.captureIconCircle}>
                      <Camera size={26} color="#0F172A" />
                    </div>
                    <span style={styles.capturePrompt}>No photo attached yet</span>
                    <span style={styles.captureSubPrompt}>
                      Snap a photo showing your {vehicleObj.label} and registration plate
                    </span>

                    <div style={styles.captureActionRow}>
                      <button
                        type="button"
                        onClick={() => plateCameraInputRef.current?.click()}
                        style={styles.cameraActionBtn}
                      >
                        <Camera size={16} color="#FFFFFF" />
                        <span>Open Camera</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => plateGalleryInputRef.current?.click()}
                        style={styles.galleryActionBtn}
                      >
                        <Upload size={16} color="#0F172A" />
                        <span>Upload File</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Photo Preview Box */
                  <div style={styles.photoPreviewCard}>
                    <div style={styles.previewImageWrap}>
                      <SecureImage
                        src={vehiclePlatePhoto.previewUrl || vehiclePlatePhoto.fileUrl}
                        alt="Vehicle with number plate"
                        style={styles.previewImage}
                        fallback={
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', backgroundColor: '#F1F5F9', color: '#64748B', fontSize: '0.8rem' }}>
                            Photo preview unavailable
                          </div>
                        }
                      />
                      <div style={styles.verifiedPhotoBadge}>
                        <CheckCircle2 size={12} color="#16A34A" />
                        <span>Plate Photo Attached</span>
                      </div>
                    </div>

                    <div style={styles.previewFooter}>
                      <div>
                        <p style={styles.previewFileName}>{vehiclePlatePhoto.fileName || 'vehicle_plate_photo.jpg'}</p>
                        <p style={styles.previewPlateConfirm}>
                          Plate: <strong>{vehicleNumber || 'Unspecified'}</strong>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => plateCameraInputRef.current?.click()}
                        style={styles.retakeBtn}
                        title="Retake vehicle photo"
                      >
                        <RotateCcw size={14} color="#0F172A" />
                        <span>Retake</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* ─── 4. STICKY BOTTOM ACTION TRAY ──────────────────────────────── */}
        <div style={styles.bottomTray}>
          <div style={styles.totalPreviewBlock}>
            <span style={styles.totalPreviewLabel}>EST. TOTAL</span>
            <span style={styles.totalPreviewAmount}>₹{total}</span>
          </div>

          <button
            onClick={handleNext}
            style={{
              ...styles.nextButton,
              backgroundColor: (currentStep === 3 && (!vehicleNumber.trim() || !vehiclePlatePhoto)) ? '#475569' : '#0F172A',
            }}
          >
            <span>
              {currentStep === 1 
                ? 'Next: Select Problem' 
                : currentStep === 2 
                  ? 'Next: Vehicle & Plate' 
                  : 'Proceed to Confirmation'}
            </span>
            <ChevronRight size={18} />
          </button>
        </div>

      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES: MOBILE APP / PWA VIEWPORT STANDARD (MAX-WIDTH 480PX)
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  appContainer: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'var(--font-body)',
  },
  screenWrapper: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    minHeight: 'calc(100vh - 62px)',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
  },
  // Top App Bar
  topAppBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 16px',
    borderBottom: '1px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  backBtn: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  stepTitleCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  stepBadge: {
    fontSize: '11px',
    fontWeight: 800,
    color: '#1D4ED8',
    backgroundColor: '#EFF6FF',
    padding: '2px 8px',
    borderRadius: '9999px',
    letterSpacing: '0.02em',
  },
  stepTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '15px',
    fontWeight: 800,
    color: '#0F172A',
    margin: '3px 0 0',
  },
  // Progress tracker
  progressContainer: {
    padding: '12px 24px',
    backgroundColor: '#F8FAFC',
    borderBottom: '1px solid #E2E8F0',
    position: 'relative',
  },
  progressTrack: {
    position: 'absolute',
    top: '24px',
    left: '60px',
    right: '60px',
    height: '2px',
    backgroundColor: '#E2E8F0',
    zIndex: 1,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: 'var(--primary)',
    transition: 'width 0.25s ease',
  },
  stepsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    position: 'relative',
    zIndex: 2,
  },
  stepIndicatorItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
  },
  stepIndicatorCircle: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '11px',
    fontWeight: 700,
    transition: 'all 0.2s ease',
  },
  stepIndicatorLabel: {
    fontSize: '11px',
    color: '#0F172A',
  },
  // Scroll Body
  scrollBody: {
    flex: 1,
    padding: '18px 16px 100px 16px',
    overflowY: 'auto',
  },
  stepContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  sectionHeader: {
    display: 'flex',
    flexDirection: 'column',
  },
  sectionHeading: {
    fontFamily: 'var(--font-heading)',
    fontSize: '16px',
    fontWeight: 800,
    color: '#0F172A',
    margin: 0,
  },
  sectionSub: {
    fontSize: '12px',
    color: '#64748B',
    margin: '3px 0 0',
  },
  // Vehicles Grid
  vehiclesGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
  },
  vehicleCard: {
    padding: '16px 12px',
    borderRadius: '16px',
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
  vehicleIconWrapper: {
    width: '50px',
    height: '50px',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '8px',
    border: '1px solid #E2E8F0',
  },
  vehicleCardName: {
    fontFamily: 'var(--font-heading)',
    fontSize: '14px',
    fontWeight: 700,
    color: '#0F172A',
  },
  vehicleCardSub: {
    fontSize: '11px',
    color: '#64748B',
    marginTop: '2px',
  },
  trustBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    backgroundColor: 'var(--primary-soft)',
    border: '1px solid #BFDBFE',
    borderRadius: '14px',
  },
  trustBannerText: {
    fontSize: '12px',
    color: 'var(--primary)',
    fontWeight: '600',
    margin: 0,
    lineHeight: 1.4,
  },
  // Problems Grid
  problemsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
  },
  problemCard: {
    padding: '12px',
    borderRadius: '14px',
    border: '2px solid #E2E8F0',
    backgroundColor: '#FFFFFF',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  problemCardActive: {
    borderColor: 'var(--primary)',
    backgroundColor: 'var(--primary-soft)',
    boxShadow: '0 0 0 1px var(--primary)',
  },
  problemCardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  problemIconCircle: {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxCircle: {
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    border: '2px solid #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease',
  },
  problemCardTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
    lineHeight: 1.2,
  },
  problemCardPrice: {
    fontSize: '12px',
    fontWeight: 700,
    color: 'var(--primary)',
  },
  // Details Block
  detailsBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginTop: '4px',
  },
  detailsLabel: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 700,
    color: '#0F172A',
  },
  textareaWrapper: {
    position: 'relative',
    display: 'flex',
  },
  detailsTextarea: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '12px',
    border: '1px solid #CBD5E1',
    fontSize: '13px',
    fontFamily: 'var(--font-body)',
    color: '#0F172A',
    resize: 'none',
    boxSizing: 'border-box',
    outline: 'none',
  },
  // Voice Note Card
  voiceCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  voiceCardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  voiceIconCircle: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  voiceCardTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 700,
    color: '#0F172A',
    margin: 0,
  },
  voiceCardSub: {
    fontSize: '11px',
    color: '#64748B',
    margin: '2px 0 0',
  },
  recordStartBtn: {
    width: '100%',
    padding: '11px 16px',
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
    border: '1.5px dashed #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    fontSize: '13px',
    fontWeight: 700,
    color: '#0F172A',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  redDotStatic: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#EF4444',
  },
  recordingLiveBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEE2E2',
    padding: '10px 14px',
    borderRadius: '10px',
    border: '1px solid #FCA5A5',
  },
  recordingLiveIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  redPulseDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: '#DC2626',
    animation: 'pulse 1.2s infinite',
  },
  recordingTimerText: {
    fontSize: '13px',
    fontWeight: 700,
    color: '#991B1B',
  },
  recordStopBtn: {
    backgroundColor: '#DC2626',
    border: 'none',
    color: '#FFFFFF',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
  },
  recordedAudioPreview: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: '10px 12px',
    borderRadius: '10px',
    border: '1px solid #CBD5E1',
  },
  audioPlayerCol: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  playPauseBtn: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary)',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  audioInfoCol: {
    display: 'flex',
    flexDirection: 'column',
  },
  audioClipTitle: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
  },
  audioClipDuration: {
    fontSize: '11px',
    color: '#64748B',
  },
  audioDeleteBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '12px',
    fontWeight: 600,
    color: '#EF4444',
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: '6px',
  },
  // Photos & Video Upload Card
  mediaCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  mediaActionGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr auto',
    gap: '8px',
  },
  directCaptureBtn: {
    padding: '9px 10px',
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
    border: '1.5px solid #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  galleryUploadBtn: {
    padding: '9px 12px',
    borderRadius: '10px',
    backgroundColor: '#F1F5F9',
    border: '1px solid #E2E8F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    fontSize: '12px',
    fontWeight: 600,
    color: '#475569',
    cursor: 'pointer',
  },
  mediaCountRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: '-4px',
  },
  mediaHelperNote: {
    fontSize: '10px',
    color: '#64748B',
  },
  mediaCountBadge: {
    fontSize: '11px',
    fontWeight: 700,
    color: '#64748B',
    backgroundColor: '#E2E8F0',
    padding: '3px 8px',
    borderRadius: '9999px',
  },
  mediaThumbnailsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))',
    gap: '10px',
  },
  mediaThumbCard: {
    position: 'relative',
    borderRadius: '10px',
    border: '1px solid #E2E8F0',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    height: '76px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaThumbImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  mediaThumbVideoPlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    gap: '4px',
  },
  videoBadge: {
    fontSize: '9px',
    fontWeight: 800,
    color: '#1D4ED8',
    letterSpacing: '0.04em',
  },
  mediaRemoveBtn: {
    position: 'absolute',
    top: '3px',
    right: '3px',
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  mediaThumbName: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    fontSize: '9px',
    color: '#FFFFFF',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    padding: '1px 3px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    textAlign: 'center',
  },
  // Location Card
  serviceAddressBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    backgroundColor: '#F8FAFC',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    gap: '10px',
  },
  addressLeftCol: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    minWidth: 0,
    flex: 1,
  },
  addressIconWrap: {
    width: '30px',
    height: '30px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-soft)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  serviceAddressLabel: {
    fontSize: '10px',
    fontWeight: 800,
    color: '#64748B',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  serviceAddressText: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
    margin: '2px 0 0',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  serviceLandmarkText: {
    fontSize: '11px',
    color: 'var(--primary)',
    fontWeight: 600,
    display: 'block',
  },
  changeAddressBtn: {
    padding: '5px 10px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    fontSize: '11px',
    fontWeight: 700,
    color: '#0F172A',
    cursor: 'pointer',
    flexShrink: 0,
  },
  // Sticky Bottom Bar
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
    boxShadow: '0 -4px 12px rgba(15, 23, 42, 0.08)',
    zIndex: 50,
  },
  totalPreviewBlock: {
    display: 'flex',
    flexDirection: 'column',
  },
  totalPreviewLabel: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#64748B',
    letterSpacing: '0.04em',
  },
  totalPreviewAmount: {
    fontFamily: 'var(--font-heading)',
    fontSize: '18px',
    fontWeight: 800,
    color: '#0F172A',
  },
  nextButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    padding: '12px 20px',
    borderRadius: '12px',
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
    border: 'none',
    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)',
    transition: 'all 0.15s ease',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // STEP 3: VEHICLE & NUMBER PLATE IDENTIFICATION STYLES
  // ═══════════════════════════════════════════════════════════════════════════
  step3Card: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '16px',
    padding: '16px',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
    marginBottom: '14px',
  },
  step3CardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '4px',
  },
  step3CardTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '14px',
    fontWeight: 800,
    color: '#0F172A',
  },
  requiredTag: {
    fontSize: '10px',
    fontWeight: 800,
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    border: '1px solid #CBD5E1',
    padding: '2px 8px',
    borderRadius: '4px',
    letterSpacing: '0.04em',
  },
  step3CardDesc: {
    fontSize: '12px',
    color: '#64748B',
    margin: '0 0 12px 0',
    lineHeight: 1.4,
  },
  // Authentic HSRP Plate UI
  plateContainer: {
    display: 'flex',
    alignItems: 'stretch',
    backgroundColor: '#FFFFFF',
    border: '2px solid #0F172A',
    borderRadius: '10px',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
  },
  plateIndStripe: {
    width: '32px',
    backgroundColor: '#1D4ED8',
    color: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '3px',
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
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    border: '1px solid #FFFFFF',
  },
  plateInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    padding: '12px 14px',
    fontFamily: 'monospace, var(--font-heading)',
    fontSize: '17px',
    fontWeight: 800,
    color: '#0F172A',
    letterSpacing: '2px',
    backgroundColor: '#FFFFFF',
    textTransform: 'uppercase',
  },
  smallInputLabel: {
    display: 'block',
    fontSize: '11px',
    fontWeight: 700,
    color: '#475569',
    marginBottom: '4px',
  },
  modelInput: {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    fontSize: '13px',
    color: '#0F172A',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'var(--font-body)',
  },
  // Guide notice box
  photoGuideBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    padding: '10px 12px',
    backgroundColor: '#F8FAFC',
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    marginBottom: '14px',
  },
  photoGuideText: {
    fontSize: '12px',
    color: '#334155',
    margin: 0,
    lineHeight: 1.45,
  },
  // Capture box
  captureBox: {
    border: '2px dashed #CBD5E1',
    borderRadius: '14px',
    backgroundColor: '#F8FAFC',
    padding: '24px 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  captureIconCircle: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '10px',
  },
  capturePrompt: {
    fontSize: '14px',
    fontWeight: 800,
    color: '#0F172A',
    marginBottom: '2px',
  },
  captureSubPrompt: {
    fontSize: '12px',
    color: '#64748B',
    maxWidth: '280px',
    marginBottom: '16px',
    lineHeight: 1.35,
  },
  captureActionRow: {
    display: 'flex',
    gap: '10px',
    width: '100%',
    maxWidth: '320px',
  },
  cameraActionBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '10px',
    padding: '10px 14px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.1)',
  },
  galleryActionBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    border: '1px solid #CBD5E1',
    borderRadius: '10px',
    padding: '10px 14px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
  },
  // Uploading state
  uploadingBox: {
    padding: '30px 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    backgroundColor: '#F8FAFC',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
  },
  spinner: {
    width: '28px',
    height: '28px',
    border: '3px solid #E2E8F0',
    borderTopColor: '#0F172A',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  uploadingText: {
    fontSize: '13px',
    fontWeight: 700,
    color: '#0F172A',
  },
  // Preview Card
  photoPreviewCard: {
    border: '1px solid #E2E8F0',
    borderRadius: '14px',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  previewImageWrap: {
    position: 'relative',
    width: '100%',
    height: '220px',
    backgroundColor: '#0F172A',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  verifiedPhotoBadge: {
    position: 'absolute',
    top: '10px',
    left: '10px',
    backgroundColor: '#DCFCE7',
    color: '#16A34A',
    border: '1px solid #BBF7D0',
    borderRadius: '6px',
    padding: '3px 8px',
    fontSize: '11px',
    fontWeight: 800,
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
  },
  previewFooter: {
    padding: '12px 14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderTop: '1px solid #E2E8F0',
  },
  previewFileName: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#0F172A',
    margin: '0 0 2px 0',
  },
  previewPlateConfirm: {
    fontSize: '11px',
    color: '#64748B',
    margin: 0,
  },
  retakeBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 10px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    fontSize: '11px',
    fontWeight: 700,
    color: '#0F172A',
    cursor: 'pointer',
  },
};
