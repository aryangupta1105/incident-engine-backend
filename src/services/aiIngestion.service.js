const User = require('../models/User');
const DataSource = require('../models/DataSource');
const { resolveCategoryByName } = require('../utils/categoryResolver');
const { resolveAssigneeUserIds } = require('../utils/resolveAssignees');
const { createIncident } = require('./incidents.service');

/**
 * Accepts a normalized payload, performs all lookups, and creates the incident
 * @param {Object} payload - normalized incident payload
 * @returns {Promise<Object>} result
 */
async function processRawEvent(payload) {
  if (!payload || payload.isIncident === false) {
    return { ok: false, message: 'not incident' };
  }
  // 1. Map creatorPhone => creatorId
  const creator = await User.findOne({ phone: payload.creatorPhone });
  if (!creator) return { ok: false, message: 'creator not found' };
  // 2. Map sourceName => sourceId (create if missing)
  // Map sourceName to valid DataSource type enum
  const validSourceTypes = ['gmail', 'viasocket', 'webhook'];
  const sourceType = validSourceTypes.includes(payload.sourceName) ? payload.sourceName : 'webhook';
  
  let source = await DataSource.findOne({ type: sourceType, userId: creator._id });
  if (!source) {
    source = await DataSource.create({ type: sourceType, userId: creator._id, sourceIdentifier: payload.sourceName });
  }
  // 3. Map categoryName => categoryId (create if missing)
  const { categoryId, categoryName } = await resolveCategoryByName(payload.categoryName);
  // 4. Resolve assigneePhones => userIds
  const resolverGroup = await resolveAssigneeUserIds(payload.assigneePhones || []);
  // 5. Fallback to creator if none valid
  const finalResolverGroup = resolverGroup.length > 0 ? resolverGroup : [creator._id];
  // 6. Call createIncident
  const incidentPayload = {
    creatorId: creator._id,
    sourceId: source._id,
    categoryId,
    summary: payload.summary,
    description: payload.description,
    severity: payload.severity,
    resolverGroup: finalResolverGroup,
  };
  const result = await createIncident(incidentPayload);
  // 7. Return enriched response
  return {
    ok: true,
    data: {
      ...result.data,
      categoryName,
      resolverUserIds: finalResolverGroup,
    },
  };
}

module.exports = { processRawEvent };
