const express = require('express');
const router = express.Router();
const apikeysController = require('../controllers/apikeys.controller');
const validateRequest = require('../middlewares/validateRequest');
const asyncHandler = require('../middlewares/asyncHandler');
const authJwt = require('../middlewares/authJwt');
const { createAPIKeySchema, revokeAPIKeySchema } = require('../validation/apikey.validation');

// All API key management routes require JWT authentication
router.post(
  '/create',
  authJwt,
  validateRequest(createAPIKeySchema),
  asyncHandler(apikeysController.createKey)
);

router.get(
  '/list',
  authJwt,
  asyncHandler(apikeysController.listKeys)
);

router.post(
  '/revoke',
  authJwt,
  validateRequest(revokeAPIKeySchema),
  asyncHandler(apikeysController.revokeKey)
);

module.exports = router;
