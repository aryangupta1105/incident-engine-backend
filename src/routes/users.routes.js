const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const validateRequest = require('../middlewares/validateRequest');
const asyncHandler = require('../middlewares/asyncHandler');
const authJwt = require('../middlewares/authJwt');
const { deviceTokenSchema } = require('../validation/device.validation');

router.post(
  '/device-token',
  authJwt,
  validateRequest(deviceTokenSchema),
  asyncHandler(usersController.registerDeviceToken)
);

module.exports = router;
