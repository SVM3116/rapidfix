/**
 * ============================================================================
 * FILE: server/controllers/emergencyController.js
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * Controller handling Emergency SOS Contacts and Statutory Roadside Helplines.
 * Provides database authority with automatic initial seeding of statutory Indian
 * helplines (NHAI 1033, Police 100, Ambulance 108, RapidFix 24x7).
 * ============================================================================
 */

const EmergencyContact = require('../models/EmergencyContact');
const logger = require('../config/logger');

// Authoritative statutory Indian emergency service configurations
const STATUTORY_SEEDS = [
  {
    name: 'NHAI Highway Patrol (1033)',
    serviceType: 'highway',
    number: '1033',
    smsNumber: '1033',
    description: 'Free National Expressway Towing, Patrol & Accident Rescue',
    icon: 'Phone',
    isActive: true,
    priority: 1,
    allowCall: true,
    allowSms: true,
    badgeText: 'Toll-Free 24x7',
  },
  {
    name: 'Police Control Room (100 / 112)',
    serviceType: 'police',
    number: '100',
    smsNumber: '112',
    description: 'Immediate Emergency Law Enforcement & Distress Dispatch',
    icon: 'ShieldAlert',
    isActive: true,
    priority: 2,
    allowCall: true,
    allowSms: true,
    badgeText: 'National Emergency',
  },
  {
    name: 'Medical Ambulance (108)',
    serviceType: 'ambulance',
    number: '108',
    smsNumber: '108',
    description: 'Emergency Medical Evacuation & Critical Highway Trauma Care',
    icon: 'AlertTriangle',
    isActive: true,
    priority: 3,
    allowCall: true,
    allowSms: true,
    badgeText: 'Emergency Trauma',
  },
  {
    name: 'RapidFix Highway Control Room',
    serviceType: 'roadside',
    number: '180072743349',
    smsNumber: '',
    description: 'Toll-Free 24x7 Priority Breakdown Fleet Dispatch',
    icon: 'PhoneCall',
    isActive: true,
    priority: 4,
    allowCall: true,
    allowSms: false,
    badgeText: '1800-RAPID-FIX',
  },
];

/**
 * Retrieves all active emergency contacts from MongoDB.
 * Automatically seeds statutory default helplines if collection is empty.
 * 
 * @route GET /api/emergency/contacts
 * @access Public / Authenticated
 */
exports.getEmergencyContacts = async (req, res) => {
  try {
    const totalCount = await EmergencyContact.countDocuments();

    // Auto-seed on first call if database collection is empty
    if (totalCount === 0) {
      logger.info('[EmergencyController] Seeding statutory emergency contacts into MongoDB');
      await EmergencyContact.insertMany(STATUTORY_SEEDS);
    }

    const contacts = await EmergencyContact.find({ isActive: true }).sort({ priority: 1 }).lean();

    return res.status(200).json({
      success: true,
      count: contacts.length,
      contacts,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    logger.error(`[EmergencyController] Error loading contacts: ${err.message}`);
    // If database connection fails during emergency, return static statutory fallbacks so lives are protected
    return res.status(200).json({
      success: true,
      count: STATUTORY_SEEDS.length,
      contacts: STATUTORY_SEEDS,
      fallback: true,
      timestamp: new Date().toISOString(),
    });
  }
};

