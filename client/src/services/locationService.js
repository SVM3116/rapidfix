/**
 * ============================================================================
 * FILE: client/src/services/locationService.js
 * ============================================================================
 * 
 * RAPIDFIX DUAL-ENGINE GEOLOCATION & MAPPING SERVICE
 * 
 * ARCHITECTURAL DESIGN:
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ Primary Engine: Google Maps JavaScript API + Places + Geocoder         │
 * │ Secondary Fallback: OpenStreetMap (Nominatim Reverse Geocoder)        │
 * └────────────────────────────────────────────────────────────────────────┘
 * 
 * STRICT MANDATE: ZERO HARDCODING!
 * - API Key is loaded dynamically from import.meta.env.VITE_GOOGLE_MAPS_API_KEY.
 * - Coordinates are obtained from live device GPS (navigator.geolocation)
 *   or interactive map drag pin.
 * - Reverse geocoding resolves genuine addresses across India.
 * ============================================================================
 */

// (Removed unused mechanicAPI import to maintain strict zero-warning hygiene)

let googleMapsPromise = null;

/**
 * Dynamically loads the Google Maps JavaScript API script.
 * Uses loading=async and global callback bootstrap to satisfy Google's loading requirements.
 * Caches the load promise so it is injected only once across concurrent callers.
 */
export const loadGoogleMaps = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window not available'));

  if (window.google && window.google.maps) {
    return Promise.resolve(window.google.maps);
  }

  if (googleMapsPromise) return googleMapsPromise;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return Promise.reject(new Error('Google Maps script unavailable offline'));
  }

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY || import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    console.warn('[LocationService] VITE_GOOGLE_MAPS_KEY / VITE_GOOGLE_MAPS_API_KEY not configured. Falling back to OpenStreetMap & Haversine.');
    return Promise.reject(new Error('Google Maps API key not found'));
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    // Define global callback invoked by Google Maps API once initialized
    window.__rapidfixGoogleMapsLoaded = () => {
      if (window.google && window.google.maps) {
        resolve(window.google.maps);
      } else {
        googleMapsPromise = null;
        reject(new Error('Google Maps script loaded but window.google.maps is undefined'));
      }
    };

    // Check if script element already exists in DOM
    const existingScript = document.getElementById('rapidfix-google-maps-script');
    if (existingScript) {
      if (window.google && window.google.maps) {
        resolve(window.google.maps);
        return;
      }
      existingScript.addEventListener('error', (e) => {
        googleMapsPromise = null;
        reject(e);
      });
      return;
    }

    const script = document.createElement('script');
    script.id = 'rapidfix-google-maps-script';
    script.type = 'text/javascript';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry&loading=async&callback=__rapidfixGoogleMapsLoaded`;
    script.async = true;
    script.defer = true;

    script.onerror = (err) => {
      console.warn('[LocationService] Google Maps script load error (network or quota):', err);
      googleMapsPromise = null; // Reset promise so retry is possible
      reject(err);
    };

    document.head.appendChild(script);
  });

  return googleMapsPromise;
};

/**
 * Obtains high-accuracy device GPS coordinates from the browser navigator.
 * 
 * @param {Object} [options] - Geolocation options
 * @returns {Promise<{latitude: number, longitude: number, accuracy: number}>}
 */
export const getDeviceCoordinates = (options = {}) => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser or device.'));
      return;
    }

    const defaultOptions = {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
      ...options,
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        let msg = 'Failed to obtain device location.';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Location permission was denied. Please allow location access in your browser settings.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = 'Location signal is unavailable. Please check GPS or enter address manually.';
        } else if (error.code === error.TIMEOUT) {
          msg = 'Location request timed out. Please try again or search manually.';
        }
        reject(new Error(msg));
      },
      defaultOptions
    );
  });
};

/**
 * Reverse Geocodes coordinates into a readable road / landmark address.
 * Primary: Google Maps Geocoder API.
 * Fallback: OpenStreetMap Nominatim reverse API.
 * 
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {Promise<{formattedAddress: string, landmark: string, city: string, pincode: string}>}
 */
export const reverseGeocode = async (lat, lng) => {
  if (!lat || !lng) throw new Error('Latitude and longitude required');

  // Attempt Google Maps Geocoding first
  try {
    const maps = await loadGoogleMaps();
    const geocoder = new maps.Geocoder();

    const response = await new Promise((resolve, reject) => {
      geocoder.geocode({ location: { lat: Number(lat), lng: Number(lng) } }, (results, status) => {
        if (status === 'OK' && results && results.length > 0) {
          resolve(results);
        } else {
          reject(new Error(`Google Geocoder status: ${status}`));
        }
      });
    });

    const primaryResult = response[0];
    let city = '';
    let pincode = '';
    let landmark = '';

    for (const comp of primaryResult.address_components) {
      if (comp.types.includes('locality')) city = comp.long_name;
      if (!city && comp.types.includes('administrative_area_level_2')) city = comp.long_name;
      if (comp.types.includes('postal_code')) pincode = comp.long_name;
      if (comp.types.includes('point_of_interest') || comp.types.includes('premise')) landmark = comp.long_name;
    }

    return {
      formattedAddress: primaryResult.formatted_address,
      landmark: landmark || (response[1] ? response[1].formatted_address.split(',')[0] : ''),
      city: city || 'Unknown City',
      pincode: pincode || '',
      provider: 'google',
    };
  } catch (gError) {
    console.warn('[LocationService] Google reverse geocoding failed or unavailable, falling back to OpenStreetMap:', gError.message);
  }

  // OpenStreetMap Nominatim Fallback
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'RapidFix-Roadside-App/1.0',
      },
    });

    if (!res.ok) throw new Error(`Nominatim HTTP error: ${res.status}`);
    const data = await res.json();

    const address = data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const landmark = data.name || data.address?.road || '';
    const city = data.address?.city || data.address?.town || data.address?.county || '';
    const pincode = data.address?.postcode || '';

    return {
      formattedAddress: address,
      landmark: landmark,
      city: city || 'Local Area',
      pincode: pincode,
      provider: 'openstreetmap',
    };
  } catch (osmError) {
    console.error('[LocationService] Both Google and OSM reverse geocoding failed:', osmError);
    return {
      formattedAddress: `Breakdown Spot (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      landmark: '',
      city: 'Roadside Coordinate',
      pincode: '',
      provider: 'fallback',
    };
  }
};

/**
 * Autocomplete address search for bottom sheet search bar.
 * Primary: Google Places AutocompleteService.
 * Fallback: OpenStreetMap Nominatim search API.
 * 
 * @param {string} query - Search term (street, highway, landmark, town)
 * @returns {Promise<Array<{id: string, mainText: string, secondaryText: string, description: string, placeId?: string, lat?: number, lng?: number}>>}
 */
export const searchPlacesAutocomplete = async (query) => {
  if (!query || query.trim().length < 2) return [];

  const cleanQuery = query.trim();

  // Try Google Places Autocomplete
  try {
    const maps = await loadGoogleMaps();
    const autocompleteService = new maps.places.AutocompleteService();

    const predictions = await new Promise((resolve, reject) => {
      autocompleteService.getPlacePredictions(
        {
          input: cleanQuery,
          componentRestrictions: { country: 'in' },
        },
        (results, status) => {
          if (status === maps.places.PlacesServiceStatus.OK && results) {
            resolve(results);
          } else if (status === maps.places.PlacesServiceStatus.ZERO_RESULTS) {
            resolve([]);
          } else {
            reject(new Error(`Places Autocomplete status: ${status}`));
          }
        }
      );
    });

    return predictions.map((item) => ({
      id: item.place_id,
      placeId: item.place_id,
      mainText: item.structured_formatting?.main_text || item.description.split(',')[0],
      secondaryText: item.structured_formatting?.secondary_text || item.description,
      description: item.description,
      provider: 'google',
    }));
  } catch (gError) {
    console.warn('[LocationService] Google Places Autocomplete failed, falling back to OSM:', gError.message);
  }

  // OpenStreetMap Nominatim Search Fallback
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&q=${encodeURIComponent(cleanQuery)}&limit=6`;
    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'RapidFix-Roadside-App/1.0',
      },
    });

    if (!res.ok) throw new Error(`OSM HTTP error: ${res.status}`);
    const results = await res.json();

    return results.map((item, idx) => ({
      id: `osm-${item.place_id || idx}`,
      mainText: item.name || item.display_name.split(',')[0],
      secondaryText: item.display_name,
      description: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      provider: 'openstreetmap',
    }));
  } catch (osmError) {
    console.error('[LocationService] Autocomplete fallback failed:', osmError);
    return [];
  }
};

/**
 * Resolves a selected autocomplete item into exact lat/lng coordinates.
 * 
 * @param {Object} item - Prediction object from searchPlacesAutocomplete
 * @returns {Promise<{latitude: number, longitude: number, formattedAddress: string}>}
 */
export const resolvePlaceCoordinates = async (item) => {
  if (item.lat && item.lng) {
    return {
      latitude: item.lat,
      longitude: item.lng,
      formattedAddress: item.description || item.mainText,
    };
  }

  if (item.placeId) {
    const maps = await loadGoogleMaps();
    const geocoder = new maps.Geocoder();

    return new Promise((resolve, reject) => {
      geocoder.geocode({ placeId: item.placeId }, (results, status) => {
        if (status === 'OK' && results && results[0]) {
          const loc = results[0].geometry.location;
          resolve({
            latitude: loc.lat(),
            longitude: loc.lng(),
            formattedAddress: results[0].formatted_address,
          });
        } else {
          reject(new Error(`Failed to resolve placeId: ${status}`));
        }
      });
    });
  }

  throw new Error('Could not resolve coordinates for the selected place');
};

/**
 * Computes great-circle distance (in kilometers) between two coordinates using the Haversine formula.
 * Used for live radial distance indicators on Saved Addresses.
 */
export const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;

  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // 1 decimal place e.g. 2.4 km
};

/**
 * Normalizes any incoming coordinate format to a standard { lat: number, lng: number } object.
 * Safely handles:
 * - { lat, lng } or { latitude, longitude }
 * - GeoJSON Array: [longitude, latitude] (NOTE: Longitude first!)
 * - Object with GeoJSON coordinates: { coordinates: [lng, lat] }
 *
 * @param {Object|Array} coord
 * @returns {{lat: number, lng: number}|null}
 */
export const normalizeCoordinates = (coord) => {
  if (!coord) return null;

  // GeoJSON coordinate array [longitude, latitude]
  if (Array.isArray(coord) && coord.length >= 2) {
    const lng = Number(coord[0]);
    const lat = Number(coord[1]);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
    return null;
  }

  // Object forms
  if (typeof coord === 'object') {
    // Nested GeoJSON objects (e.g. ServiceRequest.userLocation or Mechanic.currentLocation)
    if (coord.userLocation) {
      const nested = normalizeCoordinates(coord.userLocation);
      if (nested) return nested;
    }
    if (coord.location) {
      const nested = normalizeCoordinates(coord.location);
      if (nested) return nested;
    }
    if (coord.currentLocation) {
      const nested = normalizeCoordinates(coord.currentLocation);
      if (nested) return nested;
    }
    if (coord.userCoordinates) {
      const nested = normalizeCoordinates(coord.userCoordinates);
      if (nested) return nested;
    }

    if (Array.isArray(coord.coordinates) && coord.coordinates.length >= 2) {
      const lng = Number(coord.coordinates[0]);
      const lat = Number(coord.coordinates[1]);
      if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat, lng };
      }
    }

    const lat = Number(coord.lat ?? coord.latitude);
    const lng = Number(coord.lng ?? coord.longitude);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
  }

  return null;
};

/**
 * Decodes Google Maps encoded polyline string into an array of {lat, lng} coordinates.
 * Compatible with modern Google Routes API v2 polyline output.
 *
 * @param {string} encoded - Encoded polyline string
 * @returns {Array<{lat: number, lng: number}>}
 */
export const decodePolyline = (encoded) => {
  if (!encoded || typeof encoded !== 'string') return [];
  const points = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lng += dlng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
};

/**
 * Modern Google Routes API v2 engine:
 * Fetches real driving navigation road route, road distance, duration, and encoded polyline.
 * Primary routing service replacing legacy Directions API.
 *
 * @param {Object|Array} origin - Origin coordinates
 * @param {Object|Array} destination - Destination coordinates
 * @returns {Promise<{durationMinutes: number, durationText: string, distanceKm: number, distanceText: string, routeSummary: string, encodedPolyline: string, points: Array<{lat: number, lng: number}>, provider: string, isTrafficAware: boolean}|null>}
 */
export const fetchRoutesApiRoadPath = async (origin, destination) => {
  const normOrigin = normalizeCoordinates(origin);
  const normDest = normalizeCoordinates(destination);
  if (!normOrigin || !normDest) return null;

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY || import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.description,routes.polyline.encodedPolyline',
      },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: Number(normOrigin.lat), longitude: Number(normOrigin.lng) } } },
        destination: { location: { latLng: { latitude: Number(normDest.lat), longitude: Number(normDest.lng) } } },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE',
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.routes && data.routes.length > 0) {
        const primaryRoute = data.routes[0];
        const durationSeconds = parseInt(primaryRoute.duration?.replace('s', '') || '60', 10);
        const durationMinutes = Math.max(1, Math.round(durationSeconds / 60));
        const distanceMeters = primaryRoute.distanceMeters || 100;
        const distanceKm = Math.round((distanceMeters / 1000) * 10) / 10;
        const encodedPolyline = primaryRoute.polyline?.encodedPolyline || '';
        const points = decodePolyline(encodedPolyline);

        return {
          durationMinutes,
          durationText: `${durationMinutes} mins`,
          distanceKm,
          distanceText: `${distanceKm} km`,
          routeSummary: primaryRoute.description || 'Fastest driving route (live traffic)',
          encodedPolyline,
          points,
          provider: 'google_routes_v2',
          isTrafficAware: true,
        };
      }
    }
  } catch (err) {
    console.warn('[locationService] Routes API v2 fetch error:', err?.message || err);
  }
  return null;
};

/**
 * Calculates genuine road-route driving ETA and distance between origin (mechanic)
 * and destination (customer breakdown spot).
 *
 * Architecture:
 * 1. Primary: Client-side Google Routes API v2 (modern traffic-aware road route engine).
 * 2. Secondary: Client-side Google Maps DirectionsService (legacy fallback).
 * 3. Final Fallback: Straight-line Haversine calculation with city speed estimation (~30 km/h).
 *
 * @param {Object|Array} origin - Mechanic location
 * @param {Object|Array} destination - Customer breakdown location
 * @returns {Promise<{durationMinutes: number, durationText: string, distanceKm: number, distanceText: string, routeSummary: string, provider: string, isTrafficAware: boolean}|null>}
 */
export const getDrivingRouteEta = async (origin, destination) => {
  const normOrigin = normalizeCoordinates(origin);
  const normDest = normalizeCoordinates(destination);

  if (!normOrigin || !normDest) {
    return null;
  }

  // Identical point check (< 10 meters)
  if (
    Math.abs(normOrigin.lat - normDest.lat) < 0.0001 &&
    Math.abs(normOrigin.lng - normDest.lng) < 0.0001
  ) {
    return {
      durationMinutes: 1,
      durationText: '1 min',
      distanceKm: 0.1,
      distanceText: '0.1 km',
      routeSummary: 'Arrived at destination spot',
      provider: 'direct',
      isTrafficAware: false,
    };
  }

  // 1. Primary Engine: Modern Google Routes API v2
  const modernRoute = await fetchRoutesApiRoadPath(normOrigin, normDest);
  if (modernRoute) {
    return modernRoute;
  }

  // 2. Secondary Engine: Legacy DirectionsService fallback
  try {
    const maps = await loadGoogleMaps();
    if (maps && maps.DirectionsService) {
      const directionsService = new maps.DirectionsService();

      // Configure route request with real-time driving departure time
      const routeRequest = {
        origin: { lat: normOrigin.lat, lng: normOrigin.lng },
        destination: { lat: normDest.lat, lng: normDest.lng },
        travelMode: maps.TravelMode.DRIVING,
        drivingOptions: {
          departureTime: new Date(),
          trafficModel: maps.TrafficModel?.BEST_GUESS || 'bestguess',
        },
      };

      let clientResult = null;
      try {
        clientResult = await new Promise((resolve, reject) => {
          directionsService.route(routeRequest, (result, status) => {
            if (status === maps.DirectionsStatus.OK && result && result.routes?.length > 0) {
              resolve(result);
            } else {
              reject(new Error(`DirectionsService status: ${status}`));
            }
          });
        });
      } catch (trafficErr) {
        // Safe fallback retry without drivingOptions in case traffic model is unavailable on this key/region
        clientResult = await new Promise((resolve, reject) => {
          directionsService.route(
            {
              origin: { lat: normOrigin.lat, lng: normOrigin.lng },
              destination: { lat: normDest.lat, lng: normDest.lng },
              travelMode: maps.TravelMode.DRIVING,
            },
            (result, status) => {
              if (status === maps.DirectionsStatus.OK && result && result.routes?.length > 0) {
                resolve(result);
              } else {
                reject(new Error(`DirectionsService fallback status: ${status}`));
              }
            }
          );
        });
      }

      const leg = clientResult?.routes?.[0]?.legs?.[0];
      if (leg) {
        // Truthful traffic awareness check: duration_in_traffic is only provided if live traffic was factored
        const durationObj = leg.duration_in_traffic || leg.duration;
        const isTrafficAware = Boolean(leg.duration_in_traffic && typeof leg.duration_in_traffic.value === 'number');
        const durationSec = durationObj?.value || leg.duration?.value || 60;
        const durationMinutes = Math.max(1, Math.round(durationSec / 60));
        const distanceMeters = leg.distance?.value || 100;
        const distanceKm = Math.round((distanceMeters / 1000) * 10) / 10;

        const summarySuffix = isTrafficAware ? 'Live traffic' : 'Standard route';
        const routeSummary = clientResult.routes[0]?.summary
          ? `Via ${clientResult.routes[0].summary} (${summarySuffix})`
          : `Driving route (${summarySuffix})`;

        return {
          durationMinutes,
          durationText: durationObj?.text || leg.duration?.text || `${durationMinutes} mins`,
          distanceKm,
          distanceText: leg.distance?.text || `${distanceKm} km`,
          routeSummary,
          provider: 'google_directions',
          isTrafficAware,
        };
      }
    }
  } catch (clientMapsError) {
    // Graceful fallback to Haversine calculation below
  }

  // 2. Reliable Fallback: Straight-line Haversine math with city speed heuristic
  const straightLineKm = calculateDistanceKm(normOrigin.lat, normOrigin.lng, normDest.lat, normDest.lng);
  if (straightLineKm != null) {
    const roundedDist = Math.max(0.1, Math.round(straightLineKm * 10) / 10);
    // Average urban speed ~30 km/h + 2 min dispatch buffer
    const estMinutes = Math.max(2, Math.round((roundedDist / 30) * 60) + 2);

    return {
      durationMinutes: estMinutes,
      durationText: `~${estMinutes} mins`,
      distanceKm: roundedDist,
      distanceText: `${roundedDist} km`,
      routeSummary: 'Direct line estimate (Haversine math)',
      provider: 'haversine_fallback',
      isTrafficAware: false,
    };
  }

  return null;
};
