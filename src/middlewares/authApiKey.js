const { verifyAPIKey } = require('../services/apiKey.service');

/**
 * API Key authentication middleware (non-blocking)
 * Runs BEFORE JWT authentication
 * 
 * Behavior:
 * - Checks for x-api-key header
 * - If present and valid: attaches req.apiKeyUserId and req.authMode = 'apiKey'
 * - If absent or invalid: calls next() without error (allows JWT or unauthenticated flow)
 * - NEVER throws errors (security: don't leak key validity)
 * - NEVER blocks the request
 */
async function authApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  // No API key present - continue to JWT auth or unauthenticated
  if (!apiKey) {
    return next();
  }

  try {
    // Verify the API key
    const result = await verifyAPIKey(apiKey);

    if (result) {
      // Valid API key - attach user info
      req.apiKeyUserId = result.userId;
      req.apiKeyLabel = result.label;
      req.apiKeyId = result.keyId;
      req.authMode = 'apiKey';
      
      console.log(`[AUTH API KEY] Authenticated via API key: ${result.label || 'unlabeled'}, userId: ${result.userId}`);
    } else {
      // Invalid API key - do NOT throw, do NOT log (security)
      // Just continue to next middleware (will be unauthenticated)
    }
  } catch (err) {
    // Error during verification - do NOT throw, do NOT expose error
    console.error('[AUTH API KEY] Verification error (silent):', err.message);
  }

  // Always continue regardless of API key validity
  next();
}

module.exports = authApiKey;
