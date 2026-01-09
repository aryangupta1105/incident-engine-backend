# Incident Hub - Backend Application Documentation

**Version:** 1.0.0  
**Framework:** Node.js + Express  
**Database:** MongoDB + Mongoose  
**Last Updated:** January 2, 2026

---

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Features](#features)
5. [Database Models](#database-models)
6. [API Endpoints](#api-endpoints)
7. [Services & Business Logic](#services--business-logic)
8. [Middleware](#middleware)
9. [External Integrations](#external-integrations)
10. [File-by-File Documentation](#file-by-file-documentation)
11. [Configuration](#configuration)
12. [Development Workflow](#development-workflow)

---

## Overview

**Incident Hub Backend** is a robust incident management engine built with Node.js and Express. It provides:
- RESTful API for incident creation, assignment, and resolution
- JWT-based authentication with refresh tokens
- API key authentication for external integrations
- Multi-channel notification delivery (Push + Voice Calls)
- Automatic incident escalation
- AI-powered incident ingestion
- Resolver group management
- User context and preferences

The backend follows a **layered architecture** with clear separation of concerns:
- **Routes** → **Controllers** → **Services** → **Models**

---

## Tech Stack

### Core Technologies
- **Node.js**: Runtime environment
- **Express**: 4.22.1 - Web framework
- **MongoDB**: NoSQL database
- **Mongoose**: 8.20.4 - ODM for MongoDB

### Authentication & Security
- **jsonwebtoken**: 9.0.3 - JWT authentication
- **bcryptjs**: 3.0.3 - Password hashing
- **API Key Authentication** - Custom middleware

### External Services
- **expo-server-sdk**: 3.15.0 - Push notifications
- **firebase-admin**: 13.6.0 - Firebase integration
- **axios**: 1.13.2 - HTTP client for MSG91

### Validation & Error Handling
- **zod**: 4.2.1 - Schema validation
- **zod-validation-error**: 5.0.0 - Validation error formatting

### Background Jobs
- **agenda**: 5.0.0 - Job scheduling (escalation)
- **node-cron**: 3.0.3 - Cron jobs

### Utilities
- **dotenv**: 16.6.1 - Environment variables
- **uuid**: 13.0.0 - Unique identifiers
- **cors**: 2.8.5 - CORS middleware

---

## Project Structure

```
incident-engine-backend/
├── src/
│   ├── ai/                           # AI-powered features
│   │   ├── normalizer.js             # Normalize incident data
│   │   └── promptTemplate.js         # AI prompt templates
│   │
│   ├── config/                       # Configuration
│   │   ├── db.js                     # MongoDB connection
│   │   └── env.js                    # Environment validation
│   │
│   ├── controllers/                  # Request handlers
│   │   ├── apikeys.controller.js     # API key management
│   │   ├── auth.controller.js        # Authentication
│   │   ├── context.controller.js     # User context/preferences
│   │   ├── incidents.controller.js   # Incident operations
│   │   ├── mobile.controller.js      # Mobile-specific endpoints
│   │   ├── resolverGroups.controller.js # Resolver groups
│   │   ├── resolvers.controller.js   # Resolver management
│   │   └── users.controller.js       # User operations
│   │
│   ├── jobs/                         # Background jobs
│   │   ├── escalation.job.js         # Auto-escalation job
│   │   └── notifications.job.js      # Notification processing
│   │
│   ├── middlewares/                  # Express middleware
│   │   ├── asyncHandler.js           # Async error wrapper
│   │   ├── auth.js                   # Legacy auth
│   │   ├── authApiKey.js             # API key authentication
│   │   ├── authJwt.js                # JWT authentication
│   │   ├── authOptional.js           # Optional auth (JWT or API key)
│   │   ├── errorHandler.js           # Centralized error handler
│   │   ├── requireRole.js            # Role-based access control
│   │   ├── validate.js               # Legacy validation
│   │   └── validateRequest.js        # Zod validation middleware
│   │
│   ├── models/                       # Mongoose models
│   │   ├── APIKey.js                 # API keys
│   │   ├── DataSource.js             # Data sources (Gmail, Webhook, etc.)
│   │   ├── Incident.js               # Incidents
│   │   ├── IncidentCategory.js       # Incident categories
│   │   ├── IncidentLog.js            # Incident activity logs
│   │   ├── Notification.js           # Notifications
│   │   ├── Resolver.js               # Resolvers (on-call users)
│   │   ├── User.js                   # Users
│   │   ├── resolver_groups.model.js  # Resolver groups
│   │   └── user_context.model.js     # User preferences
│   │
│   ├── routes/                       # API routes
│   │   ├── apikeys.routes.js         # /apikeys
│   │   ├── auth.routes.js            # /auth
│   │   ├── context.routes.js         # /context
│   │   ├── dev.routes.js             # /dev (development)
│   │   ├── incidents.routes.js       # /incidents
│   │   ├── mobile.routes.js          # /mobile
│   │   ├── resolverGroups.routes.js  # /resolver-groups
│   │   ├── resolvers.routes.js       # /resolvers
│   │   └── users.routes.js           # /users
│   │
│   ├── services/                     # Business logic
│   │   ├── aiIngestion.service.js    # AI-powered incident ingestion
│   │   ├── apiKey.service.js         # API key operations
│   │   ├── auth.service.js           # Authentication logic
│   │   ├── call.service.js           # MSG91 voice calls
│   │   ├── delivery.service.js       # Multi-channel delivery
│   │   ├── escalation.service.js     # Incident escalation
│   │   ├── incidents.service.js      # Incident operations
│   │   ├── notification.service.js   # Notification management
│   │   ├── push.service.js           # Push notifications (Expo)
│   │   └── resolver.service.js       # Resolver operations
│   │
│   ├── utils/                        # Utility functions
│   │   ├── categoryResolver.js       # Category resolution
│   │   ├── errors.js                 # Custom error classes
│   │   ├── pagination.js             # Pagination helpers
│   │   ├── resolveAssignees.js       # Assignee resolution
│   │   ├── response.js               # Unified response format
│   │   ├── token.js                  # JWT token utilities
│   │   └── validators.js             # Custom validators
│   │
│   ├── validation/                   # Zod schemas
│   │   ├── auth.validation.js        # Auth schemas
│   │   ├── common.validation.js      # Common schemas
│   │   ├── device.validation.js      # Device token schemas
│   │   ├── incident.validation.js    # Incident schemas
│   │   ├── notification.validation.js # Notification schemas
│   │   └── ...                       # Other validation schemas
│   │
│   ├── app.js                        # Express app configuration
│   └── server.js                     # Server entry point
│
├── tests/                            # Test files
├── .env                              # Environment variables
├── package.json                      # Dependencies
└── README.md                         # Project readme
```

---

## Features

### 1. **Authentication & Authorization**

#### JWT Authentication
- User registration with phone and password
- Login with JWT access and refresh tokens
- Automatic token refresh
- Role-based access control (USER, ADMIN, RESOLVER)

#### API Key Authentication
- Create API keys for external integrations
- Revoke API keys
- Non-blocking authentication (JWT or API key)

### 2. **Incident Management**

#### Core Operations
- **Create Incident**: Via API or AI ingestion
- **List Incidents**: Paginated active incidents
- **Get Incident Detail**: Full incident information
- **Assign Incident**: Assign to resolver
- **Resolve Incident**: Mark as resolved
- **Escalate Incident**: Manual escalation

#### Advanced Features
- **Automatic Escalation**: Background job escalates unassigned incidents
- **Resolver Groups**: Assign incidents to groups
- **Incident Logs**: Track all incident activities
- **Severity Levels**: LOW, MEDIUM, HIGH, CRITICAL
- **Status Tracking**: OPEN, RESOLVED

### 3. **Multi-Channel Notification Delivery**

#### Push Notifications
- Expo Push Notifications via expo-server-sdk
- Multi-device token support
- Retry logic with exponential backoff
- Delivery status tracking

#### Voice Calls
- MSG91 Voice API integration
- Template-based or TTS (Text-to-Speech)
- Only for HIGH/CRITICAL incidents
- Retry logic for failed calls

#### Delivery Service
- Unified delivery orchestration
- Push to all severity levels
- Voice call for HIGH/CRITICAL
- Delivery attempt logging
- Automatic retry on network errors

### 4. **AI-Powered Incident Ingestion**

- Normalize raw event data
- Auto-resolve categories
- Auto-resolve assignees by phone
- Create data sources on-the-fly
- Fallback to creator if no assignees

### 5. **Resolver Management**

- Create resolver groups
- Add/remove resolvers from groups
- Assign incidents to groups
- Resolver performance tracking

### 6. **User Context & Preferences**

- Store user preferences
- Notification settings
- Time zone preferences
- Custom metadata

### 7. **Mobile-Specific APIs**

- Optimized endpoints for mobile apps
- Device token registration
- Mobile incident list
- Notification history

---

## Database Models

### User Model

**File:** `src/models/User.js`

```javascript
const UserSchema = new Schema({
  phone: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  name: { type: String },
  fcmToken: { type: String },                    // Legacy FCM token
  deviceTokens: { type: [String], default: [] }, // Expo push tokens (multi-device)
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
```

**Indexes:**
- `phone` (unique)
- `isActive`

**Features:**
- Stores multiple device tokens for multi-device support
- Password hashed with bcryptjs
- Supports both legacy `fcmToken` and new `deviceTokens` array

---

### Incident Model

**File:** `src/models/Incident.js`

```javascript
const IncidentSchema = new Schema({
  creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sourceId: { type: Schema.Types.ObjectId, ref: 'DataSource', required: true },
  categoryId: { type: Schema.Types.ObjectId, ref: 'IncidentCategory', required: true },
  summary: { type: String, required: true },
  description: { type: String },
  severity: { 
    type: String, 
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], 
    required: true 
  },
  status: { 
    type: String, 
    enum: ['OPEN', 'RESOLVED'], 
    default: 'OPEN' 
  },
  resolverGroup: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  acceptedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  acceptedAt: { type: Date, default: null },
  resolvedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
```

**Indexes:**
- `creatorId`, `status`, `categoryId`, `resolverGroup`, `acceptedBy`, `createdAt`, `sourceId`, `severity`

**Lifecycle:**
1. **OPEN** - Created, waiting for assignment
2. **ASSIGNED** - Accepted by resolver (`acceptedBy` set)
3. **RESOLVED** - Marked as resolved (`resolvedAt` set)

---

### IncidentLog Model

**File:** `src/models/IncidentLog.js`

Tracks all incident activities:

```javascript
const IncidentLogSchema = new Schema({
  incidentId: { type: Schema.Types.ObjectId, ref: 'Incident', required: true },
  action: { 
    type: String, 
    enum: ['CREATED', 'ASSIGNED', 'RESOLVED', 'ESCALATED', 'DELIVERY_ATTEMPT'],
    required: true 
  },
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  metadata: { type: Schema.Types.Mixed }, // Flexible metadata
  createdAt: { type: Date, default: Date.now },
});
```

**Use Cases:**
- Audit trail
- Delivery tracking (channel, status, error)
- Performance analytics

---

### APIKey Model

**File:** `src/models/APIKey.js`

```javascript
const APIKeySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  keyHash: { type: String, required: true },
  name: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  lastUsedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});
```

**Features:**
- API keys are hashed (never stored in plain text)
- Track last usage
- Can be revoked (isActive = false)

---

### DataSource Model

**File:** `src/models/DataSource.js`

```javascript
const DataSourceSchema = new Schema({
  type: { 
    type: String, 
    enum: ['gmail', 'viasocket', 'webhook'], 
    required: true 
  },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sourceIdentifier: { type: String },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});
```

**Purpose:**
- Track incident sources (Gmail, ViaSocket, Webhook)
- Associate sources with users
- Enable source-based filtering

---

## API Endpoints

### Authentication APIs

**Base Path:** `/auth`

#### POST /auth/register

Register a new user.

**Request:**
```json
{
  "name": "John Doe",
  "phone": "9876543210",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "user_id",
      "name": "John Doe",
      "phone": "9876543210"
    },
    "accessToken": "jwt_access_token",
    "refreshToken": "jwt_refresh_token"
  }
}
```

**Validation:**
- Phone: 10 digits
- Password: min 6 characters
- Name: required

---

#### POST /auth/login

Login with phone and password.

**Request:**
```json
{
  "phone": "9876543210",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "user_id",
      "name": "John Doe",
      "phone": "9876543210"
    },
    "accessToken": "jwt_access_token",
    "refreshToken": "jwt_refresh_token"
  }
}
```

---

#### POST /auth/refresh

Refresh access token using refresh token.

**Request:**
```json
{
  "refreshToken": "jwt_refresh_token"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "new_jwt_access_token",
    "refreshToken": "new_jwt_refresh_token"
  }
}
```

---

#### POST /auth/logout

Logout (invalidate refresh token).

**Request:**
```json
{
  "refreshToken": "jwt_refresh_token"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### Incident APIs

**Base Path:** `/incidents`

#### POST /incidents

Create a new incident.

**Authentication:** JWT or API Key

**Request:**
```json
{
  "summary": "Database server down",
  "description": "Production database not responding",
  "severity": "CRITICAL",
  "category": "infrastructure",
  "assigneePhones": ["9876543210", "9876543211"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "incident_id",
    "summary": "Database server down",
    "description": "Production database not responding",
    "severity": "CRITICAL",
    "status": "OPEN",
    "resolverGroup": ["user_id_1", "user_id_2"],
    "createdAt": "2026-01-02T09:00:00.000Z"
  }
}
```

**Validation:**
- `summary`: required, 5-200 chars
- `severity`: required, enum [LOW, MEDIUM, HIGH, CRITICAL]
- `category`: required, normalized to lowercase
- `assigneePhones`: optional array of phone numbers

---

#### GET /incidents/active

Get paginated list of active incidents.

**Authentication:** JWT required

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "incident_id",
      "summary": "Database server down",
      "severity": "CRITICAL",
      "status": "OPEN",
      "createdAt": "2026-01-02T09:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3,
    "hasMore": true
  }
}
```

---

#### GET /incidents/:id

Get incident detail by ID.

**Authentication:** JWT required

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "incident_id",
    "summary": "Database server down",
    "description": "Production database not responding",
    "severity": "CRITICAL",
    "status": "OPEN",
    "resolverGroup": [
      {
        "_id": "user_id",
        "name": "John Doe",
        "phone": "9876543210"
      }
    ],
    "acceptedBy": null,
    "createdAt": "2026-01-02T09:00:00.000Z"
  }
}
```

---

#### POST /incidents/:id/assign

Assign incident to current user (acknowledge).

**Authentication:** JWT required

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "incident_id",
    "acceptedBy": "user_id",
    "acceptedAt": "2026-01-02T09:05:00.000Z"
  }
}
```

**Side Effects:**
- Sets `acceptedBy` to current user
- Sets `acceptedAt` to current timestamp
- Creates incident log entry

---

#### POST /incidents/:id/resolve

Mark incident as resolved.

**Authentication:** JWT required

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "incident_id",
    "status": "RESOLVED",
    "resolvedAt": "2026-01-02T09:30:00.000Z"
  }
}
```

**Side Effects:**
- Sets `status` to RESOLVED
- Sets `resolvedAt` to current timestamp
- Creates incident log entry

---

#### POST /incidents/:id/escalate

Manually escalate incident.

**Authentication:** JWT required

**Response:**
```json
{
  "success": true,
  "message": "Incident escalated successfully"
}
```

**Side Effects:**
- Triggers escalation service
- Notifies additional resolvers
- Creates incident log entry

---

### Mobile APIs

**Base Path:** `/mobile`

#### GET /mobile/incidents/active

Get active incidents (mobile-optimized).

**Authentication:** JWT required

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "incident_id",
      "summary": "Database server down",
      "severity": "CRITICAL",
      "status": "OPEN",
      "createdAt": "2026-01-02T09:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "hasMore": true
  }
}
```

---

### User APIs

**Base Path:** `/users`

#### POST /users/device-token

Register device token for push notifications.

**Authentication:** JWT required

**Request:**
```json
{
  "deviceToken": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "deviceTokens": [
      "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
    ]
  }
}
```

**Features:**
- Idempotent (won't add duplicate tokens)
- Supports multiple devices per user
- Validates Expo push token format

---

### API Key Management

**Base Path:** `/apikeys`

#### POST /apikeys/create

Create a new API key.

**Authentication:** JWT required

**Request:**
```json
{
  "name": "Production Webhook"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "apiKey": "api_key_xxxxxxxxxxxxxxxxxxxxx",
    "name": "Production Webhook",
    "createdAt": "2026-01-02T09:00:00.000Z"
  }
}
```

**Important:** API key is only shown once. Store it securely.

---

#### GET /apikeys/list

List all API keys for current user.

**Authentication:** JWT required

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "key_id",
      "name": "Production Webhook",
      "isActive": true,
      "lastUsedAt": "2026-01-02T08:00:00.000Z",
      "createdAt": "2026-01-01T09:00:00.000Z"
    }
  ]
}
```

---

#### POST /apikeys/revoke

Revoke an API key.

**Authentication:** JWT required

**Request:**
```json
{
  "apiKey": "api_key_xxxxxxxxxxxxxxxxxxxxx"
}
```

**Response:**
```json
{
  "success": true,
  "message": "API key revoked successfully"
}
```

---

## Services & Business Logic

### Incident Service

**File:** `src/services/incidents.service.js`

Core incident operations:

```javascript
async function createIncident(payload) {
  // 1. Validate payload
  // 2. Create incident in database
  // 3. Create incident log entry
  // 4. Trigger delivery service (push + call)
  // 5. Return created incident
  
  const incident = await Incident.create({
    creatorId: payload.creatorId,
    sourceId: payload.sourceId,
    categoryId: payload.categoryId,
    summary: payload.summary,
    description: payload.description,
    severity: payload.severity,
    resolverGroup: payload.resolverGroup,
  });
  
  // Log creation
  await IncidentLog.create({
    incidentId: incident._id,
    action: 'CREATED',
    userId: payload.creatorId,
  });
  
  // Trigger delivery
  await deliverIncident(incident);
  
  return { ok: true, data: incident };
}
```

---

### Delivery Service

**File:** `src/services/delivery.service.js`

Multi-channel notification delivery with retry logic:

```javascript
async function deliverIncident(incident) {
  const { resolverGroup, severity, summary, _id: incidentId } = incident;
  
  // 1. Send push notifications to all resolvers
  for (const userId of resolverGroup) {
    await attemptPushWithRetry(userId, incident, incidentId, severity);
  }
  
  // 2. Send voice calls for HIGH/CRITICAL incidents
  if (['HIGH', 'CRITICAL'].includes(severity)) {
    const message = `Critical alert: ${summary}. Check details in app.`;
    
    for (const userId of resolverGroup) {
      const user = await User.findById(userId);
      if (user && user.phone) {
        await attemptCallWithRetry(user.phone, message, incidentId, severity);
      }
    }
  }
}
```

**Retry Logic:**
- Max 2 retries per delivery attempt
- Retry on network errors (timeout, ECONNREFUSED, 5xx)
- No retry on validation errors (missing config, invalid token)
- All attempts logged to IncidentLog

---

### Push Service

**File:** `src/services/push.service.js`

Expo Push Notifications integration:

```javascript
const { Expo } = require('expo-server-sdk');
const expo = new Expo();

async function sendPush({ userId, title, body, payload = {} }) {
  const user = await User.findById(userId);
  
  if (!user || !user.deviceTokens || user.deviceTokens.length === 0) {
    return [];
  }
  
  const messages = [];
  
  // Build messages for each device token
  for (const pushToken of user.deviceTokens) {
    if (!Expo.isExpoPushToken(pushToken)) {
      continue;
    }
    
    messages.push({
      to: pushToken,
      sound: 'default',
      title: title,
      body: body,
      data: payload,
      priority: 'high',
      channelId: 'default',
    });
  }
  
  // Send in chunks
  const chunks = expo.chunkPushNotifications(messages);
  const results = [];
  
  for (const chunk of chunks) {
    const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
    
    ticketChunk.forEach((ticket, index) => {
      const message = chunk[index];
      
      if (ticket.status === 'ok') {
        results.push({
          token: message.to,
          status: 'SUCCESS',
          ticketId: ticket.id,
        });
      } else {
        results.push({
          token: message.to,
          status: 'FAILED',
          error: ticket.message,
        });
      }
    });
  }
  
  return results;
}
```

**Features:**
- Multi-device support
- Token validation
- Batch sending (chunks)
- Delivery status tracking
- Error handling

---

### Call Service

**File:** `src/services/call.service.js`

MSG91 Voice API integration:

```javascript
async function callUser(phone, message) {
  const url = process.env.MSG91_VOICE_URL;
  const authKey = process.env.MSG91_AUTH_KEY;
  const callerId = process.env.MSG91_CALLER_ID;
  const template = process.env.MSG91_VOICE_TEMPLATE;
  
  const formattedPhone = phone.startsWith('91') ? phone : `91${phone}`;
  
  const payload = {
    caller_id: callerId,
    client_number: formattedPhone,
  };
  
  // Template-based or TTS
  if (template) {
    payload.template = template;
    payload.variables = {
      message: { type: 'text', value: message }
    };
  } else {
    payload.message = message;
    payload.voice = 'female';
    payload.language = 'en-US';
  }
  
  const response = await axios.post(url, payload, {
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      Authkey: authKey,
    },
    timeout: 10000,
  });
  
  return { ok: true, data: response.data };
}
```

**Features:**
- Template-based calls (pre-recorded)
- TTS fallback (dynamic message)
- Phone number formatting
- Timeout handling

---

### AI Ingestion Service

**File:** `src/services/aiIngestion.service.js`

Process raw events and create incidents:

```javascript
async function processRawEvent(payload) {
  // 1. Map creatorPhone => creatorId
  const creator = await User.findOne({ phone: payload.creatorPhone });
  if (!creator) return { ok: false, message: 'creator not found' };
  
  // 2. Map sourceName => sourceId (create if missing)
  let source = await DataSource.findOne({ 
    type: payload.sourceName, 
    userId: creator._id 
  });
  if (!source) {
    source = await DataSource.create({ 
      type: payload.sourceName, 
      userId: creator._id 
    });
  }
  
  // 3. Map categoryName => categoryId (create if missing)
  const { categoryId } = await resolveCategoryByName(payload.categoryName);
  
  // 4. Resolve assigneePhones => userIds
  const resolverGroup = await resolveAssigneeUserIds(payload.assigneePhones || []);
  
  // 5. Fallback to creator if no assignees
  const finalResolverGroup = resolverGroup.length > 0 
    ? resolverGroup 
    : [creator._id];
  
  // 6. Create incident
  const result = await createIncident({
    creatorId: creator._id,
    sourceId: source._id,
    categoryId,
    summary: payload.summary,
    description: payload.description,
    severity: payload.severity,
    resolverGroup: finalResolverGroup,
  });
  
  return result;
}
```

**Features:**
- Auto-resolve users by phone
- Auto-create data sources
- Auto-resolve categories
- Fallback to creator if no assignees
- Validation and error handling

---

### Escalation Service

**File:** `src/services/escalation.service.js`

Automatic incident escalation:

```javascript
async function escalateUnassignedIncidents() {
  const ESCALATION_THRESHOLD_MINUTES = 15;
  const cutoffTime = new Date(Date.now() - ESCALATION_THRESHOLD_MINUTES * 60 * 1000);
  
  // Find incidents that are OPEN, unassigned, and older than threshold
  const incidents = await Incident.find({
    status: 'OPEN',
    acceptedBy: null,
    createdAt: { $lt: cutoffTime },
  });
  
  for (const incident of incidents) {
    // Add more resolvers to resolver group
    const additionalResolvers = await findAdditionalResolvers(incident);
    
    incident.resolverGroup.push(...additionalResolvers);
    await incident.save();
    
    // Log escalation
    await IncidentLog.create({
      incidentId: incident._id,
      action: 'ESCALATED',
      metadata: { 
        reason: 'auto_escalation',
        addedResolvers: additionalResolvers.length 
      },
    });
    
    // Notify new resolvers
    await deliverIncident(incident);
  }
}
```

**Trigger:** Background job runs every 5 minutes

---

## Middleware

### JWT Authentication

**File:** `src/middlewares/authJwt.js`

```javascript
async function authJwt(req, res, next) {
  const authHeader = req.header('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ 
      ok: false, 
      message: 'Unauthorized', 
      code: 'AUTH_401' 
    });
  }
  
  const token = authHeader.replace('Bearer ', '');
  
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    
    // Attach user to request
    req.user = { 
      id: payload.id, 
      role: payload.role 
    };
    
    next();
  } catch (err) {
    return res.status(401).json({ 
      ok: false, 
      message: 'Unauthorized', 
      code: 'AUTH_401' 
    });
  }
}
```

---

### API Key Authentication

**File:** `src/middlewares/authApiKey.js`

```javascript
async function authApiKey(req, res, next) {
  const apiKey = req.header('x-api-key');
  
  if (!apiKey) {
    // No API key provided, continue to JWT auth
    return next();
  }
  
  try {
    const keyHash = hashApiKey(apiKey);
    const apiKeyDoc = await APIKey.findOne({ 
      keyHash, 
      isActive: true 
    });
    
    if (apiKeyDoc) {
      // Valid API key - attach user
      req.apiKeyUserId = apiKeyDoc.userId;
      req.user = { 
        id: apiKeyDoc.userId.toString(), 
        role: 'API_KEY' 
      };
      
      // Update last used timestamp
      apiKeyDoc.lastUsedAt = new Date();
      await apiKeyDoc.save();
    }
  } catch (err) {
    console.error('[API Key Auth] Error:', err);
  }
  
  next();
}
```

**Features:**
- Non-blocking (continues even if invalid)
- Updates last used timestamp
- Supports both JWT and API key

---

### Validation Middleware

**File:** `src/middlewares/validateRequest.js`

```javascript
function validateRequest(schema) {
  return (req, res, next) => {
    try {
      // Combine all request data
      const data = {
        ...req.body,
        ...req.query,
        ...req.params,
      };
      
      // Validate with Zod schema
      const validated = schema.parse(data);
      
      // Attach validated data to request
      req.validated = validated;
      
      next();
    } catch (err) {
      // Format Zod errors
      const formattedError = fromZodError(err);
      
      return res.status(400).json({
        success: false,
        error: {
          type: 'ValidationError',
          message: formattedError.message,
          details: formattedError.details,
        },
      });
    }
  };
}
```

**Usage:**
```javascript
router.post(
  '/incidents',
  validateRequest(createIncidentSchema),
  asyncHandler(incidentsController.createIncident)
);
```

---

### Error Handler

**File:** `src/middlewares/errorHandler.js`

Centralized error handling:

```javascript
function errorHandler(err, req, res, next) {
  console.error('[ERROR]', err);
  
  // Custom error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        type: 'ValidationError',
        message: err.message,
      },
    });
  }
  
  if (err.name === 'NotFoundError') {
    return res.status(404).json({
      success: false,
      error: {
        type: 'NotFoundError',
        message: err.message,
      },
    });
  }
  
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: {
        type: 'UnauthorizedError',
        message: err.message,
      },
    });
  }
  
  // Default error
  return res.status(500).json({
    success: false,
    error: {
      type: 'InternalServerError',
      message: 'An unexpected error occurred',
    },
  });
}
```

---

## External Integrations

### 1. MSG91 Voice API

**Purpose:** Voice call notifications for HIGH/CRITICAL incidents

**Configuration:**
```bash
MSG91_VOICE_URL=https://api.msg91.com/api/v5/voice/call
MSG91_AUTH_KEY=your_auth_key
MSG91_CALLER_ID=your_caller_id
MSG91_VOICE_TEMPLATE=template_id  # Optional
```

**Features:**
- Template-based calls (pre-recorded message)
- TTS fallback (dynamic message)
- Retry logic
- Delivery tracking

**Documentation:** [MSG91 Voice API](https://docs.msg91.com/p/tf9GTextN/e/Hd-gAMPWe/MSG91)

---

### 2. Expo Push Notifications

**Purpose:** Push notifications to mobile devices

**Configuration:**
```bash
# No API key required - uses expo-server-sdk
```

**Features:**
- Multi-device support
- Token validation
- Batch sending
- Receipt tracking

**Documentation:** [Expo Push Notifications](https://docs.expo.dev/push-notifications/overview/)

---

### 3. Firebase Admin SDK

**Purpose:** Firebase Cloud Messaging (FCM) - Legacy support

**Configuration:**
```bash
FIREBASE_SERVICE_ACCOUNT_PATH=path/to/service-account.json
```

**Note:** Currently not actively used. Expo Push is the primary notification service.

---

## Configuration

### Environment Variables

**File:** `.env`

```bash
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/incident-hub

# JWT
JWT_SECRET=your_jwt_secret_key_here
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# MSG91 Voice API
MSG91_VOICE_URL=https://api.msg91.com/api/v5/voice/call
MSG91_AUTH_KEY=your_msg91_auth_key
MSG91_CALLER_ID=your_caller_id
MSG91_VOICE_TEMPLATE=template_id

# Firebase (Optional)
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json

# Escalation
ESCALATION_THRESHOLD_MINUTES=15
ESCALATION_JOB_INTERVAL=5m
```

---

### Database Connection

**File:** `src/config/db.js`

```javascript
const mongoose = require('mongoose');

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ MongoDB connected successfully');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err);
    process.exit(1);
  }
}

module.exports = connectDB;
```

---

## Development Workflow

### Running the Server

#### Development Mode
```bash
npm run dev
```
Uses nodemon for auto-restart on file changes.

#### Production Mode
```bash
npm start
```

---

### Testing

#### Test Incident Creation
```bash
node test-delivery.js
```

#### Test MSG91 Voice Call
```bash
node test-msg91.js
```

#### Test Push Notifications
```bash
node test-push-delivery.js
```

#### Test API Key Authentication
```bash
node test-apikey.js
```

---

### Database Setup

#### Create Indexes
Indexes are automatically created on server start via Mongoose schema definitions.

#### Seed Data
```bash
# Create test users
POST /auth/register
{
  "name": "Test User",
  "phone": "9876543210",
  "password": "password123"
}

# Create API key
POST /apikeys/create
{
  "name": "Test API Key"
}
```

---

## Key Workflows

### 1. Incident Creation Flow

```
External System/User
    ↓
POST /incidents (with JWT or API Key)
    ↓
Validation (Zod schema)
    ↓
AI Ingestion Service
  - Resolve creator by phone
  - Resolve/create data source
  - Resolve/create category
  - Resolve assignees by phone
    ↓
Incident Service
  - Create incident in DB
  - Create incident log
    ↓
Delivery Service
  - Send push to all resolvers
  - Send voice call (HIGH/CRITICAL only)
    ↓
Return incident to client
```

---

### 2. Push Notification Flow

```
Incident Created
    ↓
Delivery Service
    ↓
Push Service
  - Get user device tokens
  - Validate Expo tokens
  - Build push messages
  - Send in chunks
  - Track delivery status
    ↓
Log delivery attempts
    ↓
Retry on failure (max 2 retries)
```

---

### 3. Escalation Flow

```
Background Job (every 5 minutes)
    ↓
Find unassigned incidents > 15 min old
    ↓
For each incident:
  - Find additional resolvers
  - Add to resolver group
  - Log escalation
  - Trigger delivery service
    ↓
Notify new resolvers
```

---

## Best Practices

### 1. Error Handling
- Use custom error classes (NotFoundError, ValidationError)
- Centralized error handler
- Log all errors
- Return user-friendly messages

### 2. Validation
- Use Zod schemas for all inputs
- Validate at API boundary
- Normalize data before validation
- Provide clear error messages

### 3. Authentication
- Use JWT for user authentication
- Use API keys for external integrations
- Hash sensitive data (passwords, API keys)
- Implement token refresh

### 4. Database
- Use indexes for frequently queried fields
- Use refs for relationships
- Implement soft deletes (isActive flag)
- Use transactions for critical operations

### 5. External Services
- Implement retry logic
- Log all API calls
- Handle timeouts gracefully
- Use environment variables for config

---

## Troubleshooting

### Common Issues

#### 1. MongoDB Connection Failed
- Check `MONGODB_URI` in `.env`
- Ensure MongoDB is running
- Check network connectivity

#### 2. JWT Token Invalid
- Check `JWT_SECRET` in `.env`
- Verify token expiry
- Use refresh token to get new access token

#### 3. Push Notifications Not Sent
- Verify device tokens are registered
- Check Expo push token format
- Review delivery logs in IncidentLog

#### 4. Voice Calls Not Working
- Verify MSG91 credentials in `.env`
- Check phone number format (must include country code)
- Review MSG91 API logs

#### 5. Escalation Not Working
- Check escalation job is running
- Verify `ESCALATION_THRESHOLD_MINUTES` in `.env`
- Review escalation logs

---

## Future Enhancements

### Planned Features
1. **WebSocket Integration**: Real-time incident updates
2. **Analytics Dashboard**: Incident metrics and trends
3. **SLA Management**: Track response and resolution times
4. **Multi-tenancy**: Support multiple organizations
5. **Advanced Routing**: Rule-based incident routing
6. **Integration Hub**: Connect with more external services
7. **Mobile SDK**: Native mobile SDKs for iOS/Android

---

## Support & Resources

### Documentation
- [Express Documentation](https://expressjs.com/)
- [Mongoose Documentation](https://mongoosejs.com/)
- [Zod Documentation](https://zod.dev/)
- [Expo Push Notifications](https://docs.expo.dev/push-notifications/overview/)
- [MSG91 API Documentation](https://docs.msg91.com/)

### Contact
For questions or issues, contact the development team.

---

**Last Updated:** January 2, 2026  
**Version:** 1.0.0  
**Maintained By:** Incident Hub Development Team
