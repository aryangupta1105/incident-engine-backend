const axios = require('axios');

/**
 * Call a user via MSG91 Voice API.
 * Expects environment variables:
 *  - MSG91_VOICE_URL
 *  - MSG91_AUTH_KEY
 *  - MSG91_CALLER_ID
 *  - MSG91_VOICE_TEMPLATE
 */
async function callUser(phone, message) {
  const url = process.env.MSG91_VOICE_URL;
  const authKey = process.env.MSG91_AUTH_KEY;
  const callerId = process.env.MSG91_CALLER_ID;
  const template = process.env.MSG91_VOICE_TEMPLATE;

  console.log(`[CALL SERVICE] Attempting call to ${phone}`);

  if (!url || !authKey || !callerId || !template) {
    console.log('[CALL SERVICE] ⚠️ Missing MSG91 config - skipping call');
    return { ok: false, error: 'voice_config_missing' };
  }

  // Validate phone number (must be 10 digits)
  const cleanPhone = phone.replace(/\D/g, '');
  if (cleanPhone.length < 10) {
    console.log(`[CALL SERVICE] ⚠️ Invalid phone number ${phone} - skipping`);
    return { ok: false, error: 'invalid_phone_number' };
  }

  // Format phone number with country code (MSG91 expects 91XXXXXXXXXX)
  const formattedPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone.slice(-10)}`;

  try {
    // MSG91 Voice API v5 payload (matching official docs)
    const payload = {
      template: template,
      caller_id: callerId,
      client_number: formattedPhone,
    };

    console.log('[CALL SERVICE] Payload:', JSON.stringify(payload, null, 2));

    const response = await axios.post(url, payload, {
      headers: {
        'Authkey': authKey,
        'accept': 'application/json',
        'content-type': 'application/json',
      },
      timeout: 10000,
    });
    
    console.log(`[CALL SERVICE] ✅ Call successful to ${phone}`);
    console.log('[CALL SERVICE] Response:', response.data);
    return { ok: true, data: response.data };
  } catch (err) {
    console.error(`[CALL SERVICE] ❌ Call failed to ${phone}`);
    console.error('[CALL SERVICE] Error:', err.response?.data || err.message);
    return { ok: false, error: err.response?.data || err.message || 'voice_call_failed' };
  }
}

module.exports = {
  callUser,
};
