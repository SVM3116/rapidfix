/**
 * ============================================================
 * FILE: server/services/smsService.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * This service manages real-time SMS messaging through the
 * MSG91 REST API gateway for the RapidFix on-demand platform.
 *
 * WHY SMS INSTEAD OF JUST PUSH NOTIFICATIONS?
 * ┌────────────────────┬───────────────────────────────────────────┐
 * │ Push Notifications │ Dependent on active 4G/WiFi & background  │
 * │ (FCM / Socket.IO)  │ app process running. Often missed if the  │
 * │                    │ mechanic's phone screen is off/locked.    │
 * ├────────────────────┼───────────────────────────────────────────┤
 * │ MSG91 SMS Alerts   │ Carrier-grade cellular text delivery.     │
 * │ (Direct Telco)     │ Rings mechanic's phone directly within    │
 * │                    │ 5 seconds even with poor data coverage.   │
 * └────────────────────┴───────────────────────────────────────────┘
 *
 * TWO PRIMARY DISPATCH TRIGGERS:
 * 1. sendJobAlert(mechanic, serviceRequest)
 *    → Sent to top 3 nearby mechanics when an emergency breakdown is broadcasted.
 * 2. sendArrivalOtp(user, otp, serviceRequest)
 *    → Sent to the vehicle owner when the mechanic arrives on-scene with the 4-digit OTP.
 *
 * FAIL-SAFE ARCHITECTURE:
 * All methods are asynchronous and fail-safe. If MSG91 network drops,
 * balance is zero, or DLT template is pending, the error is safely
 * logged without blocking or failing the core HTTP API response.
 *
 * SMART CREDIT SAFEGUARD:
 * In development, real SMS is dispatched to verified development numbers
 * (e.g. +91 79754 64020). For simulated dummy/test numbers (e.g. +91 99999 99999),
 * a formatted terminal mock message is generated to conserve free account credits.
 * ============================================================
 */

const https = require('https');

// Read MSG91 credentials from environment
const MSG91_AUTH_KEY = process.env.MSG91_AUTH_KEY || '';
const MSG91_SENDER_ID = process.env.MSG91_SENDER_ID || 'RPDFIX';
const MSG91_TEMPLATE_ID = process.env.MSG91_TEMPLATE_ID || '6ab52c8a7b2d97cf9e0f96a2';
const DEV_PHONE = '+917975464020';

/**
 * Normalizes phone numbers to standard 12-digit Indian format (e.g. 917975464020).
 * Strips plus signs, dashes, spaces, and brackets.
 *
 * @param {string} phone - Raw input phone number
 * @returns {string} - Cleaned numeric string with 91 country prefix
 */
const sanitizePhone = (phone) => {
  if (!phone) return '';
  const digits = String(phone).replace(/[^0-9]/g, '');
  if (digits.startsWith('91') && digits.length === 12) {
    return digits;
  }
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
};

/**
 * Checks whether an incoming phone number is a simulated/dummy test account
 * or a real development mobile number.
 *
 * @param {string} phone
 * @returns {boolean}
 */
const isDummyNumber = (phone) => {
  const sanitized = sanitizePhone(phone);
  // Matches repeating patterns like 919999999999, 911111111111, or placeholder sequences
  if (/^91(9{10}|1{10}|0{10}|1234567890)$/.test(sanitized)) {
    return true;
  }
  return false;
};

/**
 * Core generic SMS dispatcher that sends an HTTP request to MSG91 REST API.
 *
 * @param {Object} options
 * @param {string} options.to - Recipient phone number
 * @param {string} options.message - Message body text
 * @param {string} [options.route='4'] - Route: '4' for transactional, '1' for promotional
 * @returns {Promise<{success: boolean, messageId?: string, isMock?: boolean, error?: string}>}
 */
const sendSms = async ({ to, message, route = '4' }) => {
  try {
    const sanitizedMobile = sanitizePhone(to);

    if (!sanitizedMobile || sanitizedMobile.length < 10) {
      console.warn(`[MSG91 SMS] Skipped — invalid recipient phone: "${to}"`);
      return { success: false, error: 'Invalid recipient phone number format' };
    }

    // ── Development Mock Safeguard ──────────────────────────────────────────
    // If running in development and recipient is a mock number or authkey is missing
    const isMockAuthKey = !MSG91_AUTH_KEY || MSG91_AUTH_KEY === 'your_msg91_auth_key_here';
    const isMockRecipient = isDummyNumber(to);

    if (isMockAuthKey || (process.env.NODE_ENV === 'development' && isMockRecipient)) {
      console.log('────────────────────────────────────────────────────────────');
      console.log('📱 [MSG91 SMS DISPATCH MOCK]');
      console.log(`   To:      +${sanitizedMobile}`);
      console.log(`   Sender:  ${MSG91_SENDER_ID}`);
      console.log(`   Message:\n   ${message.replace(/\n/g, '\n   ')}`);
      console.log('────────────────────────────────────────────────────────────');
      return {
        success: true,
        isMock: true,
        messageId: `mock_${Date.now()}`,
      };
    }

    // ── Live MSG91 REST API Call ────────────────────────────────────────────
    const payload = JSON.stringify({
      sender: MSG91_SENDER_ID,
      route: String(route),
      country: '91',
      sms: [
        {
          message: message,
          to: [sanitizedMobile],
        },
      ],
    });

    const requestOptions = {
      hostname: 'api.msg91.com',
      port: 443,
      path: '/api/v2/sendsms',
      method: 'POST',
      headers: {
        'authkey': MSG91_AUTH_KEY,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
      timeout: 8000, // 8-second network timeout safeguard
    };

    return new Promise((resolve) => {
      const req = https.request(requestOptions, (res) => {
        let responseData = '';
        res.on('data', (chunk) => { responseData += chunk; });
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(responseData);
          } catch (e) {
            parsed = { raw: responseData };
          }

          if (res.statusCode >= 200 && res.statusCode < 300) {
            console.log(`[MSG91 SMS] Delivered successfully to +${sanitizedMobile} (HTTP ${res.statusCode})`);
            resolve({
              success: true,
              statusCode: res.statusCode,
              response: parsed,
            });
          } else {
            console.warn(`[MSG91 SMS] Gateway error for +${sanitizedMobile} (HTTP ${res.statusCode}):`, parsed);
            resolve({
              success: false,
              statusCode: res.statusCode,
              error: parsed.message || parsed.raw || 'MSG91 Gateway returned an error status',
            });
          }
        });
      });

      req.on('timeout', () => {
        req.destroy();
        console.warn(`[MSG91 SMS] Network timeout reached while contacting MSG91 for +${sanitizedMobile}`);
        resolve({ success: false, error: 'MSG91 gateway network timeout' });
      });

      req.on('error', (err) => {
        console.warn(`[MSG91 SMS] Network error while contacting MSG91: ${err.message}`);
        resolve({ success: false, error: err.message });
      });

      req.write(payload);
      req.end();
    });

  } catch (error) {
    console.error('[MSG91 SMS] Unexpected exception in sendSms:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Dispatches an SMS via MSG91 Flow API (/api/v5/flow/) using an approved DLT Template ID.
 * This adheres to TRAI telecom guidelines and dynamically replaces variables like var1, var2, var3.
 *
 * @param {Object} options
 * @param {string} options.to - Recipient phone number
 * @param {string} [options.templateId] - MSG91 Flow Template ID
 * @param {Object} [options.variables={}] - Dynamic template variables (e.g. { var1: '...', var2: '...' })
 * @returns {Promise<Object>}
 */
const sendFlowSms = async ({ to, templateId = MSG91_TEMPLATE_ID, variables = {} }) => {
  try {
    const sanitizedMobile = sanitizePhone(to);

    if (!sanitizedMobile || sanitizedMobile.length < 10) {
      console.warn(`[MSG91 Flow SMS] Skipped — invalid recipient phone: "${to}"`);
      return { success: false, error: 'Invalid recipient phone number format' };
    }

    const isMockAuthKey = !MSG91_AUTH_KEY || MSG91_AUTH_KEY === 'your_msg91_auth_key_here';
    const isMockRecipient = isDummyNumber(to);

    if (isMockAuthKey || (process.env.NODE_ENV === 'development' && isMockRecipient)) {
      console.log('────────────────────────────────────────────────────────────');
      console.log('📱 [MSG91 FLOW SMS DISPATCH MOCK]');
      console.log(`   To:          +${sanitizedMobile}`);
      console.log(`   Template ID: ${templateId}`);
      console.log(`   Variables:   ${JSON.stringify(variables)}`);
      console.log('────────────────────────────────────────────────────────────');
      return {
        success: true,
        isMock: true,
        messageId: `mock_flow_${Date.now()}`,
      };
    }

    const payload = JSON.stringify({
      template_id: templateId,
      short_url: '0',
      recipients: [
        {
          mobiles: sanitizedMobile,
          ...variables,
        },
      ],
    });

    const requestOptions = {
      hostname: 'api.msg91.com',
      port: 443,
      path: '/api/v5/flow/',
      method: 'POST',
      headers: {
        'authkey': MSG91_AUTH_KEY,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
      timeout: 8000,
    };

    return new Promise((resolve) => {
      const req = https.request(requestOptions, (res) => {
        let responseData = '';
        res.on('data', (chunk) => { responseData += chunk; });
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(responseData);
          } catch (e) {
            parsed = { raw: responseData };
          }

          if (res.statusCode >= 200 && res.statusCode < 300) {
            console.log(`[MSG91 Flow SMS] Dispatched successfully to +${sanitizedMobile} via Template ${templateId} (HTTP ${res.statusCode})`);
            resolve({
              success: true,
              statusCode: res.statusCode,
              response: parsed,
              templateId,
            });
          } else {
            console.warn(`[MSG91 Flow SMS] Gateway error for +${sanitizedMobile} (HTTP ${res.statusCode}):`, parsed);
            resolve({
              success: false,
              statusCode: res.statusCode,
              error: parsed.message || parsed.raw || 'MSG91 Flow Gateway returned an error status',
            });
          }
        });
      });

      req.on('timeout', () => {
        req.destroy();
        console.warn(`[MSG91 Flow SMS] Network timeout reached for +${sanitizedMobile}`);
        resolve({ success: false, error: 'MSG91 Flow gateway network timeout' });
      });

      req.on('error', (err) => {
        console.warn(`[MSG91 Flow SMS] Network error: ${err.message}`);
        resolve({ success: false, error: err.message });
      });

      req.write(payload);
      req.end();
    });
  } catch (error) {
    console.error('[MSG91 Flow SMS] Unexpected exception:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Sends an urgent breakdown dispatch alert to a nearby mechanic.
 * If MSG91_TEMPLATE_ID is configured, dispatches via the Flow API with dynamic variables.
 * Otherwise, falls back to the transactional SMS route.
 *
 * @param {Object} mechanic - Mechanic document/object { name, phone }
 * @param {Object} serviceRequest - ServiceRequest Mongoose document
 * @returns {Promise<Object>}
 */
const sendJobAlert = async (mechanic, serviceRequest) => {
  try {
    if (!mechanic || !mechanic.phone) {
      return { success: false, error: 'Mechanic phone number is missing' };
    }

    const issueFormatted = (serviceRequest.issueType || 'Breakdown')
      .replace(/_/g, ' ')
      .toUpperCase();

    const locationAddress = (serviceRequest.userLocation && serviceRequest.userLocation.address)
      ? serviceRequest.userLocation.address
      : 'Customer GPS Location';

    const estimatedFare = serviceRequest.fare && serviceRequest.fare.estimatedFare
      ? serviceRequest.fare.estimatedFare
      : 350;

    // When Flow Template is configured, dispatch via MSG91 Flow API
    if (MSG91_TEMPLATE_ID) {
      return await sendFlowSms({
        to: mechanic.phone,
        templateId: MSG91_TEMPLATE_ID,
        variables: {
          var1: issueFormatted,
          var2: locationAddress,
          var3: String(estimatedFare),
        },
      });
    }

    // Fallback: standard sendSms
    const mechanicName = mechanic.name || 'Mechanic';
    const vehicleInfo = serviceRequest.vehicleSnapshot
      ? `${serviceRequest.vehicleSnapshot.make || ''} ${serviceRequest.vehicleSnapshot.model || ''}`.trim()
      : 'Vehicle';
    const landmark = (serviceRequest.userLocation && serviceRequest.userLocation.landmark)
      ? ` Near: ${serviceRequest.userLocation.landmark}`
      : '';

    const message = [
      `[RAPIDFIX JOB ALERT]`,
      `Hello ${mechanicName}, emergency roadside assistance needed!`,
      `Issue: ${issueFormatted}`,
      `Vehicle: ${vehicleInfo || 'Vehicle'}`,
      `Location: ${locationAddress}${landmark}`,
      `Estimated Payout: Rs.${estimatedFare}`,
      `Open RapidFix now to accept this booking!`,
    ].join('\n');

    return await sendSms({
      to: mechanic.phone,
      message,
    });
  } catch (error) {
    console.warn('[MSG91 SMS] Error in sendJobAlert:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Sends a real-time OTP via MSG91's official OTP route (/api/v5/otp).
 * This endpoint uses MSG91's pre-approved TRAI DLT template, bypassing custom
 * template registration restrictions that block custom promotional/transactional SMS in India.
 *
 * @param {Object} options
 * @param {string} options.to - Recipient phone number
 * @param {string} options.otp - 4-6 digit numeric OTP
 * @returns {Promise<Object>}
 */
const sendDirectOtp = async ({ to, otp }) => {
  try {
    const sanitizedMobile = sanitizePhone(to);
    if (!sanitizedMobile || sanitizedMobile.length < 10) {
      return { success: false, error: 'Invalid recipient phone number format' };
    }

    if (!MSG91_AUTH_KEY || MSG91_AUTH_KEY === 'your_msg91_auth_key_here') {
      console.log(`📱 [MSG91 OTP MOCK] To: +${sanitizedMobile} | Code: ${otp}`);
      return { success: true, isMock: true, otp };
    }

    const path = `/api/v5/otp?mobile=${sanitizedMobile}&otp=${otp}&authkey=${MSG91_AUTH_KEY}`;

    const requestOptions = {
      hostname: 'api.msg91.com',
      port: 443,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 8000,
    };

    return new Promise((resolve) => {
      const req = https.request(requestOptions, (res) => {
        let responseData = '';
        res.on('data', (chunk) => { responseData += chunk; });
        res.on('end', () => {
          let parsed;
          try { parsed = JSON.parse(responseData); } catch (e) { parsed = { raw: responseData }; }

          if (res.statusCode >= 200 && res.statusCode < 300) {
            console.log(`[MSG91 OTP] Delivered via official OTP route to +${sanitizedMobile} (HTTP ${res.statusCode})`);
            resolve({
              success: true,
              statusCode: res.statusCode,
              response: parsed,
            });
          } else {
            resolve({
              success: false,
              statusCode: res.statusCode,
              error: parsed.message || parsed.raw || 'MSG91 OTP gateway error',
            });
          }
        });
      });

      req.on('timeout', () => {
        req.destroy();
        resolve({ success: false, error: 'MSG91 OTP network timeout' });
      });

      req.on('error', (err) => {
        resolve({ success: false, error: err.message });
      });

      req.end();
    });
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/**
 * Sends a 4-digit arrival OTP to the vehicle owner when the mechanic arrives at their vehicle.
 * Uses MSG91's official OTP route to guarantee delivery across all Indian telecom operators.
 *
 * @param {Object} user - User document/object { name, phone }
 * @param {string} otp - 4-digit arrival OTP
 * @param {Object} serviceRequest - ServiceRequest Mongoose document
 * @returns {Promise<Object>}
 */
const sendArrivalOtp = async (user, otp, serviceRequest) => {
  try {
    if (!user || !user.phone) {
      return { success: false, error: 'User phone number is missing' };
    }

    // Deliver via MSG91's official OTP route to guarantee bypass of TRAI custom DLT blocks
    return await sendDirectOtp({
      to: user.phone,
      otp,
    });
  } catch (error) {
    console.warn('[MSG91 SMS] Error in sendArrivalOtp:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sanitizePhone,
  isDummyNumber,
  sendSms,
  sendFlowSms,
  sendDirectOtp,
  sendJobAlert,
  sendArrivalOtp,
};
