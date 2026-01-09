const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const validateRequest = require('../middlewares/validateRequest');
const asyncHandler = require('../middlewares/asyncHandler');
const { registerSchema, loginSchema, refreshSchema, logoutSchema } = require('../validation/auth.validation');

router.post('/register', validateRequest(registerSchema), asyncHandler(authController.register));
router.post('/login', validateRequest(loginSchema), asyncHandler(authController.login));
router.post('/refresh', validateRequest(refreshSchema), asyncHandler(authController.refresh));
router.post('/logout', validateRequest(logoutSchema), asyncHandler(authController.logout));

module.exports = router;
