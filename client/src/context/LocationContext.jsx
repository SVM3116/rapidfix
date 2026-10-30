/**
 * ============================================================================
 * FILE: client/src/context/LocationContext.jsx
 * ============================================================================
 * 
 * GLOBAL GEOLOCATION & ZOMATO-STYLE ADDRESS SELECTOR CONTEXT
 * 
 * Provides unified, synchronized location state across the entire application:
 * - Customer Dashboard & Breakdown Issue Picker
 * - Roadside Emergency Dispatch (/request/confirm)
 * - Saved Addresses (Home, Office, Frequent spots) with live radial distances
 * - 3-Screen Modal controls (Permission prompt, Autocomplete drawer, Pin adjuster)
 * ============================================================================
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  getDeviceCoordinates, 
  reverseGeocode, 
  calculateDistanceKm 
} from '../services/locationService';
import { authAPI } from '../services/api';
import { useAuth } from './AuthContext';

const LocationContext = createContext(null);

export const LocationProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();

  // Active breakdown coordinate state
  const [coordinates, setCoordinates] = useState(null); // { latitude, longitude, accuracy }
  const [formattedAddress, setFormattedAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [provider, setProvider] = useState('google');

  // Loading & Error states
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);

  // Saved Addresses from MongoDB
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  // Modal display state
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [locationModalScreen, setLocationModalScreen] = useState(1); // 1 = Prompt, 2 = Search Drawer, 3 = Map Pin

  // Hydrate from localStorage on boot
  useEffect(() => {
    try {
      const cached = localStorage.getItem('rapidfix_customer_location');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.coordinates?.latitude && parsed.coordinates?.longitude) {
          setCoordinates(parsed.coordinates);
          setFormattedAddress(parsed.formattedAddress || '');
          setLandmark(parsed.landmark || '');
          setCity(parsed.city || '');
          setProvider(parsed.provider || 'google');
        }
      }
    } catch (err) {
      console.warn('[LocationContext] Error parsing cached location:', err);
    }
  }, []);

  // Fetch saved addresses when user is authenticated
  const fetchSavedAddresses = useCallback(async () => {
    if (!isAuthenticated || user?.role === 'mechanic') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    setLoadingAddresses(true);
    try {
      const res = await authAPI.getSavedAddresses();
      if (res.success && Array.isArray(res.addresses)) {
        setSavedAddresses(res.addresses);
      }
    } catch (err) {
      console.warn('[LocationContext] Could not fetch saved addresses:', err);
    } finally {
      setLoadingAddresses(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    fetchSavedAddresses();
  }, [fetchSavedAddresses]);

  // Save state to localStorage whenever coordinates or address change
  const persistLocation = (newCoords, newAddr, newLandmark, newCity, prov) => {
    try {
      const payload = {
        coordinates: newCoords,
        formattedAddress: newAddr,
        landmark: newLandmark,
        city: newCity,
        provider: prov,
        timestamp: Date.now(),
      };
      localStorage.setItem('rapidfix_customer_location', JSON.stringify(payload));
    } catch (err) {
      console.warn('[LocationContext] Failed to persist location to storage:', err);
    }
  };

  /**
   * Primary action: Request high-accuracy GPS from device and reverse-geocode address.
   */
  const requestDeviceLocation = async () => {
    setIsLocating(true);
    setLocationError(null);

    try {
      const coords = await getDeviceCoordinates();
      setCoordinates(coords);

      const geo = await reverseGeocode(coords.latitude, coords.longitude);
      setFormattedAddress(geo.formattedAddress);
      setLandmark(geo.landmark || '');
      setCity(geo.city || '');
      setProvider(geo.provider || 'google');

      persistLocation(coords, geo.formattedAddress, geo.landmark || '', geo.city || '', geo.provider || 'google');
      return { success: true, coordinates: coords, address: geo.formattedAddress };
    } catch (err) {
      console.error('[LocationContext] Device location request failed:', err);
      setLocationError(err.message || 'Unable to access your current location.');
      return { success: false, message: err.message };
    } finally {
      setIsLocating(false);
    }
  };

  /**
   * Set custom location from autocomplete search or map pin drop.
   */
  const setCustomLocation = async (lat, lng, addressOverride = null, landmarkOverride = null) => {
    setIsLocating(true);
    setLocationError(null);

    try {
      const coords = { latitude: Number(lat), longitude: Number(lng), accuracy: 10 };
      setCoordinates(coords);

      let finalAddress = addressOverride;
      let finalLandmark = landmarkOverride;
      let finalCity = '';
      let finalProvider = 'google';

      if (!finalAddress) {
        const geo = await reverseGeocode(lat, lng);
        finalAddress = geo.formattedAddress;
        finalLandmark = landmarkOverride ?? geo.landmark;
        finalCity = geo.city;
        finalProvider = geo.provider;
      }

      setFormattedAddress(finalAddress);
      setLandmark(finalLandmark || '');
      setCity(finalCity || '');
      setProvider(finalProvider);

      persistLocation(coords, finalAddress, finalLandmark || '', finalCity || '', finalProvider);
      return { success: true, coordinates: coords, address: finalAddress };
    } catch (err) {
      console.error('[LocationContext] Setting custom location failed:', err);
      setLocationError(err.message);
      return { success: false, message: err.message };
    } finally {
      setIsLocating(false);
    }
  };

  /**
   * Add a new saved address to MongoDB.
   */
  const addAddress = async (label, address, landmarkText, coords) => {
    try {
      const res = await authAPI.addSavedAddress({
        label,
        address,
        landmark: landmarkText,
        coordinates: coords,
      });
      if (res.success && Array.isArray(res.addresses)) {
        setSavedAddresses(res.addresses);
        return { success: true };
      }
      return { success: false, message: res.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || err.message };
    }
  };

  /**
   * Delete a saved address from MongoDB.
   */
  const removeAddress = async (addressId) => {
    try {
      const res = await authAPI.deleteSavedAddress(addressId);
      if (res.success && Array.isArray(res.addresses)) {
        setSavedAddresses(res.addresses);
        return { success: true };
      }
      return { success: false, message: res.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || err.message };
    }
  };

  /**
   * Open the location modal on a specific screen (1 = Permission, 2 = Search/Saved, 3 = Map Pin)
   */
  const openLocationModal = (screen = 1) => {
    setLocationModalScreen(screen);
    setIsLocationModalOpen(true);
  };

  const closeLocationModal = () => {
    setIsLocationModalOpen(false);
  };

  /**
   * Computes distance from current location to any target coordinates.
   */
  const getDistanceFromCurrent = (targetLat, targetLng) => {
    if (!coordinates?.latitude || !coordinates?.longitude) return null;
    return calculateDistanceKm(
      coordinates.latitude,
      coordinates.longitude,
      targetLat,
      targetLng
    );
  };

  const value = {
    coordinates,
    formattedAddress,
    landmark,
    setLandmark,
    city,
    provider,
    isLocating,
    locationError,
    savedAddresses,
    loadingAddresses,
    isLocationModalOpen,
    locationModalScreen,
    setLocationModalScreen,
    openLocationModal,
    closeLocationModal,
    requestDeviceLocation,
    setCustomLocation,
    addAddress,
    removeAddress,
    getDistanceFromCurrent,
    fetchSavedAddresses,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('FATAL: useLocation() was called outside of an <LocationProvider>.');
  }
  return context;
};

export default LocationContext;
