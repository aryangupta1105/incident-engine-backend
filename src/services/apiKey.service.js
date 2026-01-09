const crypto = require('crypto');
const bcrypt = require('bcrypt');
const APIKey = require('../models/APIKey');
const IncidentLog = require('../models/IncidentLog');

const SALT_ROUNDS = 10;

async function createAPIKey(userId, name) {
  const plaintextKey = crypto.randomBytes(32).toString('hex');
  const keyHash = await bcrypt.hash(plaintextKey, SALT_ROUNDS);
  
  const apiKeyDoc = await APIKey.create({
    userId,
    keyHash,
    label: name,
    disabled: false,
  });

  await IncidentLog.create({
    userId,
    action: 'APIKEY_CREATED',
    metadata: {
      apiKeyId: apiKeyDoc._id.toString(),
      name: name,
    },
    createdAt: new Date(),
  });

  console.log(`[API KEY] Created new API key for user ${userId}, name: ${name}`);

  return {
    apiKey: plaintextKey,
    keyId: apiKeyDoc._id.toString(),
    name: apiKeyDoc.label,
  };
}

/**
 * List all API keys for a user (metadata only, no plaintext)
 * @param {string} userId - User ID
 * @returns {Promise<Array>} Array of API key metadata
 */
async function listAPIKeys(userId) {
  const keys = await APIKey.find({ userId }).select('_id label createdAt disabled').lean();
  return keys.map(key => ({
    _id: key._id,
    name: key.label,
    createdAt: key.createdAt,
    isActive: !key.disabled,
  }));
}

/**
 * Revoke (disable) an API key
 * @param {string} userId - User ID (for authorization)
 * @param {string} keyId - API key ID to revoke
 * @returns {Promise<boolean>} Success status
 */
async function revokeAPIKey(userId, keyId) {
  const apiKey = await APIKey.findOne({ _id: keyId, userId });
  
  if (!apiKey) {
    return false;
  }

  apiKey.disabled = true;
  await apiKey.save();

  // Log revocation
  await IncidentLog.create({
    userId,
    action: 'APIKEY_REVOKED',
    metadata: {
      apiKeyId: keyId,
      label: apiKey.label || 'unlabeled',
    },
    createdAt: new Date(),
  });

  console.log(`[API KEY] Revoked API key ${keyId} for user ${userId}`);

  return true;
}

/**
 * Verify an API key and return the associated user ID
 * @param {string} plaintextKey - Plaintext API key from request
 * @returns {Promise<Object|null>} { userId, label } or null if invalid
 */
async function verifyAPIKey(plaintextKey) {
  if (!plaintextKey || typeof plaintextKey !== 'string') {
    return null;
  }

  // Fetch all non-disabled API keys
  const apiKeys = await APIKey.find({ disabled: false }).lean();

  // Check each key hash (bcrypt compare)
  for (const apiKey of apiKeys) {
    try {
      const isMatch = await bcrypt.compare(plaintextKey, apiKey.keyHash);
      if (isMatch) {
        console.log(`[API KEY] Valid API key used, userId: ${apiKey.userId}, label: ${apiKey.label || 'none'}`);
        return {
          userId: apiKey.userId.toString(),
          label: apiKey.label,
          keyId: apiKey._id.toString(),
        };
      }
    } catch (err) {
      console.error('[API KEY] Error comparing key:', err.message);
      continue;
    }
  }

  // No match found - do not log to avoid leaking key validity
  return null;
}

module.exports = {
  createAPIKey,
  listAPIKeys,
  revokeAPIKey,
  verifyAPIKey,
};
