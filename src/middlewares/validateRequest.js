// @ts-nocheck
const { ValidationError } = require('../utils/errors');
const { normalizeCategoryName, collapseWhitespace } = require('../validation/common.validation');

function normalizeValue(key, value) {
  if (value === undefined || value === null) return value;
  if (typeof value === 'string') {
    if (key === 'categoryName') return normalizeCategoryName(value);
    return collapseWhitespace(value);
  }
  if (Array.isArray(value)) {
    return value.map(item => normalizeValue(key, item));
  }
  return value;
}

function normalizePayload(req) {
  const combined = { ...req.body, ...req.params, ...req.query };
  const normalized = {};
  for (const key of Object.keys(combined)) {
    normalized[key] = normalizeValue(key, combined[key]);
  }
  return normalized;
}

function validateRequest(schema) {
  return (req, _res, next) => {
    const normalized = normalizePayload(req);
    const parsed = schema.safeParse(normalized);
    if (!parsed.success) {
      throw new ValidationError('Validation failed', parsed.error);
    }
    req.validated = parsed.data;
    return next();
  };
}

module.exports = validateRequest;
