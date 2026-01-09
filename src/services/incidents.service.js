const Incident = require('../models/Incident');
const IncidentLog = require('../models/IncidentLog');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { resolveCategoryByName } = require('../utils/categoryResolver');
const IncidentCategory = require('../models/IncidentCategory');
const DataSource = require('../models/DataSource');
const mongoose = require('mongoose');

// Create a new incident and log creation, then notify resolvers
async function createIncident(payload) {
  const resolverGroup = payload.resolverGroup;
  const incident = new Incident({
    creatorId: payload.creatorId,
    sourceId: payload.sourceId,
    categoryId: payload.categoryId,
    summary: payload.summary,
    description: payload.description,
    severity: payload.severity,
    resolverGroup,
    status: 'OPEN',
  });
  await incident.save();
  await IncidentLog.create({
    incidentId: incident._id,
    userId: payload.creatorId,
    action: 'CREATED',
    createdAt: new Date(),
  });
  for (const userId of resolverGroup) {
    await Notification.create({
      userId,
      incidentId: incident._id,
      type: 'NEW',
      read: false,
      createdAt: new Date(),
    });
  }
  return {
    ok: true,
    data: {
      ...incident.toObject(),
      resolverGroup,
    },
  };
}

// List incidents by status (e.g., OPEN)
async function listIncidentsByStatus(status) {
  // Retrieve incidents by status and sort by occurredAt in descending order
  return Incident.find({ status }).sort({ occurredAt: -1 });
}

// Get incident by id
async function getIncident(id) {
  return Incident.findById(id);
}

// Get detailed incident by id with category name lookup and delivery status
async function getIncidentById(incidentId) {
  if (!mongoose.Types.ObjectId.isValid(incidentId)) return null;
  const incident = await Incident.findById(incidentId);
  if (!incident) return null;

  const incidentObj = incident.toObject();
  
  // Lookup category name
  let categoryName = null;
  if (incidentObj.categoryId) {
    const category = await IncidentCategory.findById(incidentObj.categoryId);
    categoryName = category ? category.name : null;
  }

  // Lookup source name
  let sourceName = null;
  if (incidentObj.sourceId) {
    const source = await DataSource.findById(incidentObj.sourceId);
    sourceName = source ? source.name : null;
  }

  // Populate acceptedBy user data
  let acceptedByUser = null;
  if (incidentObj.acceptedBy) {
    const user = await User.findById(incidentObj.acceptedBy);
    if (user) {
      acceptedByUser = {
        _id: user._id,
        name: user.name,
        phone: user.phone,
      };
    }
  }

  // Compute delivery status from logs
  const deliveryLogs = await IncidentLog.find({
    incidentId,
    action: 'DELIVERY_ATTEMPT',
  }).sort({ createdAt: 1 });

  const pushLogs = deliveryLogs.filter(log => log.metadata?.channel === 'PUSH');
  const callLogs = deliveryLogs.filter(log => log.metadata?.channel === 'CALL');

  function computeChannelStatus(logs) {
    if (logs.length === 0) return { status: null, attempts: 0 };
    const hasSuccess = logs.some(log => log.metadata?.status === 'SUCCESS');
    const attempts = logs.length;
    if (hasSuccess) return { status: 'SUCCESS', attempts };
    const allFailed = logs.every(log => log.metadata?.status === 'FAILED');
    if (allFailed) return { status: 'FAILED', attempts };
    return { status: 'PARTIAL', attempts };
  }

  const deliveryStatus = {
    push: computeChannelStatus(pushLogs),
    call: computeChannelStatus(callLogs),
  };

  return {
    _id: incidentObj._id,
    summary: incidentObj.summary,
    description: incidentObj.description,
    severity: incidentObj.severity,
    status: incidentObj.status,
    creatorId: incidentObj.creatorId,
    categoryId: incidentObj.categoryId,
    categoryName,
    sourceId: incidentObj.sourceId,
    sourceName,
    resolverGroup: incidentObj.resolverGroup || [],
    acceptedBy: acceptedByUser,
    acceptedAt: incidentObj.acceptedAt || null,
    resolvedAt: incidentObj.resolvedAt || null,
    createdAt: incidentObj.createdAt,
    updatedAt: incidentObj.updatedAt,
    deliveryStatus,
  };
}

// Accept incident if not already accepted (Phase-12 persistent notification)
// Accept/assign incident (acceptance and assignment are the same)
async function assignIncident(incidentId, userId) {
  // Check if incident exists and is not already accepted
  const incident = await Incident.findById(incidentId);
  if (!incident) return { ok: false, message: 'not_found' };
  if (incident.acceptedBy) return { ok: false, message: 'already accepted' };
  // Only allow users in resolverGroup to accept
  if (!incident.resolverGroup.map(id => id.toString()).includes(userId.toString())) {
    return { ok: false, message: 'user_not_in_resolver_group' };
  }
  incident.acceptedBy = userId;
  incident.acceptedAt = new Date();
  await incident.save();
  await IncidentLog.create({
    incidentId: incident._id,
    userId,
    action: 'ACCEPTED',
    createdAt: new Date(),
  });
  // Remove all notifications for this incident
  await Notification.deleteMany({ incidentId: incident._id });
  return { ok: true, data: { ...incident.toObject() } };
}

// Get all OPEN incidents for resolver with persistent notification logic
// Get all active (OPEN) incidents for a user with pagination
async function getActiveIncidents(userId, { page = 1, limit = 20 } = {}) {
  // Retrieve incidents by status and pagination
  const skip = (page - 1) * limit;
  const incidents = await Incident.find({
    status: 'OPEN',
    $or: [
      { resolverGroup: userId, acceptedBy: null },
      { acceptedBy: userId },
      { creatorId: userId },
    ],
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1);

  const hasMore = incidents.length > limit;
  const data = hasMore ? incidents.slice(0, limit) : incidents;

  return {
    ok: true,
    data,
    meta: {
      page,
      limit,
      hasMore,
    },
  };
}

// PHASE-4: Get incident status for automation
async function getIncidentStatus(id) {
  // Retrieve incident status by id
  const incident = await Incident.findById(id);
  if (!incident) return null;
  return {
    incidentId: incident._id,
    status: incident.status,
    assignedTo: incident.assignedTo,
    updatedAt: incident.updatedAt,
    severity: incident.severity,
    resolverGroup: incident.resolverGroup,
  };
}

// PHASE-4: Escalate incident if status is OPEN or ASSIGNED
async function escalateIncident(id, actor, note) {
  // Escalate incident if status is OPEN or ASSIGNED
  const result = await Incident.updateOne(
    { _id: id, status: { $in: ['OPEN', 'ASSIGNED'] } },
    { $set: { status: 'ESCALATED', updatedAt: new Date() } }
  );
  if (result.modifiedCount === 1) {
    await logIncidentAction(id, 'ESCALATED', actor || 'SYSTEM', note);
    // Phase-11: queue notification for all resolvers in group
    const incident = await Incident.findById(id);
    if (incident.resolverGroup && incident.resolverGroup.length > 0) {
      for (const resolverId of incident.resolverGroup) {
        await notificationsService.queueNotification(resolverId, incident, 'ESCALATE');
      }
    }
    return { success: true, status: 'ESCALATED' };
  } else {
    return { success: false, error: 'CANNOT_ESCALATE' };
  }
}

// Resolve incident if status is ASSIGNED
// Resolve incident (only allowed if acceptedBy === userId)
async function resolveIncident(incidentId, userId) {
  // Check if incident exists and is not already resolved
  const incident = await Incident.findById(incidentId);
  if (!incident) return { ok: false, message: 'not_found' };
  if (incident.status === 'RESOLVED') {
    return { ok: false, message: 'already_resolved' };
  }
  // Only allow users who accepted the incident to resolve it
  if (!incident.acceptedBy || incident.acceptedBy.toString() !== userId.toString()) {
    return { ok: false, message: 'not_accepted_by_user' };
  }
  incident.status = 'RESOLVED';
  incident.resolvedAt = new Date();
  await incident.save();
  await IncidentLog.create({
    incidentId: incident._id,
    userId,
    action: 'RESOLVED',
    createdAt: new Date(),
  });
  // Clear all notifications for this incident
  await Notification.deleteMany({ incidentId: incident._id });
  return { ok: true };
}

// Log an action in the incident timeline
async function logIncidentAction(incidentId, action, actor, note) {
  // Create a new incident log entry
  const log = new IncidentLog({
    incidentId,
    action,
    actor,
    note,
    timestamp: new Date(),
  });
  await log.save();
  return log;
}

module.exports = {
  createIncident,
  listIncidentsByStatus,
  getIncident,
  getIncidentById,
  assignIncident,
  resolveIncident,
  logIncidentAction,
  getIncidentStatus,
  escalateIncident,
  getActiveIncidents,
};