/**
 * ============================================================================
 * FILE: server/models/EmergencyContact.js
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * Mongoose model for Emergency Roadside Helplines and Statutory Authorities.
 * 
 * WHO USES THIS?
 * - Customers in roadside distress (offline or online).
 * - Administrators configuring statutory emergency numbers.
 * ============================================================================
 */

const mongoose = require('mongoose');

const EmergencyContactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Emergency contact name is required'],
      trim: true,
    },
    serviceType: {
      type: String,
      required: true,
      enum: ['police', 'ambulance', 'highway', 'roadside', 'fire', 'general'],
      default: 'general',
      index: true,
    },
    number: {
      type: String,
      required: [true, 'Emergency phone number is required'],
      trim: true,
    },
    smsNumber: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    icon: {
      type: String,
      enum: ['ShieldAlert', 'AlertTriangle', 'Phone', 'PhoneCall', 'Ambulance', 'LifeBuoy'],
      default: 'PhoneCall',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    priority: {
      type: Number,
      default: 1,
      index: true,
    },
    allowCall: {
      type: Boolean,
      default: true,
    },
    allowSms: {
      type: Boolean,
      default: true,
    },
    badgeText: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast active priority sorting
EmergencyContactSchema.index({ isActive: 1, priority: 1 });

module.exports = mongoose.model('EmergencyContact', EmergencyContactSchema);

