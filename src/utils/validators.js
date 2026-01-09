const mongoose = require('mongoose');

function isValidPhone(phone) {
  // Simple E.164 or 10-digit check
  return typeof phone === 'string' && /^\+?\d{10,15}$/.test(phone);
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function isNonEmptyString(str) {
  return typeof str === 'string' && str.trim().length > 0;
}

module.exports = {
  isValidPhone,
  isValidObjectId,
  isNonEmptyString,
};
