const User = require('../models/User');

/**
 * Resolve an array of phone numbers to valid User IDs
 * @param {string[]} phones
 * @returns {Promise<ObjectId[]>}
 */
async function resolveAssigneeUserIds(phones) {
  if (!Array.isArray(phones) || phones.length === 0) return [];
  const users = await User.find({ phone: { $in: phones } });
  return users.map(u => u._id);
}

module.exports = { resolveAssigneeUserIds };
