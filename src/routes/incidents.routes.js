const router = require('express').Router();
const incidentsController = require('../controllers/incidents.controller');
const authJwt = require('../middlewares/authJwt');
const authOptional = require('../middlewares/authOptional');
const validateRequest = require('../middlewares/validateRequest');
const asyncHandler = require('../middlewares/asyncHandler');
const {
  createIncidentSchema,
  incidentIdParamSchema,
  activeIncidentsQuerySchema,
} = require('../validation/incident.validation');

router.post('/', authOptional, validateRequest(createIncidentSchema), asyncHandler(incidentsController.createIncident));
router.get('/active', authOptional, validateRequest(activeIncidentsQuerySchema), asyncHandler(incidentsController.getActiveIncidents));
router.get('/', authOptional, asyncHandler(incidentsController.listOpenIncidents));
router.get('/:id', authOptional, validateRequest(incidentIdParamSchema), asyncHandler(incidentsController.getIncidentDetail));

router.post('/:id/assign', authOptional, validateRequest(incidentIdParamSchema), asyncHandler(incidentsController.assignIncident));
router.post('/:id/resolve', authOptional, validateRequest(incidentIdParamSchema), asyncHandler(incidentsController.resolveIncident));

router.get('/:id/status', authOptional, validateRequest(incidentIdParamSchema), asyncHandler(incidentsController.getIncidentStatus));
router.post('/:id/escalate', authOptional, validateRequest(incidentIdParamSchema), asyncHandler(incidentsController.escalateIncident));

module.exports = router;
