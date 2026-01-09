const response = require('../utils/response');
const { ForbiddenError, NotFoundError } = require('../utils/errors');

const incidentsService = require('../services/incidents.service');
const { processRawEvent } = require('../services/aiIngestion.service');
const { resolveCategoryByName } = require('../utils/categoryResolver');
const deliveryService = require('../services/delivery.service');

// Authenticate and authorize incident creation
async function createIncident(req, res) {
  const payload = req.validated;
  const User = require('../models/User');
  const IncidentLog = require('../models/IncidentLog');
  
  let authenticatedUserId = null;
  let authMode = null;

  if (req.user && req.user.id) {
    authenticatedUserId = req.user.id;
    authMode = 'jwt';
    
    const user = await User.findById(authenticatedUserId);
    if (!user || user.phone !== payload.creatorPhone) {
      throw new ForbiddenError('Authenticated user does not match creatorPhone');
    }
  } else if (req.apiKeyUserId) {
    authenticatedUserId = req.apiKeyUserId;
    authMode = 'apiKey';
    
    const user = await User.findById(authenticatedUserId);
    if (!user) {
      throw new ForbiddenError('API key user not found');
    }
    
    payload.creatorPhone = user.phone;
  } else {
    throw new ForbiddenError('Authentication required');
  }

  // Process raw event and create incident
  const result = await processRawEvent(payload);
  if (!result.ok) {
    throw new ForbiddenError(result.message || 'Incident creation failed');
  }

  // Log incident creation via API key
  if (authMode === 'apiKey') {
    await IncidentLog.create({
      incidentId: result.data._id,
      userId: authenticatedUserId,
      action: 'APIKEY_TRIGGER',
      metadata: {
        label: req.apiKeyLabel || 'unlabeled',
        apiKeyId: req.apiKeyId,
        severity: result.data.severity,
      },
      createdAt: new Date(),
    });
  }

  // Trigger delivery asynchronously
  deliveryService
    .deliverIncident(result.data)
    .then(() => {
      console.log(`[INCIDENT] Delivery completed for incident ${result.data._id}`);
    })
    .catch((err) => {
      console.error(`[INCIDENT] Delivery failed for incident ${result.data._id}:`, err.message);
      console.error('[INCIDENT] Error stack:', err.stack);
    });
  
  return response.success(res, result.data);
}

// List open incidents
async function listOpenIncidents(req, res) {
  // Check authentication (JWT or API key)
  if (!req.user && !req.apiKeyUserId) {
    throw new ForbiddenError('Authentication required');
  }
  
  const status = req.query.status || 'OPEN';
  const incidents = await incidentsService.listIncidentsByStatus(status);
  return response.success(res, incidents);
}

// Get incident details by id
async function getIncidentDetail(req, res) {
  // Check authentication (JWT or API key)
  if (!req.user && !req.apiKeyUserId) {
    throw new ForbiddenError('Authentication required');
  }
  
  const { id } = req.validated;
  const result = await incidentsService.getIncidentById(id);

  if (!result) {
    throw new NotFoundError('incident_not_found');
  }

  return response.success(res, result);
}

// Assign incident to user
async function assignIncident(req, res) {
  const { id } = req.validated;
  const userId = (req.user && req.user.id) || req.apiKeyUserId;
  
  if (!userId) {
    throw new ForbiddenError('Authentication required');
  }
  
  const result = await incidentsService.assignIncident(id, userId);
  if (result.ok) {
    return response.success(res, result.data);
  }
  throw new ForbiddenError(result.message || 'Assignment failed');
}

// Resolve incident
async function resolveIncident(req, res) {
  const { id } = req.validated;
  const userId = (req.user && req.user.id) || req.apiKeyUserId;
  
  if (!userId) {
    throw new ForbiddenError('Authentication required');
  }
  
  const result = await incidentsService.resolveIncident(id, userId);
  if (result.ok) {
    return response.success(res, result.data);
  }
  throw new ForbiddenError(result.message || 'Resolve failed');
}

// Get active incidents for user
async function getActiveIncidents(req, res) {
  const userId = (req.user && req.user.id) || req.apiKeyUserId;
  
  if (!userId) {
    throw new ForbiddenError('Authentication required');
  }
  
  const { page, limit } = req.validated;
  const result = await incidentsService.getActiveIncidents(userId, { page, limit });
  return response.success(res, result.data, result.meta);
}

// Get incident status
async function getIncidentStatus(req, res) {
  // Check authentication (JWT or API key)
  if (!req.user && !req.apiKeyUserId) {
    throw new ForbiddenError('Authentication required');
  }
  
  const { id } = req.validated;
  const statusObj = await incidentsService.getIncidentStatus(id);
  if (!statusObj) {
    throw new NotFoundError('NOT_FOUND');
  }
  return response.success(res, statusObj);
}

// Escalate incident
async function escalateIncident(req, res) {
  // Check authentication (JWT or API key)
  if (!req.user && !req.apiKeyUserId) {
    throw new ForbiddenError('Authentication required');
  }
  
  const { id } = req.validated;
  const { actor, note } = req.body;
  const result = await incidentsService.escalateIncident(id, actor, note);
  if (result.success) {
    return response.success(res, { status: result.status });
  }
  throw new ForbiddenError(result.error || 'CANNOT_ESCALATE');
}

module.exports = {
  createIncident,
  assignIncident,
  resolveIncident,
  getActiveIncidents,
  listOpenIncidents,
  getIncidentDetail,
  getIncidentStatus,
  escalateIncident,
};