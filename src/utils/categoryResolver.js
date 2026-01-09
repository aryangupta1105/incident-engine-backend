const IncidentCategory = require('../models/IncidentCategory');

/**
 * Normalize and resolve category name to categoryId
 * @param {string} categoryName
 * @returns {Promise<ObjectId>} categoryId
 */
async function resolveCategoryByName(categoryName) {
  const normalized = (categoryName || '').trim().toLowerCase();
  let category = await IncidentCategory.findOne({ name: normalized });
  if (!category) {
    category = await IncidentCategory.create({ name: normalized });
  }
  return { categoryId: category._id, categoryName: category.name };
}

module.exports = { resolveCategoryByName };
