const express = require('express');
const cors = require('cors');

const errorHandler = require('./middlewares/errorHandler');
const authApiKey = require('./middlewares/authApiKey');

const incidentRoutes = require('./routes/incidents.routes');
const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const apikeysRoutes = require('./routes/apikeys.routes');

const app = express();

// CORS configuration - allow all origins in development
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
}));
app.use(express.json());

// API key authentication middleware (runs BEFORE route handlers)
// Non-blocking: if x-api-key present and valid, attaches req.apiKeyUserId
// If absent or invalid, continues to JWT auth or unauthenticated flow
app.use(authApiKey);

// healthcheck
app.get('/health', (_, res) => res.json({ status: 'OK' }));

// core routes
app.use('/incidents', incidentRoutes);
app.use('/auth', authRoutes);
app.use('/users', usersRoutes);
app.use('/apikeys', apikeysRoutes);

// centralized error handler
app.use(errorHandler);

module.exports = app;
