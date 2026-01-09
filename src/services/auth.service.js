const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET;
const ACCESS_TOKEN_EXPIRES_IN = '6h';
const REFRESH_TOKEN_EXPIRES_IN_DAYS = 3;

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    phone: user.phone,
  };
}

async function register({ name, phone, password }) {
  try {
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return { ok: false, message: 'phone_already_registered', code: 'CONFLICT' };
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const refreshToken = uuidv4();
    const refreshTokenExpiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000);
    
    const user = new User({ 
      name, 
      phone, 
      passwordHash,
      refreshToken,
      refreshTokenExpiresAt,
      lastLoginAt: new Date()
    });
    await user.save();
    
    const accessToken = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
    console.log('[AUTH] Registration successful - userId:', user._id, 'refreshToken:', refreshToken, 'expires:', refreshTokenExpiresAt);
    
    return {
      ok: true,
      user: sanitizeUser(user),
      accessToken,
      refreshToken
    };
  } catch (error) {
    if (error.code === 11000) {
      return { ok: false, message: 'phone_already_registered', code: 'CONFLICT' };
    }
    return { ok: false, message: error.message || 'registration_failed', code: 'SERVER_ERROR' };
  }
}

async function login({ phone, password }) {
  const user = await User.findOne({ phone });
  if (!user || !user.passwordHash) {
    return { ok: false, message: 'Invalid credentials', code: 'AUTH_401' };
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return { ok: false, message: 'Invalid credentials', code: 'AUTH_401' };
  }
  
  const refreshToken = uuidv4();
  const refreshTokenExpiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000);
  
  user.lastLoginAt = new Date();
  user.refreshToken = refreshToken;
  user.refreshTokenExpiresAt = refreshTokenExpiresAt;
  await user.save();
  
  console.log('[AUTH] Login successful - userId:', user._id, 'refreshToken:', refreshToken, 'expires:', refreshTokenExpiresAt);
  
  const accessToken = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
  return {
    ok: true,
    accessToken,
    refreshToken,
    user: sanitizeUser(user),
  };
}

async function refresh({ refreshToken }) {
  console.log('[AUTH] Refresh attempt with token:', refreshToken);
  console.log('[AUTH] Token type:', typeof refreshToken, 'length:', refreshToken?.length);
  
  const user = await User.findOne({ refreshToken });
  console.log(user);
  
  if (!user) {
    console.log('[AUTH] ❌ No user found with this refresh token');
    console.log('[AUTH] Checking if ANY users exist with refreshToken field...');
    const anyUser = await User.findOne({ refreshToken: { $exists: true, $ne: null } });
    if (anyUser) {
      console.log('[AUTH] Found user with refreshToken:', anyUser._id, 'token:', anyUser.refreshToken);
    } else {
      console.log('[AUTH] ⚠️  No users in DB have refreshToken set - you need to LOGIN first');
    }
    return { ok: false, message: 'Invalid refresh token', code: 'AUTH_401' };
  }
  
  console.log('[AUTH] ✅ User found:', user._id, 'expires:', user.refreshTokenExpiresAt);
  
  if (!user.refreshTokenExpiresAt || new Date() > user.refreshTokenExpiresAt) {
    console.log('[AUTH] ❌ Refresh token expired');
    return { ok: false, message: 'Refresh token expired', code: 'AUTH_401' };
  }
  
  const accessToken = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
  console.log('[AUTH] ✅ New access token generated for user:', user._id);
  
  return { 
    ok: true, 
    accessToken,
    refreshToken,
    user: sanitizeUser(user)
  };
}

async function logout({ refreshToken }) {
  const user = await User.findOne({ refreshToken });
  if (!user) {
    return { ok: false, message: 'Invalid refresh token', code: 'AUTH_401' };
  }
  
  user.refreshToken = null;
  user.refreshTokenExpiresAt = null;
  await user.save();
  
  console.log('[AUTH] ✅ Logout successful - userId:', user._id);
  return { ok: true };
}

module.exports = {
  register,
  login,
  refresh,
  logout,
};
