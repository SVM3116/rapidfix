/**
 * ============================================================================
 * FILE: client/src/utils/vehicleUtils.js
 * ============================================================================
 *
 * RAPIDFIX AUTHORITATIVE VEHICLE HELPERS
 *
 * Solves:
 * 1. Vehicle Brand/Model Duplication (e.g. "Hero Honda Hero Honda" -> "Hero Honda").
 * 2. Proper parsing of single-field customer vehicle inputs into make & model.
 * 3. Prevention of generic category ("Bike", "Car") leaking as vehicle model name.
 * ============================================================================
 */

export const KNOWN_MAKES = [
  'Hero Honda',
  'Royal Enfield',
  'Maruti Suzuki',
  'Aston Martin',
  'Land Rover',
  'Alfa Romeo',
  'Mercedes-Benz',
  'Hero',
  'Honda',
  'Bajaj',
  'TVS',
  'Yamaha',
  'Suzuki',
  'KTM',
  'Kawasaki',
  'Jawa',
  'Yezdi',
  'Ather',
  'Ola Electric',
  'Ola',
  'Maruti',
  'Hyundai',
  'Tata',
  'Toyota',
  'Mahindra',
  'Kia',
  'Volkswagen',
  'Skoda',
  'Ford',
  'Renault',
  'Nissan',
  'MG',
  'BMW',
  'Audi',
  'Mercedes',
  'Jeep',
  'Volvo',
];

const GENERIC_CATEGORIES = [
  'bike',
  'motorcycle',
  'two wheeler',
  'scooter',
  'scooty',
  'car',
  'suv',
  'auto',
  'vehicle',
];

/**
 * Parses user-entered vehicle string into separate make and model fields.
 *
 * @param {string} input - User typed vehicle string (e.g. "Hero Honda Splendor", "Hero Honda", "Activa 6G")
 * @param {string} [category='car'] - Vehicle category
 * @returns {{ make: string, model: string }}
 */
export function parseVehicleInput(input, _category = 'car') {
  if (!input || typeof input !== 'string') {
    return { make: '', model: '' };
  }
  const clean = input.trim();
  if (!clean) return { make: '', model: '' };

  if (GENERIC_CATEGORIES.includes(clean.toLowerCase())) {
    return { make: '', model: '' };
  }

  const lower = clean.toLowerCase();

  // Match known brand prefixes (multi-word first, then single-word)
  for (const brand of KNOWN_MAKES) {
    const brandLower = brand.toLowerCase();
    if (lower === brandLower) {
      return { make: brand, model: '' };
    }
    if (lower.startsWith(brandLower + ' ') || lower.startsWith(brandLower + '-')) {
      const remainingModel = clean.slice(brand.length).replace(/^[- ]+/, '').trim();
      return { make: brand, model: remainingModel };
    }
  }

  // Fallback for custom or unlisted brands: split on first whitespace
  const parts = clean.split(/\s+/);
  if (parts.length > 1) {
    return { make: parts[0], model: parts.slice(1).join(' ') };
  }

  return { make: '', model: clean };
}

/**
 * Authoritative Vehicle Name Formatter.
 * Prevents duplicate brand/model printing across all RapidFix screens.
 *
 * @param {Object|string} vehicle - Vehicle object with make, model, category, or string
 * @param {string} [fallback='Vehicle'] - Fallback label if no vehicle information exists
 * @returns {string} Formatted clean vehicle name
 */
export function formatVehicleName(vehicle, fallback = 'Vehicle') {
  if (!vehicle) return fallback;

  if (typeof vehicle === 'string') {
    const trimmed = vehicle.trim();
    if (!trimmed || GENERIC_CATEGORIES.includes(trimmed.toLowerCase())) {
      return fallback;
    }
    return trimmed;
  }

  const make = (vehicle.make || '').trim();
  const model = (vehicle.model || '').trim();

  // If neither make nor model exists, try vehicleModel or category
  if (!make && !model) {
    if (vehicle.vehicleModel && typeof vehicle.vehicleModel === 'string') {
      const vm = vehicle.vehicleModel.trim();
      if (vm && !GENERIC_CATEGORIES.includes(vm.toLowerCase())) {
        return vm;
      }
    }
    const cat = vehicle.vehicleCategory || vehicle.category;
    if (cat && typeof cat === 'string') {
      return cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
    }
    return fallback;
  }

  // If only one exists
  if (!make) {
    if (GENERIC_CATEGORIES.includes(model.toLowerCase())) {
      return fallback;
    }
    return model;
  }
  if (!model) {
    if (GENERIC_CATEGORIES.includes(make.toLowerCase())) {
      return fallback;
    }
    return make;
  }

  const makeLower = make.toLowerCase();
  const modelLower = model.toLowerCase();

  // 1. Identical make and model (e.g. make: "HERO HONDA", model: "HERO HONDA")
  if (makeLower === modelLower) {
    return make;
  }

  // 2. Model already starts with make (e.g. make: "Hero Honda", model: "Hero Honda Splendor")
  if (modelLower.startsWith(makeLower)) {
    return model;
  }

  // 3. Make already contains or ends with model (e.g. make: "Honda Activa", model: "Activa")
  if (makeLower.endsWith(modelLower) || makeLower.includes(modelLower)) {
    return make;
  }

  // 4. Model is just a generic category name (e.g. make: "Toyota", model: "Bike")
  if (GENERIC_CATEGORIES.includes(modelLower)) {
    return make;
  }
  // 5. Make is just a generic category name (e.g. make: "Bike", model: "Splendor")
  if (GENERIC_CATEGORIES.includes(makeLower)) {
    return model;
  }

  // Standard clean concatenation (e.g. make: "Royal Enfield", model: "Classic 350")
  return `${make} ${model}`;
}
