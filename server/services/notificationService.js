/**
 * ============================================================================
 * FILE: server/services/notificationService.js
 * ============================================================================
 *
 * RAPIDFIX FIREBASE CLOUD MESSAGING (FCM) NOTIFICATION SERVICE (DAY 42)
 *
 * Responsibilities:
 * 1. Initialize and interface with Firebase Admin SDK Messaging.
 * 2. Dispatch high-priority push notifications to verified mechanic partners.
 * 3. Handle device token invalidation and automatic database cleanup.
 * 4. Guarantee zero-downtime fault tolerance (push errors never crash bookings).
 * ============================================================================
 */

const { messaging } = require('../config/firebase-admin');
const Mechanic = require('../models/Mechanic');
const logger = require('../config/logger');

/**
 * Sanitizes data dictionary so every value is a string (FCM constraint).
 * @param {Object} data - Key-value metadata dictionary
 * @returns {Record<string, string>}
 */
const sanitizeDataPayload = (data = {}) => {
  const sanitized = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined && val !== null) {
      sanitized[key] = typeof val === 'string' ? val : String(val);
    }
  }
  return sanitized;
};

/**
 * Dispatches a push notification to a single mechanic FCM registration token.
 *
 * @param {string} fcmToken - Device registration token from Firebase Web/Mobile SDK
 * @param {string} title - Human-readable notification header
 * @param {string} body - Informational body text
 * @param {Object} [data] - Optional metadata payload (e.g. requestId, issueType, click_action)
 * @returns {Promise<{success: boolean, messageId?: string, error?: string, code?: string}>}
 */
const sendPushNotification = async (fcmToken, title, body, data = {}) => {
  try {
    if (!fcmToken || typeof fcmToken !== 'string' || !fcmToken.trim()) {
      logger.warn('[FCM] sendPushNotification skipped: Invalid or missing token');
      return { success: false, error: 'Missing or empty FCM registration token.' };
    }

    if (!title || !body) {
      logger.warn('[FCM] sendPushNotification skipped: Missing title or body');
      return { success: false, error: 'Notification title and body are required.' };
    }

    const trimmedToken = fcmToken.trim();
    const cleanData = sanitizeDataPayload({
      ...data,
      click_action: data.click_action || '/mechanic/dashboard',
      link: data.link || data.click_action || '/mechanic/dashboard',
    });

    // Construct WebPush-compliant FCM message
    const message = {
      token: trimmedToken,
      notification: {
        title,
        body,
      },
      data: cleanData,
      webpush: {
        headers: {
          Urgency: 'high',
        },
        notification: {
          title,
          body,
          icon: '/icons/pwa-192x192.png',
          badge: '/favicon-32x32.png',
          vibrate: [200, 100, 200],
          requireInteraction: true,
          tag: data.requestId ? `dispatch_${data.requestId}` : 'rapidfix_alert',
          renotify: true,
        },
        fcmOptions: {
          link: cleanData.link,
        },
      },
    };

    const response = await messaging.send(message);
    logger.info(`[FCM] Notification delivered successfully: ${response} (recipient: ${trimmedToken.slice(-8)})`);

    return {
      success: true,
      messageId: response,
    };
  } catch (error) {
    logger.error(`[FCM] Delivery failed: ${error.message} (code: ${error.code || 'unknown'})`);

    // Handle token expiration/deregistration: auto-clean MongoDB record
    if (
      error.code === 'messaging/registration-token-not-registered' ||
      error.code === 'messaging/invalid-registration-token' ||
      error.code === 'messaging/mismatched-credential'
    ) {
      try {
        await Mechanic.findOneAndUpdate(
          { fcmToken: fcmToken.trim() },
          { $set: { fcmToken: null, fcmUpdatedAt: new Date() } }
        );
        logger.info(`[FCM] Pruned stale/unregistered token from database: ${fcmToken.slice(-8)}`);
      } catch (cleanupErr) {
        logger.warn(`[FCM] Failed to prune stale token: ${cleanupErr.message}`);
      }
    }

    return {
      success: false,
      error: error.message,
      code: error.code,
    };
  }
};

/**
 * Dispatches a push notification to multiple mechanic tokens (multicast broadcast).
 *
 * @param {string[]} fcmTokens - Array of valid FCM registration tokens
 * @param {string} title - Notification header
 * @param {string} body - Notification body text
 * @param {Object} [data] - Optional metadata payload
 * @returns {Promise<{success: boolean, successCount: number, failureCount: number, error?: string}>}
 */
const sendMulticastNotification = async (fcmTokens = [], title, body, data = {}) => {
  try {
    const validTokens = fcmTokens.filter(
      (t) => t && typeof t === 'string' && t.trim().length > 0
    ).map((t) => t.trim());

    if (validTokens.length === 0) {
      return { success: false, successCount: 0, failureCount: 0, error: 'No valid tokens provided.' };
    }

    const cleanData = sanitizeDataPayload({
      ...data,
      click_action: data.click_action || '/mechanic/dashboard',
      link: data.link || data.click_action || '/mechanic/dashboard',
    });

    const message = {
      tokens: validTokens,
      notification: {
        title,
        body,
      },
      data: cleanData,
      webpush: {
        headers: {
          Urgency: 'high',
        },
        notification: {
          title,
          body,
          icon: '/icons/pwa-192x192.png',
          badge: '/favicon-32x32.png',
          vibrate: [200, 100, 200],
          requireInteraction: true,
          tag: data.requestId ? `dispatch_${data.requestId}` : 'rapidfix_alert',
          renotify: true,
        },
        fcmOptions: {
          link: cleanData.link,
        },
      },
    };

    const batchResponse = await messaging.sendEachForMulticast(message);
    logger.info(`[FCM] Multicast completed: ${batchResponse.successCount} succeeded, ${batchResponse.failureCount} failed.`);

    // Clean up failed tokens if unregistered
    if (batchResponse.failureCount > 0) {
      const tokensToRemove = [];
      batchResponse.responses.forEach((resp, idx) => {
        if (!resp.success && resp.error) {
          const errCode = resp.error.code;
          if (
            errCode === 'messaging/registration-token-not-registered' ||
            errCode === 'messaging/invalid-registration-token'
          ) {
            tokensToRemove.push(validTokens[idx]);
          }
        }
      });

      if (tokensToRemove.length > 0) {
        await Mechanic.updateMany(
          { fcmToken: { $in: tokensToRemove } },
          { $set: { fcmToken: null, fcmUpdatedAt: new Date() } }
        );
        logger.info(`[FCM] Pruned ${tokensToRemove.length} stale multicast tokens.`);
      }
    }

    return {
      success: true,
      successCount: batchResponse.successCount,
      failureCount: batchResponse.failureCount,
    };
  } catch (error) {
    logger.error(`[FCM] Multicast error: ${error.message}`);
    return {
      success: false,
      successCount: 0,
      failureCount: fcmTokens.length,
      error: error.message,
    };
  }
};

module.exports = {
  sendPushNotification,
  sendMulticastNotification,
};

