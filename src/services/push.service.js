const { Expo } = require('expo-server-sdk');
const User = require('../models/User');

// Create Expo SDK client
const expo = new Expo();

// Legacy function for backward compatibility
async function sendPushToUser(userId, incident) {
  return sendPush({
    userId,
    title: incident.summary,
    body: (incident.description || '').trim(),
    payload: {
      incidentId: incident._id.toString(),
      severity: incident.severity,
    },
  });
}

/**
 * Send push notification to user's registered device tokens using Expo Push API
 * @param {Object} params - Push notification parameters
 * @param {string} params.userId - User ID to send push to
 * @param {string} params.title - Notification title
 * @param {string} params.body - Notification body
 * @param {Object} params.payload - Additional data payload
 * @returns {Promise<Array>} Array of results per token: [{ token, status, error, ticketId }]
 */
async function sendPush({ userId, title, body, payload = {} }) {
  console.log(`[PUSH SERVICE] Attempting to send push to user ${userId}`);
  console.log(`[PUSH SERVICE] Title: ${title}`);
  console.log(`[PUSH SERVICE] Body: ${body}`);
  console.log(`[PUSH SERVICE] Payload:`, payload);
  
  const user = await User.findById(userId);
  
  // Return empty result if user not found or has no device tokens
  if (!user) {
    console.log(`[PUSH SERVICE] User ${userId} not found`);
    return [];
  }
  
  if (!user.deviceTokens || user.deviceTokens.length === 0) {
    console.log(`[PUSH SERVICE] No device tokens for user ${userId}`);
    console.log(`[PUSH SERVICE] User deviceTokens:`, user.deviceTokens);
    return [];
  }

  console.log(`[PUSH SERVICE] Found ${user.deviceTokens.length} device token(s) for user ${userId}`);

  const messages = [];
  const results = [];

  const tokensByProject = {};

  // Build push notification messages for each device token
  for (const pushToken of user.deviceTokens) {
    console.log(`[PUSH SERVICE] Processing token: ${pushToken.substring(0, 30)}...`);
    
    // Validate Expo push token format
    if (!Expo.isExpoPushToken(pushToken)) {
      console.log(`[PUSH SERVICE] Invalid Expo push token: ${pushToken.substring(0, 20)}...`);
      results.push({
        token: pushToken,
        status: 'INVALID_TOKEN',
        error: 'Not a valid Expo push token',
      });
      continue;
    }

    console.log(`[PUSH SERVICE] Valid Expo push token, adding to messages`);
    
    // Send each token individually to avoid project ID conflicts
    const message = {
      to: pushToken,
      sound: null,
      title: title,
      body: body,
      data: {
        ...payload,
        title: title,
        body: body,
      },
      priority: 'high',
      channelId: 'default',
      badge: 0,
    };
    
    messages.push(message);
  }

  // If no valid token, return results
  if (messages.length === 0) {
    console.log(`[PUSH SERVICE] No valid Expo push token for user ${userId}`);
    return results;
  }

  console.log(`[PUSH SERVICE] Sending push notification`);
  
  const message = messages[0];
  {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync([message]);
      const ticket = ticketChunk[0];
      
      if (ticket.status === 'ok') {
        console.log(`[PUSH SERVICE] Successfully sent to ${message.to.substring(0, 20)}...`);
        results.push({
          token: message.to,
          status: 'SUCCESS',
          error: null,
          ticketId: ticket.id,
        });
      } else {
        console.log(`[PUSH SERVICE] Failed to send to ${message.to.substring(0, 20)}...: ${ticket.message}`);
        results.push({
          token: message.to,
          status: 'FAILED',
          error: ticket.message || 'push_send_failed',
        });
      }
    } catch (error) {
      console.error(`[PUSH SERVICE] Error sending push to ${message.to.substring(0, 20)}...:`, error.message);
      
      results.push({
        token: message.to,
        status: 'FAILED',
        error: error.message || 'push_send_failed',
      });
    }
  }

  return results;
}

module.exports = {
  sendPushToUser,
  sendPush,
};
