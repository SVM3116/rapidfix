/**
 * ============================================================================
 * FILE: server/routes/emergencyRoutes.js
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * Express router for emergency assistance endpoints.
 * Mounted at: /api/emergency
 * ============================================================================
 */

const express = require('express');
const router = express.Router();
const { getEmergencyContacts } = require('../controllers/emergencyController');

// GET /api/emergency/contacts — Fetch authoritative emergency helplines
router.get('/contacts', getEmergencyContacts);

module.exports = router;

