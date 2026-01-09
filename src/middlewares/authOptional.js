const jwt = require('jsonwebtoken');
const User = require('../models/User');
const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Optional authentication middleware
 * Attempts JWT authentication but doesn't fail if no JWT present
 * Allows API key authentication to work as fallback
 * 
 * Use this for routes that accept BOTH JWT and API key authentication
 */
async function authOptional(req, res, next) {
  // If API key already authenticated, skip JWT check
  if (req.apiKeyUserId) {
    return next();
  }

  // Try JWT authentication
  const authHeader = req.header('Authorization');
  
  // No JWT header - continue (will rely on API key or fail in controller)
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  // JWT header present - try to authenticate
  const token = authHeader.replace('Bearer ', '');
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    
    const user = await User.findById(payload.id);
    if (user) {
      req.user = { id: user._id.toString(), phone: user.phone };
    }
    
    next();
  } catch (err) {
    next();
  }
}

module.exports = authOptional;
