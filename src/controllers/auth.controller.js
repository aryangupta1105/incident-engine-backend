const authService = require('../services/auth.service');
const response = require('../utils/response');
const { UnauthorizedError, ForbiddenError, ConflictError } = require('../utils/errors');

async function register(req, res) {
  const { name, phone, password } = req.validated;
  const result = await authService.register({ name, phone, password });
  if (result.ok) {
    return response.success(res, { user: result.user, accessToken: result.accessToken, refreshToken: result.refreshToken });
  }
  if (result.code === 'CONFLICT') {
    throw new ConflictError(result.message || 'Phone already registered');
  }
  throw new ForbiddenError(result.message || 'Registration failed');
}

async function login(req, res) {
  const { phone, password } = req.validated;
  const result = await authService.login({ phone, password });
  if (result.ok) {
    return response.success(res, { user: result.user, accessToken: result.accessToken, refreshToken: result.refreshToken });
  }
  throw new UnauthorizedError(result.message || 'Invalid credentials');
}

async function refresh(req, res) {
  const { refreshToken } = req.validated;
  const result = await authService.refresh({ refreshToken });
  if (result.ok) {
    return response.success(res, { user: result.user, accessToken: result.accessToken, refreshToken: result.refreshToken });
  }
  throw new UnauthorizedError(result.message || 'Invalid refresh token');
}

async function logout(req, res) {
  const { refreshToken } = req.validated;
  const result = await authService.logout({ refreshToken });
  if (result.ok) {
    return response.success(res, {});
  }
  throw new UnauthorizedError(result.message || 'Invalid refresh token');
}

module.exports = {
  register,
  login,
  refresh,
  logout,
};
