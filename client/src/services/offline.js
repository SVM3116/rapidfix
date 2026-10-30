/**
 * ============================================================================
 * FILE: client/src/services/offline.js
 * ============================================================================
 * 
 * RAPIDFIX INDEXEDDB OFFLINE STORAGE SERVICE
 * Powered by `idb` library (Promise-based IndexedDB wrapper)
 * 
 * CORE RESPONSIBILITIES:
 * 1. Database lifecycle management (`rapidfix_offline_db`, version 1).
 * 2. Object store `nearby_mechanics` for caching previously discovered technicians.
 * 3. Spatial query-context validation (prevents cross-city stale cache leakage).
 * 4. Sensitive field stripping (Strict Rule 7: zero tokens, zero bank info, zero KYC docs).
 * 5. Robust error boundary (storage errors or quota limits never block online operations).
 * ============================================================================
 */

import { openDB } from 'idb';

const DB_NAME = 'rapidfix_offline_db';
const DB_VERSION = 1;
const MECHANICS_STORE = 'nearby_mechanics';

/**
 * Initializes and upgrades the IndexedDB database instance.
 * Safe for environments where IndexedDB is unavailable or blocked.
 * @returns {Promise<import('idb').IDBPDatabase|null>}
 */
async function getDB() {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return null;
  }
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(MECHANICS_STORE)) {
        // Key path is the spatial query identifier
        const store = db.createObjectStore(MECHANICS_STORE, { keyPath: 'queryKey' });
        store.createIndex('by_timestamp', 'timestamp');
      }
    },
  });
}

/**
 * Calculates straight-line distance in kilometers between two GPS coordinates (Haversine formula).
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Generates a normalized spatial query key based on coordinates rounded to ~1.1km.
 * Returns null if coordinates are missing or invalid.
 */
export function createQueryKey(lat, lng, radius = 5, skill = null) {
  if (lat == null || lng == null) return null;
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (isNaN(nLat) || isNaN(nLng) || nLat < -90 || nLat > 90 || nLng < -180 || nLng > 180) {
    return null;
  }
  const latNorm = nLat.toFixed(2);
  const lngNorm = nLng.toFixed(2);
  const radNorm = Number(radius) || 5;
  const skillPart = skill ? `_${String(skill).trim()}` : '';
  return `geo_${latNorm}_${lngNorm}_r${radNorm}${skillPart}`;
}

/**
 * Sanitizes mechanic objects before storing in IndexedDB.
 * Strips any sensitive or extraneous internal fields to protect user privacy (Strict Rule 7).
 */
export function sanitizeMechanicForCache(mech, originLat = null, originLng = null) {
  if (!mech || typeof mech !== 'object') return null;

  const lat = mech.coordinates && typeof mech.coordinates.lat === 'number'
    ? Number(mech.coordinates.lat)
    : mech.currentLocation?.coordinates
    ? Number(mech.currentLocation.coordinates[1])
    : null;

  const lng = mech.coordinates && typeof mech.coordinates.lng === 'number'
    ? Number(mech.coordinates.lng)
    : mech.currentLocation?.coordinates
    ? Number(mech.currentLocation.coordinates[0])
    : null;

  let computedDist = mech.distance != null ? Number(mech.distance) : null;
  if (computedDist == null && originLat != null && originLng != null && lat != null && lng != null) {
    computedDist = Number(calculateDistanceKm(originLat, originLng, lat, lng).toFixed(1));
  }

  return {
    _id: String(mech._id || mech.id || ''),
    name: String(mech.name || 'Verified Technician'),
    phone: String(mech.phone || ''),
    shopName: String(mech.shopName || mech.workshopName || 'Rapid Response Unit'),
    workshopName: String(mech.workshopName || mech.shopName || 'Rapid Response Unit'),
    skills: Array.isArray(mech.skills) ? mech.skills : [],
    experienceYears: Number(mech.experienceYears) || 0,
    languagesSpoken: Array.isArray(mech.languagesSpoken) ? mech.languagesSpoken : ['English'],
    distance: computedDist,
    coordinates: (lat != null && lng != null) ? { lat, lng } : null,
    currentLocation: (lat != null && lng != null) ? { type: 'Point', coordinates: [lng, lat] } : null,
    trustScore: {
      overall: Number(mech.trustScore?.overall || mech.rating || 4.8),
      totalRatings: Number(mech.trustScore?.totalRatings || mech.ratingCount || 10),
    },
    profilePhoto: mech.profilePhoto || null,
    verificationStatus: 'approved',
    isVerified: true,
    isCached: true, // Explicit flag marking this record as historical cache
  };
}

/**
 * Saves a list of verified nearby mechanics to IndexedDB after a successful backend API fetch.
 * 
 * @param {number} lat Customer latitude
 * @param {number} lng Customer longitude
 * @param {number} radius Search radius in km
 * @param {Array} mechanics Raw mechanics array from API response
 * @param {string|null} skill Optional skill filter
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export async function saveNearbyMechanicsCache(lat, lng, radius, mechanics, skill = null) {
  if (
    lat == null || lng == null ||
    isNaN(Number(lat)) || isNaN(Number(lng)) ||
    !Array.isArray(mechanics)
  ) {
    return false;
  }

  try {
    const db = await getDB();
    if (!db) return false;

    const queryKey = createQueryKey(lat, lng, radius, skill);
    if (!queryKey) return false;

    const nLat = Number(lat);
    const nLng = Number(lng);
    const sanitizedMechanics = mechanics
      .map((m) => sanitizeMechanicForCache(m, nLat, nLng))
      .filter(Boolean);

    const record = {
      queryKey,
      lat: nLat,
      lng: nLng,
      radius: Number(radius) || 5,
      skill: skill ? String(skill).trim() : null,
      timestamp: Date.now(),
      count: sanitizedMechanics.length,
      mechanics: sanitizedMechanics,
    };

    await db.put(MECHANICS_STORE, record);
    return true;
  } catch (err) {
    // Non-blocking: storage failure should never disrupt live online application
    console.warn('[OfflineStorage] Failed to save nearby mechanics to IndexedDB:', err);
    return false;
  }
}

/**
 * Retrieves cached nearby mechanics from IndexedDB when offline.
 * 
 * Verifies spatial query context:
 * - Checks for exact normalized query key match.
 * - Recomputes mechanic distances from current GPS location.
 * - Filters out mechanics exceeding requested radius.
 * - If not exact match, checks for close cache records within strict spatial tolerance.
 * 
 * @param {number} lat Current customer latitude
 * @param {number} lng Current customer longitude
 * @param {number} radius Search radius in km
 * @param {string|null} skill Optional skill filter
 * @returns {Promise<{ mechanics: Array, cachedAt: number, isStale: boolean, queryCoords?: Object, proximityKm?: number } | null>}
 */
export async function getNearbyMechanicsCache(lat, lng, radius = 5, skill = null) {
  if (lat == null || lng == null) return null;
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (isNaN(nLat) || isNaN(nLng)) return null;

  const reqRadius = Number(radius) || 5;
  const normalizedSkill = skill ? String(skill).trim() : null;

  try {
    const db = await getDB();
    if (!db) return null;

    const exactKey = createQueryKey(nLat, nLng, reqRadius, normalizedSkill);

    // 1. Try exact spatial query key
    if (exactKey) {
      const exactRecord = await db.get(MECHANICS_STORE, exactKey);
      if (exactRecord && Array.isArray(exactRecord.mechanics) && exactRecord.mechanics.length > 0) {
        // Re-evaluate mechanic distances relative to current GPS
        const validMechanics = exactRecord.mechanics.map((m) => {
          const mLat = m.coordinates?.lat ?? (m.currentLocation?.coordinates ? m.currentLocation.coordinates[1] : null);
          const mLng = m.coordinates?.lng ?? (m.currentLocation?.coordinates ? m.currentLocation.coordinates[0] : null);
          if (mLat != null && mLng != null) {
            const recomputedDist = calculateDistanceKm(nLat, nLng, mLat, mLng);
            return { ...m, distance: Number(recomputedDist.toFixed(1)) };
          }
          return m;
        }).filter((m) => m.distance == null || m.distance <= reqRadius);

        if (validMechanics.length > 0) {
          return {
            mechanics: validMechanics,
            cachedAt: exactRecord.timestamp,
            isStale: true,
            queryCoords: { lat: exactRecord.lat, lng: exactRecord.lng },
            proximityKm: 0,
          };
        }
      }
    }

    // 2. Spatial proximity fallback: scan existing cached records within strict geographic tolerance
    const allRecords = await db.getAll(MECHANICS_STORE);
    if (!allRecords || allRecords.length === 0) {
      return null;
    }

    let closestRecord = null;
    let minDistance = Infinity;
    const maxAllowedCenterOffset = Math.min(5, reqRadius * 0.2); // max 20% of radius or 5km

    for (const rec of allRecords) {
      if (!rec.lat || !rec.lng || !Array.isArray(rec.mechanics) || rec.mechanics.length === 0) {
        continue;
      }

      // Enforce strict skill matching (prevent generic queries from returning specific skill caches or vice versa)
      const recSkill = rec.skill ? String(rec.skill).trim() : null;
      if (recSkill !== normalizedSkill) {
        continue;
      }

      // Enforce compatible radius
      const recRadius = Number(rec.radius) || 5;
      if (Math.abs(recRadius - reqRadius) > (reqRadius * 0.25)) {
        continue;
      }

      const dist = calculateDistanceKm(nLat, nLng, rec.lat, rec.lng);
      if (dist <= maxAllowedCenterOffset && dist < minDistance) {
        minDistance = dist;
        closestRecord = rec;
      }
    }

    if (closestRecord) {
      // Recompute distances for closest record and filter out any mechanics outside requested radius
      const validMechanics = closestRecord.mechanics.map((m) => {
        const mLat = m.coordinates?.lat ?? (m.currentLocation?.coordinates ? m.currentLocation.coordinates[1] : null);
        const mLng = m.coordinates?.lng ?? (m.currentLocation?.coordinates ? m.currentLocation.coordinates[0] : null);
        if (mLat != null && mLng != null) {
          const recomputedDist = calculateDistanceKm(nLat, nLng, mLat, mLng);
          return { ...m, distance: Number(recomputedDist.toFixed(1)) };
        }
        return m;
      }).filter((m) => m.distance == null || m.distance <= reqRadius);

      if (validMechanics.length > 0) {
        return {
          mechanics: validMechanics,
          cachedAt: closestRecord.timestamp,
          isStale: true,
          queryCoords: { lat: closestRecord.lat, lng: closestRecord.lng },
          proximityKm: Number(minDistance.toFixed(1)),
        };
      }
    }

    return null;
  } catch (err) {
    console.warn('[OfflineStorage] Error reading nearby mechanics from IndexedDB:', err);
    return null;
  }
}

/**
 * Clears all cached mechanic records from IndexedDB (e.g. on manual data refresh or session reset).
 */
export async function clearNearbyMechanicsCache() {
  try {
    const db = await getDB();
    if (!db) return false;
    await db.clear(MECHANICS_STORE);
    return true;
  } catch (err) {
    console.warn('[OfflineStorage] Error clearing nearby mechanics cache:', err);
    return false;
  }
}
