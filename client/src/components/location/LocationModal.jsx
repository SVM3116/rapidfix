/**
 * ============================================================================
 * FILE: client/src/components/location/LocationModal.jsx
 * ============================================================================
 * 
 * ZOMATO / UBER-STYLE 3-STATE DUAL-ENGINE LOCATION SELECTOR MODAL
 * 
 * DESIGN: EXACT MATCH WITH RAPIDFIX LOGIN & MASTER DESIGN SYSTEM
 * Uses atomic <Button />, <Input />, and <Badge /> components.
 * ============================================================================
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, 
  Navigation, 
  Search, 
  X, 
  Home, 
  Briefcase, 
  Compass, 
  ChevronRight, 
  Check, 
  Plus, 
  Trash2,
  Milestone,
  ArrowLeft,
  Sparkles,
  Clock
} from 'lucide-react';
import { useLocation } from '../../context/LocationContext';
import { 
  searchPlacesAutocomplete, 
  resolvePlaceCoordinates, 
  reverseGeocode, 
  loadGoogleMaps 
} from '../../services/locationService';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

export default function LocationModal() {
  const {
    coordinates,
    formattedAddress,
    landmark,
    setLandmark,
    isLocationModalOpen,
    closeLocationModal,
    locationModalScreen,
    setLocationModalScreen,
    requestDeviceLocation,
    setCustomLocation,
    savedAddresses,
    addAddress,
    removeAddress,
    getDistanceFromCurrent,
  } = useLocation();

  // Screen State: 1 | 2 | 3
  const [screen, setScreen] = useState(locationModalScreen || 1);

  // Search autocomplete state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Interactive Map Pin state (Screen 3)
  const [pinCoords, setPinCoords] = useState(coordinates || { latitude: 12.9716, longitude: 77.5946 });
  const [pinAddress, setPinAddress] = useState(formattedAddress || 'Locating...');
  const [pinLandmark, setPinLandmark] = useState(landmark || '');
  const [isPinGeocoding, setIsPinGeocoding] = useState(false);
  const [saveAsType, setSaveAsType] = useState(''); // 'Home', 'Office', 'Other', ''

  // Google Maps DOM container ref
  const mapContainerRef = useRef(null);
  const googleMapInstanceRef = useRef(null);
  const geocodeTimerRef = useRef(null);

  // Sync internal screen state with context
  useEffect(() => {
    if (locationModalScreen) setScreen(locationModalScreen);
  }, [locationModalScreen]);

  // Keep pin coordinates updated from current active location if opening
  useEffect(() => {
    if (coordinates && coordinates.latitude && coordinates.longitude) {
      setPinCoords(coordinates);
      setPinAddress(formattedAddress || 'Selected Location');
      setPinLandmark(landmark || '');
    }
  }, [coordinates, formattedAddress, landmark, isLocationModalOpen]);

  // Debounced search autocomplete
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchPlacesAutocomplete(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Initialize Google Map on Screen 3
  useEffect(() => {
    if (screen !== 3 || !isLocationModalOpen || !mapContainerRef.current) return;

    let isMounted = true;

    loadGoogleMaps()
      .then((maps) => {
        if (!isMounted || !mapContainerRef.current) return;

        const initialLat = pinCoords.latitude || 12.9716;
        const initialLng = pinCoords.longitude || 77.5946;

        const mapOptions = {
          center: { lat: initialLat, lng: initialLng },
          zoom: 16,
          disableDefaultUI: false,
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
          gestureHandling: 'greedy',
        };

        const map = new maps.Map(mapContainerRef.current, mapOptions);
        googleMapInstanceRef.current = map;

        map.addListener('idle', () => {
          const center = map.getCenter();
          const newLat = center.lat();
          const newLng = center.lng();

          setPinCoords({ latitude: newLat, longitude: newLng });

          clearTimeout(geocodeTimerRef.current);
          setIsPinGeocoding(true);
          geocodeTimerRef.current = setTimeout(async () => {
            try {
              const res = await reverseGeocode(newLat, newLng);
              setPinAddress(res.formattedAddress);
              if (res.landmark && !pinLandmark) {
                setPinLandmark(res.landmark);
              }
            } catch (err) {
              console.warn('Geocoding pin drag failed:', err);
            } finally {
              setIsPinGeocoding(false);
            }
          }, 400);
        });
      })
      .catch((err) => {
        console.warn('Could not initialize Google Map for pin adjuster:', err);
      });

    return () => {
      isMounted = false;
      clearTimeout(geocodeTimerRef.current);
    };
  }, [screen, isLocationModalOpen]);

  if (!isLocationModalOpen) return null;

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleEnableLocation = async () => {
    const res = await requestDeviceLocation();
    if (res.success) {
      setPinCoords(res.coordinates);
      setPinAddress(res.address);
      setScreen(3);
    } else {
      setScreen(2);
    }
  };

  const handleSelectPrediction = async (item) => {
    try {
      setIsSearching(true);
      const res = await resolvePlaceCoordinates(item);
      setPinCoords({ latitude: res.latitude, longitude: res.longitude });
      setPinAddress(res.formattedAddress);
      setIsSearching(false);
      setScreen(3);
    } catch (err) {
      console.error('Place resolve error:', err);
      setIsSearching(false);
    }
  };

  const handleSelectSavedAddress = async (saved) => {
    const lng = saved.coordinates?.coordinates?.[0] || 0;
    const lat = saved.coordinates?.coordinates?.[1] || 0;
    setCustomLocation(lat, lng, saved.address, saved.landmark);
    closeLocationModal();
  };

  const handleConfirmPinLocation = async () => {
    await setCustomLocation(
      pinCoords.latitude,
      pinCoords.longitude,
      pinAddress,
      pinLandmark
    );

    if (saveAsType) {
      await addAddress(
        saveAsType,
        pinAddress,
        pinLandmark,
        [pinCoords.longitude, pinCoords.latitude]
      );
    }

    closeLocationModal();
  };

  return (
    <div className="rf-modal-overlay">
      <div 
        className={`rf-modal-card ${screen === 3 ? 'rf-modal-card-lg' : ''}`}
        role="dialog"
        style={styles.modalCard}
      >
        {/* ========================================================================= */}
        {/* SCREEN 1: LOCATION PERMISSION PROMPT                                      */}
        {/* ========================================================================= */}
        {screen === 1 && (
          <div style={styles.screen1Wrapper}>
            <button
              onClick={closeLocationModal}
              style={styles.modalCloseBtn}
              aria-label="Close"
            >
              <X size={18} color="var(--slate-500)" />
            </button>

            {/* Sonar Beacon Visual in Roadside Amber */}
            <div style={styles.beaconOuter}>
              <div style={styles.beaconPulse} />
              <div style={styles.beaconCore}>
                <Navigation size={28} color="#FFFFFF" style={{ transform: 'rotate(-45deg)' }} />
              </div>
            </div>

            <div>
              <Badge variant="warning" size="sm" icon={Compass}>
                Emergency Dispatch Precision
              </Badge>
              <h3 style={styles.screen1Title}>
                Where is your breakdown located?
              </h3>
              <p style={styles.screen1Desc}>
                RapidFix locates verified mechanics near your breakdown spot and guides emergency flatbeds to your exact highway position.
              </p>
            </div>

            <div style={styles.screen1ActionGroup}>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                icon={Compass}
                onClick={handleEnableLocation}
              >
                Enable Device Location (Fastest)
              </Button>

              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => setScreen(2)}
              >
                Enter Location Manually
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 2: SELECT LOCATION BOTTOM SHEET / DRAWER                           */}
        {/* ========================================================================= */}
        {screen === 2 && (
          <div style={styles.screen2Wrapper}>
            {/* Header */}
            <div style={styles.screen2Header}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => setScreen(1)}
                  style={styles.iconNavBtn}
                >
                  <ArrowLeft size={18} color="var(--slate-700)" />
                </button>
                <h3 style={styles.screen2Title}>Select Breakdown Location</h3>
              </div>
              <button
                onClick={closeLocationModal}
                style={styles.iconNavBtn}
              >
                <X size={18} color="var(--slate-500)" />
              </button>
            </div>

            {/* Live Autocomplete Search Input */}
            <div style={styles.searchBarContainer}>
              <div style={styles.searchInputWrapper}>
                <Search size={18} color="var(--slate-400)" style={{ position: 'absolute', left: '14px' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search area, highway, toll plaza, petrol bunk..."
                  autoFocus
                  style={styles.searchInput}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    style={styles.searchClearBtn}
                  >
                    <X size={16} color="var(--slate-400)" />
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Results & Saved Addresses List */}
            <div style={styles.screen2ScrollArea}>
              {/* Autocomplete Predictions */}
              {isSearching && (
                <div style={styles.loadingSearchRow}>
                  <span>Searching Google Places across India...</span>
                </div>
              )}

              {searchResults.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={styles.sectionHeaderSmall}>
                    Search Results
                  </span>
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleSelectPrediction(item)}
                      style={styles.predictionRow}
                    >
                      <div style={styles.pinIconCircle}>
                        <MapPin size={16} color="var(--primary-600)" />
                      </div>
                      <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                        <p style={styles.predictionMainText}>
                          {item.mainText}
                        </p>
                        <p style={styles.predictionSecText}>
                          {item.secondaryText}
                        </p>
                      </div>
                      <ChevronRight size={16} color="var(--slate-400)" />
                    </button>
                  ))}
                </div>
              )}

              {/* [Use Current Location] Action Tile with Radar in Warm Amber */}
              <div
                onClick={handleEnableLocation}
                style={styles.useCurrentLocTile}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={styles.currentLocIconCircle}>
                    <Navigation size={18} color="#FFFFFF" />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={styles.useCurrentLocTitle}>Use Current Location</span>
                      <span style={styles.pulseDotGreen} />
                    </div>
                    <p style={styles.useCurrentLocSub}>
                      GPS radar pinpoints your roadside position
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} color="var(--primary-600)" />
              </div>

              {/* Saved Addresses Section with Live Radial Distance */}
              <div style={{ marginTop: '10px' }}>
                <div style={styles.savedAddressesHeader}>
                  <span style={styles.sectionHeaderSmall}>
                    Saved Addresses
                  </span>
                  <button
                    onClick={() => setScreen(3)}
                    style={styles.addNewAddrBtn}
                  >
                    <Plus size={14} />
                    <span>Add New</span>
                  </button>
                </div>

                {savedAddresses.length === 0 ? (
                  <div style={styles.emptySavedBox}>
                    <p style={styles.emptySavedText}>
                      No saved places yet. Save your Home, Office, or Frequent Route for 1-tap dispatch.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {savedAddresses.map((saved) => {
                      const lng = saved.coordinates?.coordinates?.[0];
                      const lat = saved.coordinates?.coordinates?.[1];
                      const dist = getDistanceFromCurrent(lat, lng);

                      return (
                        <div
                          key={saved._id}
                          style={styles.savedAddressRow}
                        >
                          <div
                            onClick={() => handleSelectSavedAddress(saved)}
                            style={styles.savedAddressLeft}
                          >
                            <div style={styles.savedIconCircle}>
                              {saved.label?.toLowerCase().includes('home') ? (
                                <Home size={16} color="var(--primary-600)" />
                              ) : saved.label?.toLowerCase().includes('office') ? (
                                <Briefcase size={16} color="var(--primary-600)" />
                              ) : (
                                <MapPin size={16} color="var(--primary-600)" />
                              )}
                            </div>
                            <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={styles.savedLabel}>
                                  {saved.label || 'Saved Location'}
                                </span>
                                {dist !== null && (
                                  <Badge variant="warning" size="sm">
                                    {dist} km away
                                  </Badge>
                                )}
                              </div>
                              <p style={styles.savedAddressLine}>
                                {saved.address}
                              </p>
                              {saved.landmark && (
                                <p style={styles.savedLandmarkLine}>
                                  Landmark: {saved.landmark}
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => removeAddress(saved._id)}
                            style={styles.trashBtn}
                            title="Delete saved address"
                          >
                            <Trash2 size={16} color="var(--slate-400)" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 3: INTERACTIVE MAP PIN ADJUSTER MODAL                             */}
        {/* ========================================================================= */}
        {screen === 3 && (
          <div style={styles.screen3Wrapper}>
            {/* Top Bar */}
            <div style={styles.screen3TopBar}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  onClick={() => setScreen(2)}
                  style={styles.iconNavBtn}
                >
                  <ArrowLeft size={18} color="var(--slate-700)" />
                </button>
                <div>
                  <h3 style={styles.screen3Title}>
                    Pin Breakdown Spot
                  </h3>
                  <p style={styles.screen3Subtitle}>
                    Move map so pin sits directly at your vehicle
                  </p>
                </div>
              </div>
              <button
                onClick={closeLocationModal}
                style={styles.iconNavBtn}
              >
                <X size={18} color="var(--slate-500)" />
              </button>
            </div>

            {/* Interactive Map Canvas Container with Center Crosshair Pin */}
            <div style={styles.mapCanvasWrapper}>
              <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

              {/* Center Crosshair Anchor Pin with Bouncing Badge */}
              <div style={styles.pinOverlay}>
                <div style={styles.pinBubble}>
                  <Sparkles size={12} color="#FBBF24" />
                  <span>Breakdown Spot</span>
                </div>
                <div style={styles.pinCircle}>
                  <MapPin size={22} color="#FFFFFF" />
                </div>
                <div style={styles.pinShadow} />
              </div>

              {/* Re-center / GPS Trigger button */}
              <button
                onClick={handleEnableLocation}
                style={styles.locateMeBtn}
              >
                <Navigation size={14} color="var(--primary-600)" />
                <span>Locate Me</span>
              </button>
            </div>

            {/* Bottom Form Sheet for Address Confirmation & Landmark */}
            <div style={styles.screen3BottomForm}>
              {/* Address Banner */}
              <div style={styles.resolvedAddressBanner}>
                <div style={styles.bannerPinCircle}>
                  <MapPin size={18} color="var(--primary-600)" />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={styles.resolvedAddressText}>
                    {isPinGeocoding ? 'Resolving address from coordinates...' : pinAddress}
                  </p>
                  <p style={styles.resolvedCoordsText}>
                    {pinCoords.latitude?.toFixed(5)}, {pinCoords.longitude?.toFixed(5)}
                  </p>
                </div>
              </div>

              {/* Highway Landmark Input */}
              <div style={styles.landmarkFieldBlock}>
                <label style={styles.landmarkLabel}>
                  Highway Landmark / Mile Marker <span style={{ color: 'var(--slate-400)', fontWeight: '400' }}>(Helps towing trucks)</span>
                </label>
                <div style={styles.landmarkInputWrapper}>
                  <Milestone size={18} color="var(--primary-500)" style={{ position: 'absolute', left: '12px' }} />
                  <input
                    type="text"
                    value={pinLandmark}
                    onChange={(e) => setPinLandmark(e.target.value)}
                    placeholder="e.g. 500m before Nelamangala Toll, Opp HP Petrol Pump, NH48"
                    style={styles.landmarkInput}
                  />
                </div>
              </div>

              {/* Save As Chips */}
              <div style={styles.saveAsRow}>
                <span style={styles.saveAsLabel}>Save as:</span>
                {['Home', 'Office', 'Frequent'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSaveAsType(saveAsType === tag ? '' : tag)}
                    style={{
                      ...styles.saveAsChip,
                      backgroundColor: saveAsType === tag ? 'var(--primary-500)' : 'var(--slate-100)',
                      color: saveAsType === tag ? '#FFFFFF' : 'var(--slate-700)',
                      borderColor: saveAsType === tag ? 'var(--primary-500)' : 'var(--border-subtle)',
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* CTA Button using atomic Button */}
              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={isPinGeocoding}
                icon={Check}
                onClick={handleConfirmPinLocation}
              >
                Confirm Breakdown Location
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 'var(--radius-2xl)',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--shadow-modal)',
    padding: 0,
    overflow: 'hidden',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: '16px',
    right: '16px',
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: 'var(--slate-100)',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  iconNavBtn: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    backgroundColor: 'var(--slate-100)',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  // Screen 1
  screen1Wrapper: {
    padding: '36px 28px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '20px',
  },
  beaconOuter: {
    position: 'relative',
    width: '92px',
    height: '92px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  beaconPulse: {
    position: 'absolute',
    inset: 0,
    borderRadius: '50%',
    backgroundColor: 'rgba(15, 23, 42, 0.12)',
    animation: 'rfPulse 2s infinite',
  },
  beaconCore: {
    position: 'relative',
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.25)',
  },
  screen1Title: {
    fontFamily: 'var(--font-heading)',
    fontSize: '20px',
    fontWeight: 800,
    color: 'var(--slate-900)',
    margin: '10px 0 0',
    letterSpacing: '-0.02em',
  },
  screen1Desc: {
    fontFamily: 'var(--font-body)',
    fontSize: '13px',
    color: 'var(--slate-500)',
    lineHeight: '1.5',
    maxWidth: '360px',
    margin: '8px auto 0',
  },
  screen1ActionGroup: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginTop: '6px',
  },
  // Screen 2
  screen2Wrapper: {
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '80vh',
  },
  screen2Header: {
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screen2Title: {
    fontFamily: 'var(--font-heading)',
    fontSize: '15px',
    fontWeight: 800,
    color: 'var(--slate-900)',
    margin: 0,
  },
  searchBarContainer: {
    padding: '14px 20px',
    backgroundColor: 'var(--slate-50)',
    borderBottom: '1px solid var(--border-subtle)',
  },
  searchInputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  searchInput: {
    width: '100%',
    height: '46px',
    padding: '0 36px 0 40px',
    fontSize: '14px',
    backgroundColor: '#FFFFFF',
    border: '1.5px solid var(--border-subtle)',
    borderRadius: 'var(--radius-lg)',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'var(--font-body)',
    transition: 'all 0.15s ease',
  },
  searchClearBtn: {
    position: 'absolute',
    right: '12px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
  },
  screen2ScrollArea: {
    overflowY: 'auto',
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  loadingSearchRow: {
    padding: '16px',
    textAlign: 'center',
    fontSize: '13px',
    color: 'var(--slate-500)',
  },
  sectionHeaderSmall: {
    fontFamily: 'var(--font-heading)',
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--slate-400)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  predictionRow: {
    width: '100%',
    padding: '12px 14px',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-lg)',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.15s ease',
  },
  pinIconCircle: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-50)',
    border: '1px solid var(--primary-200)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  predictionMainText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 700,
    color: 'var(--slate-900)',
    margin: 0,
  },
  predictionSecText: {
    fontFamily: 'var(--font-body)',
    fontSize: '11px',
    color: 'var(--slate-500)',
    margin: '2px 0 0',
  },
  useCurrentLocTile: {
    padding: '14px 16px',
    backgroundColor: 'var(--primary-50)',
    border: '1px solid var(--primary-200)',
    borderRadius: 'var(--radius-xl)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
  },
  currentLocIconCircle: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: 'var(--primary-500)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  useCurrentLocTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 700,
    color: 'var(--primary-900)',
  },
  pulseDotGreen: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: '#059669',
  },
  useCurrentLocSub: {
    fontFamily: 'var(--font-body)',
    fontSize: '11px',
    color: 'var(--primary-700)',
    margin: '2px 0 0',
  },
  savedAddressesHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '8px',
  },
  addNewAddrBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    background: 'none',
    border: 'none',
    fontFamily: 'var(--font-heading)',
    fontSize: '12px',
    fontWeight: 700,
    color: 'var(--primary-600)',
    cursor: 'pointer',
  },
  emptySavedBox: {
    padding: '20px',
    backgroundColor: 'var(--slate-50)',
    border: '1px dashed var(--slate-300)',
    borderRadius: 'var(--radius-lg)',
    textAlign: 'center',
  },
  emptySavedText: {
    fontSize: '12px',
    color: 'var(--slate-500)',
    margin: 0,
  },
  savedAddressRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-lg)',
  },
  savedAddressLeft: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    flex: 1,
    minWidth: 0,
    cursor: 'pointer',
  },
  savedIconCircle: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-50)',
    border: '1px solid var(--primary-200)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  savedLabel: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 700,
    color: 'var(--slate-900)',
  },
  savedAddressLine: {
    fontFamily: 'var(--font-body)',
    fontSize: '12px',
    color: 'var(--slate-500)',
    margin: '2px 0 0',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  savedLandmarkLine: {
    fontFamily: 'var(--font-body)',
    fontSize: '11px',
    color: 'var(--primary-600)',
    fontWeight: 600,
    margin: '2px 0 0',
  },
  trashBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '6px',
    marginLeft: '6px',
  },
  // Screen 3
  screen3Wrapper: {
    display: 'flex',
    flexDirection: 'column',
    height: '620px',
    maxHeight: '90vh',
  },
  screen3TopBar: {
    padding: '14px 20px',
    borderBottom: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screen3Title: {
    fontFamily: 'var(--font-heading)',
    fontSize: '15px',
    fontWeight: 800,
    color: 'var(--slate-900)',
    margin: 0,
  },
  screen3Subtitle: {
    fontFamily: 'var(--font-body)',
    fontSize: '12px',
    color: 'var(--slate-500)',
    margin: '1px 0 0',
  },
  mapCanvasWrapper: {
    position: 'relative',
    flex: 1,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  pinOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -100%)',
    pointerEvents: 'none',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  pinBubble: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#1E293B',
    color: '#FFFFFF',
    fontSize: '11px',
    fontFamily: 'var(--font-heading)',
    fontWeight: 700,
    padding: '3px 10px',
    borderRadius: 'var(--radius-full)',
    marginBottom: '4px',
    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.25)',
  },
  pinCircle: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary-500)',
    border: '2.5px solid #FFFFFF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.25)',
  },
  pinShadow: {
    width: '14px',
    height: '4px',
    borderRadius: '50%',
    backgroundColor: 'rgba(15, 23, 42, 0.3)',
    marginTop: '2px',
  },
  locateMeBtn: {
    position: 'absolute',
    bottom: '16px',
    right: '16px',
    padding: '8px 14px',
    backgroundColor: '#FFFFFF',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-md)',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontFamily: 'var(--font-heading)',
    fontSize: '12px',
    fontWeight: 700,
    color: 'var(--primary-600)',
    cursor: 'pointer',
  },
  screen3BottomForm: {
    padding: '16px 20px',
    backgroundColor: '#FFFFFF',
    borderTop: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  resolvedAddressBanner: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '10px 14px',
    backgroundColor: 'var(--slate-50)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-lg)',
  },
  bannerPinCircle: {
    width: '28px',
    height: '28px',
    borderRadius: '8px',
    backgroundColor: 'var(--primary-50)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: '2px',
  },
  resolvedAddressText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 700,
    color: 'var(--slate-900)',
    margin: 0,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  resolvedCoordsText: {
    fontFamily: 'monospace',
    fontSize: '11px',
    color: 'var(--slate-400)',
    margin: '2px 0 0',
  },
  landmarkFieldBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  landmarkLabel: {
    fontFamily: 'var(--font-heading)',
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--slate-600)',
    textTransform: 'uppercase',
  },
  landmarkInputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  landmarkInput: {
    width: '100%',
    height: '44px',
    padding: '0 14px 0 38px',
    fontSize: '13px',
    backgroundColor: 'var(--slate-50)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-md)',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'var(--font-body)',
  },
  saveAsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  saveAsLabel: {
    fontFamily: 'var(--font-heading)',
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--slate-500)',
  },
  saveAsChip: {
    padding: '4px 12px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '12px',
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    border: '1px solid',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  }
};
