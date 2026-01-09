const response = require('../utils/response');
const { NotFoundError } = require('../utils/errors');
const { createAPIKey, listAPIKeys, revokeAPIKey } = require('../services/apiKey.service');

/**
 * Create a new API key for the authenticated user
 * Returns plaintext key ONLY ONCE
 */
async function createKey(req, res) {
  const userId = req.user.id;
  const label = req.validated?.label || req.body?.label || null;

  const result = await createAPIKey(userId, label);

  return response.success(res, {
    apiKey: result.apiKey,
    keyId: result.keyId,
    label: result.label,
    warning: 'Save this API key securely. It will not be shown again.',
  });
}

/**
 * List all API keys for the authenticated user
 * Returns metadata only (no plaintext keys)
 */
async function listKeys(req, res) {
  const userId = req.user.id;

  const keys = await listAPIKeys(userId);

  return response.success(res, {
    apiKeys: keys,
  });
}

/**
 * Revoke (disable) an API key
 */
async function revokeKey(req, res) {
  const userId = req.user.id;
  const { apiKeyId } = req.validated;

  const success = await revokeAPIKey(userId, apiKeyId);

  if (!success) {
    throw new NotFoundError('API key not found');
  }

  return response.success(res, {
    message: 'API key revoked successfully',
    keyId: apiKeyId,
  });
}

module.exports = {
  createKey,
  listKeys,
  revokeKey,
};
