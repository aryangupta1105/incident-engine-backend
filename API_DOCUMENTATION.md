# Incident Hub - Complete API Documentation

**Version:** 1.0.0  
**Last Updated:** December 31, 2024  
**Base URL:** `http://localhost:3000`

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Database Models](#database-models)
3. [Authentication APIs](#authentication-apis)
4. [Device Token APIs](#device-token-apis)
5. [API Key Management APIs](#api-key-management-apis)
6. [Incident Management APIs](#incident-management-apis)
7. [Mobile APIs](#mobile-apis)
8. [Context & Preferences APIs](#context--preferences-apis)
9. [Resolver Group APIs](#resolver-group-apis)
10. [Resolver Performance APIs](#resolver-performance-apis)
11. [Delivery System](#delivery-system)
12. [Escalation System](#escalation-system)
13. [Error Handling](#error-handling)
14. [Complete Testing Flow](#complete-testing-flow)

---

## System Overview

**Incident Hub** is a real-time incident management system with automated delivery, escalation, and multi-channel notification support.

### Key Features

#### **Phase 1: Defensive API Layer**
- ✅ Zod validation with normalization (trim, lowercase, whitespace collapse)
- ✅ Typed error classes (ValidationError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError)
- ✅ Centralized error handler with unified response format
- ✅ Pagination support with metadata

#### **Phase 2: Severity-Based Delivery**
- ✅ Push notifications for ALL severities
- ✅ Voice calls (MSG91) for HIGH/CRITICAL only
- ✅ Non-blocking delivery
- ✅ Structured logging in IncidentLog

#### **Phase 3: Delivery Reliability**
- ✅ Retry logic with MAX_RETRIES=2
- ✅ Separate retry tracking for push and call channels
- ✅ Computed `deliveryStatus` field
- ✅ Detailed logging with attempt counts

#### **Phase 4: Time-Based Auto-Escalation**
- ✅ Automatic escalation after 10 minutes (configurable)
- ✅ Single-shot escalation (only once per incident)
- ✅ Background cron job (runs every 5 minutes)
- ✅ Escalation tracking via IncidentLog

#### **Phase 5: Push Delivery Integration**
- ✅ Multi-device token support per user
- ✅ Device token registration endpoint
- ✅ Push delivery to all registered devices
- ✅ Idempotent token registration

#### **Phase 6: API Key Authentication**
- ✅ Secure API key generation (64-char, bcrypt hashed)
- ✅ API key management (create, list, revoke)
- ✅ Non-blocking authentication middleware
- ✅ Scope-limited access (incident creation only)
- ✅ Audit logging (APIKEY_CREATED, APIKEY_REVOKED, APIKEY_TRIGGER)

### Technology Stack
- **Runtime:** Node.js + Express.js
- **Database:** MongoDB with Mongoose ODM
- **Validation:** Zod schemas
- **Authentication:** JWT (jsonwebtoken) + API Keys (bcrypt)
- **Push Notifications:** FCM/Expo SDK (ready for integration)
- **Voice Calls:** MSG91 Voice API (template-based)
- **Background Jobs:** node-cron
- **Security:** bcrypt password hashing, JWT tokens, API key hashing

---

## Database Models

### User Model
```javascript
{
  _id: ObjectId,
  phone: String (unique, 10-15 digits),
  passwordHash: String (bcrypt hashed),
  name: String,
  fcmToken: String (deprecated - use deviceTokens),
  deviceTokens: [String] (multi-device support),
  refreshTokens: [String],
  isActive: Boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `phone` (unique)
- `isActive`

---

### APIKey Model
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: User, required),
  keyHash: String (bcrypt hashed, required),
  label: String (optional, user-friendly name),
  disabled: Boolean (default: false),
  createdAt: Date (default: now)
}
```

**Indexes:**
- `userId`
- `disabled`

**Security:** Plaintext keys are NEVER stored. Only bcrypt hash is persisted.

---

### Incident Model
```javascript
{
  _id: ObjectId,
  creatorId: ObjectId (ref: User, required),
  sourceId: ObjectId (ref: DataSource, required),
  categoryId: ObjectId (ref: IncidentCategory, required),
  categoryName: String (denormalized for quick access),
  summary: String (5-200 chars, required),
  description: String (max 2000 chars, optional),
  severity: Enum ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
  status: Enum ['OPEN', 'ACCEPTED', 'RESOLVED'],
  resolverGroup: [ObjectId] (ref: User),
  resolverUserIds: [ObjectId] (denormalized),
  acceptedBy: ObjectId (ref: User, nullable),
  acceptedAt: Date (nullable),
  resolvedAt: Date (nullable),
  createdAt: Date,
  updatedAt: Date
}
```

**Virtual Field:**
- `deliveryStatus` - Computed from IncidentLog entries

**Indexes:**
- `status`
- `severity`
- `createdAt` (descending)
- `resolverGroup`

---

### IncidentLog Model
```javascript
{
  _id: ObjectId,
  incidentId: ObjectId (ref: Incident, optional for API key logs),
  userId: ObjectId (ref: User, nullable),
  action: Enum [
    'CREATED',
    'ACCEPTED',
    'RESOLVED',
    'NOTIFICATION_SENT',
    'DELIVERY_ATTEMPT',
    'ESCALATION_DELIVERY',
    'APIKEY_CREATED',
    'APIKEY_REVOKED',
    'APIKEY_TRIGGER'
  ],
  metadata: Mixed (channel, status, attempts, error, etc.),
  createdAt: Date
}
```

**Indexes:**
- `incidentId` + `createdAt` (descending)
- `action`

---

### DataSource Model
```javascript
{
  _id: ObjectId,
  type: Enum ['gmail', 'viasocket', 'webhook'],
  userId: ObjectId (ref: User),
  sourceIdentifier: String
}
```

---

### IncidentCategory Model
```javascript
{
  _id: ObjectId,
  name: String (unique, lowercase),
  displayName: String
}
```

---

### UserContext Model
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: User, unique),
  meetingThresholdMins: Number,
  allowCall: Boolean,
  ignorePatterns: [String]
}
```

---

### ResolverGroup Model
```javascript
{
  _id: ObjectId,
  name: String,
  resolverIds: [ObjectId] (ref: User),
  escalationTimeoutMins: Number
}
```

---

### Notification Model
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  incidentId: ObjectId (ref: Incident),
  type: Enum ['NEW', 'ESCALATED', 'ASSIGNED', 'RESOLVED'],
  read: Boolean (default: false),
  createdAt: Date
}
```

---

## Authentication APIs

### 1. Register User

**Purpose:** Create a new user account with phone and password.

**Endpoint:** `POST /auth/register`

**Authentication:** None required

**Request Body:**
```json
{
  "name": "Alice Creator",
  "phone": "9876543210",
  "password": "password123"
}
```

**Validation Rules:**
- `name`: String, 1-100 characters
- `phone`: String, 10-15 digits, unique
- `password`: String, minimum 6 characters

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "676c1a2b3c4d5e6f7a8b9c0d",
      "name": "Alice Creator",
      "phone": "9876543210"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY3NmMxYTJiM2M0ZDVlNmY3YThiOWMwZCIsImlhdCI6MTczNTU2NzgwMCwiZXhwIjoxNzM1NTY4NzAwfQ.signature",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

**Error Response (409 - Conflict):**
```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "phone_already_registered",
    "requestId": "uuid-v4"
  }
}
```

**What It Does:**
1. Validates input using Zod schema
2. Checks if phone already exists
3. Hashes password with bcrypt
4. Creates user in database
5. Generates JWT access token (15 min expiry)
6. Generates refresh token (UUID v4)
7. Returns user data and tokens

---

### 2. Login

**Purpose:** Authenticate existing user and get access tokens.

**Endpoint:** `POST /auth/login`

**Authentication:** None required

**Request Body:**
```json
{
  "phone": "9876543210",
  "password": "password123"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "676c1a2b3c4d5e6f7a8b9c0d",
      "name": "Alice Creator",
      "phone": "9876543210"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440001"
  }
}
```

**Error Response (401 - Unauthorized):**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid_credentials",
    "requestId": "uuid-v4"
  }
}
```

**What It Does:**
1. Validates phone and password
2. Finds user by phone
3. Compares password hash with bcrypt
4. Generates new JWT access token
5. Generates new refresh token
6. Stores refresh token in user document
7. Returns tokens

---

### 3. Refresh Access Token

**Purpose:** Get a new access token using refresh token.

**Endpoint:** `POST /auth/refresh`

**Authentication:** None required (uses refresh token)

**Request Body:**
```json
{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440001"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Response (401):**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid_refresh_token",
    "requestId": "uuid-v4"
  }
}
```

**What It Does:**
1. Validates refresh token format
2. Finds user with matching refresh token
3. Generates new JWT access token
4. Returns new access token (refresh token remains valid)

---

### 4. Logout

**Purpose:** Invalidate refresh token.

**Endpoint:** `POST /auth/logout`

**Authentication:** None required (uses refresh token)

**Request Body:**
```json
{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440001"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {}
}
```

**What It Does:**
1. Finds user with matching refresh token
2. Removes refresh token from user's refreshTokens array
3. Returns success (access token remains valid until expiry)

---

## Device Token APIs

### 5. Register Device Token

**Purpose:** Register a device token for push notifications (supports multiple devices per user).

**Endpoint:** `POST /users/device-token`

**Authentication:** JWT required (`Authorization: Bearer <accessToken>`)

**Request Body:**
```json
{
  "deviceToken": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
}
```

**Validation Rules:**
- `deviceToken`: String, 1-300 characters, trimmed

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "deviceTokens": [
      "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
      "ExponentPushToken[yyyyyyyyyyyyyyyyyyyyyy]"
    ]
  }
}
```

**What It Does:**
1. Validates JWT token
2. Validates device token format
3. Checks if token already exists (idempotent)
4. Adds token to user's deviceTokens array if new
5. Returns all device tokens for user

**Use Case:** Mobile app registers token on login, supports multiple devices (phone + tablet)

---

## API Key Management APIs

### 6. Create API Key

**Purpose:** Generate a new API key for external automation (IoT, cron jobs, webhooks).

**Endpoint:** `POST /apikeys/create`

**Authentication:** JWT required

**Request Body:**
```json
{
  "label": "IoT Sensor Key"
}
```

**Validation Rules:**
- `label`: String, 1-100 characters, optional

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "apiKey": "5813684a2739b3a31a3dcea3fc9455729b713968a1b2c3d4e5f6a7b8c9d0e1f2",
    "keyId": "6954c58169262a5e4ee0d524",
    "label": "IoT Sensor Key",
    "warning": "Save this API key securely. It will not be shown again."
  }
}
```

**⚠️ CRITICAL:** The `apiKey` value is shown ONLY ONCE and cannot be retrieved again!

**What It Does:**
1. Generates random 64-character key using crypto.randomBytes(32).toString('hex')
2. Hashes key with bcrypt (10 rounds)
3. Stores only hash in database (plaintext never stored)
4. Creates IncidentLog entry with action='APIKEY_CREATED'
5. Returns plaintext key ONE TIME ONLY

**Security:**
- Plaintext key never stored in database
- bcrypt hash ensures one-way encryption
- Key shown only at creation time

---

### 7. List API Keys

**Purpose:** Get metadata of all API keys for authenticated user.

**Endpoint:** `GET /apikeys/list`

**Authentication:** JWT required

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "apiKeys": [
      {
        "_id": "6954c58169262a5e4ee0d524",
        "label": "IoT Sensor Key",
        "disabled": false,
        "createdAt": "2024-12-31T06:41:05.081Z"
      },
      {
        "_id": "6954c58169262a5e4ee0d525",
        "label": "Cron Job Key",
        "disabled": true,
        "createdAt": "2024-12-30T10:00:00.000Z"
      }
    ]
  }
}
```

**What It Does:**
1. Finds all API keys for authenticated user
2. Returns metadata only (id, label, disabled status, creation date)
3. NEVER returns plaintext keys or hashes

---

### 8. Revoke API Key

**Purpose:** Disable an API key (sets disabled=true).

**Endpoint:** `POST /apikeys/revoke`

**Authentication:** JWT required

**Request Body:**
```json
{
  "id": "6954c58169262a5e4ee0d524"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "api_key_revoked",
    "keyId": "6954c58169262a5e4ee0d524"
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "api_key_not_found",
    "requestId": "uuid-v4"
  }
}
```

**What It Does:**
1. Finds API key by ID and userId (authorization check)
2. Sets disabled=true
3. Creates IncidentLog entry with action='APIKEY_REVOKED'
4. Returns success
5. Revoked keys immediately rejected in authentication

---

## Incident Management APIs

### 9. Create Incident (JWT Authentication)

**Purpose:** Create a new incident with JWT authentication.

**Endpoint:** `POST /incidents`

**Authentication:** JWT required OR API Key (see API 13)

**Request Body:**
```json
{
  "creatorPhone": "9876543210",
  "sourceName": "gmail",
  "categoryName": "Network",
  "summary": "WiFi connectivity issue in east wing",
  "description": "Intermittent connection drops affecting 5+ users since 10 AM",
  "severity": "HIGH",
  "assigneePhones": ["9876543211", "9876543212"]
}
```

**Validation Rules:**
- `creatorPhone`: 10-15 digits (optional if using API key)
- `sourceName`: 1-100 chars, normalized (trimmed, lowercase)
- `categoryName`: 1-100 chars, normalized
- `summary`: 5-200 chars, required
- `description`: Max 2000 chars, optional
- `severity`: Enum ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
- `assigneePhones`: Array of phone numbers, optional

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "676c2a3b4c5d6e7f8a9b0c1f",
    "creatorId": "676c1a2b3c4d5e6f7a8b9c0d",
    "sourceId": "676c0a1b2c3d4e5f6a7b8c9d",
    "categoryId": "676c0a1b2c3d4e5f6a7b8c9e",
    "categoryName": "network",
    "summary": "WiFi connectivity issue in east wing",
    "description": "Intermittent connection drops affecting 5+ users since 10 AM",
    "severity": "HIGH",
    "status": "OPEN",
    "resolverGroup": ["676c1a2b3c4d5e6f7a8b9c0e", "676c1a2b3c4d5e6f7a8b9c0f"],
    "resolverUserIds": ["676c1a2b3c4d5e6f7a8b9c0e", "676c1a2b3c4d5e6f7a8b9c0f"],
    "acceptedBy": null,
    "acceptedAt": null,
    "resolvedAt": null,
    "createdAt": "2024-12-30T12:35:00.000Z",
    "updatedAt": "2024-12-30T12:35:00.000Z"
  }
}
```

**What It Does:**
1. Validates JWT token and verifies creatorPhone matches authenticated user
2. Validates request body with Zod schema
3. Maps creatorPhone → creatorId
4. Maps/creates sourceName → sourceId (DataSource)
5. Maps/creates categoryName → categoryId (IncidentCategory)
6. Resolves assigneePhones → userIds (falls back to creator if none valid)
7. Creates incident in database
8. **Triggers async delivery** (non-blocking):
   - **LOW/MEDIUM:** Push notification only
   - **HIGH/CRITICAL:** Push notification + Voice call
9. Returns incident data immediately (doesn't wait for delivery)

**Delivery Behavior by Severity:**

| Severity | Push | Voice Call | Auto-Escalation |
|----------|------|------------|-----------------|
| LOW | ✅ | ❌ | ❌ |
| MEDIUM | ✅ | ❌ | ❌ |
| HIGH | ✅ | ✅ | ✅ (10 min) |
| CRITICAL | ✅ | ✅ | ✅ (10 min) |

---

### 10. Create Incident (API Key Authentication)

**Purpose:** Create incident using API key (for automation/IoT/webhooks).

**Endpoint:** `POST /incidents`

**Authentication:** API Key required (`x-api-key: <64-char-key>`)

**Request Body:**
```json
{
  "sourceName": "webhook",
  "categoryName": "IoT",
  "summary": "Temperature sensor alert - Server room",
  "description": "Temperature exceeded 30°C threshold at 12:45 PM",
  "severity": "HIGH"
}
```

**Note:** `creatorPhone` is NOT required - automatically derived from API key's user.

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "676c2a3b4c5d6e7f8a9b0c21",
    "creatorId": "676c1a2b3c4d5e6f7a8b9c0d",
    "categoryName": "iot",
    "summary": "Temperature sensor alert - Server room",
    "severity": "HIGH",
    "status": "OPEN",
    "createdAt": "2024-12-30T12:45:00.000Z"
  }
}
```

**What It Does:**
1. Validates API key via authApiKey middleware (non-blocking)
2. If API key valid, attaches req.apiKeyUserId
3. Uses API key's user as creator (overrides creatorPhone)
4. Creates IncidentLog entry with action='APIKEY_TRIGGER'
5. Triggers delivery same as JWT-based incidents
6. Returns incident data

**Security:**
- API keys can ONLY create incidents
- API keys CANNOT list, accept, or resolve incidents
- Invalid/revoked keys silently fail (no leakage)

---

### 11. Get Active Incidents (Paginated)

**Purpose:** Get paginated list of incidents assigned to authenticated user with status=OPEN.

**Endpoint:** `GET /incidents/active?page=1&limit=20`

**Authentication:** JWT required

**Query Parameters:**
- `page`: Integer, default=1
- `limit`: Integer, default=20, max=100

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "676c2a3b4c5d6e7f8a9b0c20",
      "summary": "Production server completely down",
      "severity": "CRITICAL",
      "status": "OPEN",
      "categoryName": "infrastructure",
      "createdAt": "2024-12-30T12:40:00.000Z"
    },
    {
      "_id": "676c2a3b4c5d6e7f8a9b0c1f",
      "summary": "Database connection pool exhausted",
      "severity": "HIGH",
      "status": "OPEN",
      "categoryName": "database",
      "createdAt": "2024-12-30T12:35:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "hasMore": false
  }
}
```

**What It Does:**
1. Validates JWT token
2. Finds incidents where:
   - `status = 'OPEN'`
   - `resolverGroup` contains authenticated userId
3. Sorts by createdAt descending (newest first)
4. Applies pagination
5. Returns data + metadata (page, limit, hasMore)

---

### 12. Get All Open Incidents

**Purpose:** Get all open incidents (no pagination).

**Endpoint:** `GET /incidents`

**Authentication:** JWT required

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "676c2a3b4c5d6e7f8a9b0c20",
      "summary": "Production server completely down",
      "severity": "CRITICAL",
      "status": "OPEN",
      "createdAt": "2024-12-30T12:40:00.000Z"
    }
  ]
}
```

**What It Does:**
1. Finds all incidents with status='OPEN'
2. Returns full list (no pagination)

---

### 13. Get Incident Detail

**Purpose:** Get full incident details including delivery status.

**Endpoint:** `GET /incidents/:id`

**Authentication:** JWT required

**Example:** `GET /incidents/676c2a3b4c5d6e7f8a9b0c1f`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "676c2a3b4c5d6e7f8a9b0c1f",
    "creatorId": "676c1a2b3c4d5e6f7a8b9c0d",
    "summary": "Database connection pool exhausted",
    "description": "100% connection pool usage, queries timing out",
    "severity": "HIGH",
    "status": "OPEN",
    "categoryName": "database",
    "resolverGroup": ["676c1a2b3c4d5e6f7a8b9c0e", "676c1a2b3c4d5e6f7a8b9c0f"],
    "acceptedBy": null,
    "acceptedAt": null,
    "resolvedAt": null,
    "createdAt": "2024-12-30T12:35:00.000Z",
    "updatedAt": "2024-12-30T12:35:00.000Z",
    "deliveryStatus": {
      "push": {
        "status": "SUCCESS",
        "attempts": 2
      },
      "call": {
        "status": "SUCCESS",
        "attempts": 1
      }
    }
  }
}
```

**deliveryStatus Values:**
- `SUCCESS` - All delivery attempts succeeded
- `FAILED` - All delivery attempts failed
- `PARTIAL` - Some succeeded, some failed
- `null` - No delivery attempts yet

**What It Does:**
1. Finds incident by ID
2. Computes deliveryStatus from IncidentLog entries
3. Returns full incident data with delivery metrics

---

### 14. Get Incident Status (Automation)

**Purpose:** Get incident status for external monitoring systems.

**Endpoint:** `GET /incidents/:id/status`

**Authentication:** JWT required

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "incidentId": "676c2a3b4c5d6e7f8a9b0c1f",
    "status": "OPEN",
    "severity": "HIGH",
    "assignedTo": null,
    "updatedAt": "2024-12-30T12:35:00.000Z",
    "resolverGroup": ["676c1a2b3c4d5e6f7a8b9c0e"]
  }
}
```

**Use Case:** Integration with Jira, ServiceNow, PagerDuty, etc.

---

### 15. Accept/Acknowledge Incident

**Purpose:** Resolver accepts ownership of incident (stops auto-escalation).

**Endpoint:** `POST /incidents/:id/assign`

**Authentication:** JWT required

**Example:** `POST /incidents/676c2a3b4c5d6e7f8a9b0c1f/assign`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "676c2a3b4c5d6e7f8a9b0c1f",
    "acceptedBy": "676c1a2b3c4d5e6f7a8b9c0e",
    "acceptedAt": "2024-12-30T12:50:00.000Z",
    "status": "OPEN"
  }
}
```

**What It Does:**
1. Validates user is in incident's resolverGroup
2. Sets `acceptedBy` = authenticated userId
3. Sets `acceptedAt` = current timestamp
4. Creates IncidentLog entry with action='ACCEPTED'
5. **Stops auto-escalation** for this incident
6. Returns updated incident

---

### 16. Resolve Incident

**Purpose:** Mark incident as resolved.

**Endpoint:** `POST /incidents/:id/resolve`

**Authentication:** JWT required

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "incident_resolved"
  }
}
```

**What It Does:**
1. Validates user is in resolverGroup
2. Sets `status` = 'RESOLVED'
3. Sets `resolvedAt` = current timestamp
4. Creates IncidentLog entry with action='RESOLVED'
5. Removes from active incidents list

---

### 17. Manual Escalation

**Purpose:** Manually escalate incident (immediate delivery to all resolvers).

**Endpoint:** `POST /incidents/:id/escalate`

**Authentication:** JWT required

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "status": "ESCALATED"
  }
}
```

**What It Does:**
1. Validates incident exists and is not resolved
2. Triggers immediate delivery:
   - Push notification to ALL resolvers
   - Voice call (if HIGH/CRITICAL severity)
3. Creates IncidentLog entry with action='ESCALATION_DELIVERY'
4. Returns success

**Use Case:** Urgent situations requiring immediate attention from all team members.

---

## Mobile APIs

### 18. Register Push Token (Mobile)

**Purpose:** Register FCM/Expo push token for mobile app.

**Endpoint:** `POST /mobile/push-token`

**Authentication:** JWT required

**Request Body:**
```json
{
  "fcmToken": "ExponentPushToken[mobile-device-token-xyz]"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "push_token_registered"
  }
}
```

**What It Does:**
1. Validates JWT token
2. Updates user's fcmToken field
3. Returns success

**Note:** This is legacy - new apps should use `/users/device-token` for multi-device support.

---

### 19. Get Notifications (Mobile)

**Purpose:** Get all notifications for authenticated user.

**Endpoint:** `GET /mobile/notifications`

**Authentication:** JWT required

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "676c3a4b5c6d7e8f9a0b1c2d",
      "userId": "676c1a2b3c4d5e6f7a8b9c0e",
      "incidentId": "676c2a3b4c5d6e7f8a9b0c1e",
      "type": "NEW",
      "read": false,
      "createdAt": "2024-12-30T12:35:00.000Z"
    },
    {
      "_id": "676c3a4b5c6d7e8f9a0b1c2e",
      "incidentId": "676c2a3b4c5d6e7f8a9b0c1f",
      "type": "ESCALATED",
      "read": false,
      "createdAt": "2024-12-30T12:50:00.000Z"
    }
  ]
}
```

**Notification Types:**
- `NEW` - New incident assigned
- `ESCALATED` - Incident escalated
- `ASSIGNED` - Incident accepted by someone
- `RESOLVED` - Incident resolved

**What It Does:**
1. Finds all notifications for authenticated user
2. Sorts by createdAt descending
3. Returns notification list

---

### 20. Get Active Incidents (Mobile)

**Purpose:** Get paginated active incidents for mobile app.

**Endpoint:** `GET /mobile/incidents/active?page=1&limit=20`

**Authentication:** JWT required

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "676c2a3b4c5d6e7f8a9b0c1f",
      "summary": "Production server down",
      "severity": "CRITICAL",
      "status": "OPEN",
      "categoryName": "infrastructure",
      "createdAt": "2024-12-30T12:40:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "hasMore": false
  }
}
```

**What It Does:**
Same as `/incidents/active` but optimized for mobile response format.

---

## Context & Preferences APIs

### 21. Create/Update User Context

**Purpose:** Set user preferences for incident handling.

**Endpoint:** `POST /context`

**Authentication:** None required (uses userId in body)

**Request Body:**
```json
{
  "userId": "676c1a2b3c4d5e6f7a8b9c0e",
  "meetingThresholdMins": 30,
  "allowCall": true,
  "ignorePatterns": ["test", "staging"]
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "userId": "676c1a2b3c4d5e6f7a8b9c0e",
    "meetingThresholdMins": 30,
    "allowCall": true,
    "ignorePatterns": ["test", "staging"],
    "updatedAt": "2024-12-30T13:00:00.000Z"
  }
}
```

**What It Does:**
1. Finds or creates UserContext for userId
2. Updates preferences
3. Returns updated context

**Use Case:** User sets "Do Not Disturb" during meetings, blocks test incidents.

---

### 22. Get User Context

**Purpose:** Retrieve user preferences.

**Endpoint:** `GET /context/:userId`

**Authentication:** None required

**Example:** `GET /context/676c1a2b3c4d5e6f7a8b9c0e`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "userId": "676c1a2b3c4d5e6f7a8b9c0e",
    "meetingThresholdMins": 30,
    "allowCall": true,
    "ignorePatterns": ["test", "staging"]
  }
}
```

---

## Resolver Group APIs

### 23. Create Resolver Group

**Purpose:** Create a team/group of resolvers.

**Endpoint:** `POST /resolver-groups`

**Authentication:** None required

**Request Body:**
```json
{
  "name": "Database Team",
  "resolverIds": ["676c1a2b3c4d5e6f7a8b9c0e", "676c1a2b3c4d5e6f7a8b9c0f"],
  "escalationTimeoutMins": 15
}
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "676c4a5b6c7d8e9f0a1b2c3d",
    "name": "Database Team",
    "resolverIds": ["676c1a2b3c4d5e6f7a8b9c0e", "676c1a2b3c4d5e6f7a8b9c0f"],
    "escalationTimeoutMins": 15
  }
}
```

---

### 24. List Resolver Groups

**Purpose:** Get all resolver groups.

**Endpoint:** `GET /resolver-groups`

**Authentication:** None required

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "676c4a5b6c7d8e9f0a1b2c3d",
      "name": "Database Team",
      "resolverIds": ["676c1a2b3c4d5e6f7a8b9c0e"],
      "escalationTimeoutMins": 15
    },
    {
      "_id": "676c4a5b6c7d8e9f0a1b2c3e",
      "name": "Network Team",
      "resolverIds": ["676c1a2b3c4d5e6f7a8b9c0f"],
      "escalationTimeoutMins": 10
    }
  ]
}
```

---

## Resolver Performance APIs

### 25. Get Resolver Performance

**Purpose:** Get performance metrics for a resolver.

**Endpoint:** `GET /resolvers/:id/performance`

**Authentication:** None required

**Example:** `GET /resolvers/676c1a2b3c4d5e6f7a8b9c0e/performance`

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "resolverId": "676c1a2b3c4d5e6f7a8b9c0e",
    "totalAssigned": 25,
    "totalResolved": 20,
    "avgResolutionTimeMinutes": 45,
    "activeIncidents": 5
  }
}
```

**What It Does:**
1. Counts incidents where acceptedBy = resolverId
2. Counts resolved incidents
3. Calculates average resolution time
4. Counts currently active incidents
5. Returns metrics

---

## Delivery System

### How Delivery Works

**Trigger:** Incident creation or manual escalation

**Channels:**
1. **Push Notification** (all severities)
   - Sends to all device tokens for each resolver
   - Uses FCM/Expo SDK (stubbed, ready for integration)
   - Logs each attempt in IncidentLog

2. **Voice Call** (HIGH/CRITICAL only)
   - Uses MSG91 Voice API
   - Template-based message
   - Logs each attempt in IncidentLog

**Retry Logic:**
- MAX_RETRIES = 2
- Separate retry tracking for push and call
- Exponential backoff (optional)
- Logs all attempts with metadata

**Delivery Status Computation:**
```javascript
// Computed from IncidentLog entries
deliveryStatus: {
  push: {
    status: "SUCCESS" | "FAILED" | "PARTIAL",
    attempts: 2
  },
  call: {
    status: "SUCCESS" | "FAILED",
    attempts: 1
  }
}
```

---

## Escalation System

### Auto-Escalation

**Trigger Conditions:**
- Incident severity = HIGH or CRITICAL
- Incident status = OPEN
- Incident NOT accepted (acceptedBy = null)
- Created more than 10 minutes ago
- NOT already escalated

**Escalation Process:**
1. Background cron job runs every 5 minutes
2. Scans for eligible incidents
3. For each eligible incident:
   - Sends push notification to ALL resolvers
   - Sends voice call (HIGH/CRITICAL)
   - Creates IncidentLog entry (action='ESCALATION_DELIVERY')
   - Marks as escalated (prevents re-escalation)

**Stopping Escalation:**
- Resolver accepts incident (POST /incidents/:id/assign)
- Sets acceptedBy field
- Future escalation scans skip this incident

---

## Error Handling

### Unified Error Response Format

All errors follow this structure:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {},
    "requestId": "uuid-v4"
  }
}
```

### Error Codes

| Code | HTTP Status | Description | Example |
|------|-------------|-------------|---------|
| `VALIDATION_ERROR` | 400 | Invalid request data | Missing required field |
| `UNAUTHORIZED` | 401 | Missing/invalid auth | Invalid JWT token |
| `FORBIDDEN` | 403 | Insufficient permissions | User not in resolver group |
| `NOT_FOUND` | 404 | Resource not found | Incident ID doesn't exist |
| `CONFLICT` | 409 | Duplicate resource | Phone already registered |
| `INTERNAL_ERROR` | 500 | Server error | Database connection failed |

### Example Error Responses

**Validation Error (400):**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "name": "ZodError",
      "message": "[{\"expected\":\"string\",\"code\":\"invalid_type\",\"path\":[\"phone\"],\"message\":\"Invalid input: expected string, received undefined\"}]"
    },
    "requestId": "8e047a86-fbe8-4f46-ac1b-bab75a30354c"
  }
}
```

**Unauthorized (401):**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid_credentials",
    "requestId": "uuid-v4"
  }
}
```

**Forbidden (403):**
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Authenticated user does not match creatorPhone",
    "requestId": "uuid-v4"
  }
}
```

---

## Complete Testing Flow

### Step-by-Step Test Sequence

#### **1. Setup Users**
```bash
# Register creator
POST /auth/register
{
  "name": "Alice Creator",
  "phone": "9876543210",
  "password": "password123"
}
# Save accessToken

# Register resolver 1
POST /auth/register
{
  "name": "Bob Resolver",
  "phone": "9876543211",
  "password": "password123"
}

# Register resolver 2
POST /auth/register
{
  "name": "Carol Resolver",
  "phone": "9876543212",
  "password": "password123"
}
```

#### **2. Login**
```bash
POST /auth/login
{
  "phone": "9876543210",
  "password": "password123"
}
# Save accessToken
```

#### **3. Register Device Tokens**
```bash
POST /users/device-token
Authorization: Bearer <accessToken>
{
  "deviceToken": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
}
```

#### **4. Create API Key**
```bash
POST /apikeys/create
Authorization: Bearer <accessToken>
{
  "label": "IoT Sensor Key"
}
# Save apiKey (shown only once!)
```

#### **5. Create Incidents (JWT)**
```bash
# LOW severity
POST /incidents
Authorization: Bearer <accessToken>
{
  "creatorPhone": "9876543210",
  "sourceName": "gmail",
  "categoryName": "Network",
  "summary": "WiFi connectivity issue",
  "severity": "LOW",
  "assigneePhones": ["9876543211"]
}
# Expected: Push only, no call

# HIGH severity
POST /incidents
Authorization: Bearer <accessToken>
{
  "creatorPhone": "9876543210",
  "sourceName": "monitoring",
  "categoryName": "Database",
  "summary": "Database connection pool exhausted",
  "severity": "HIGH",
  "assigneePhones": ["9876543211", "9876543212"]
}
# Expected: Push + call, auto-escalation after 10 min
# Save incidentId
```

#### **6. Create Incident (API Key)**
```bash
POST /incidents
x-api-key: <your-64-char-api-key>
{
  "sourceName": "webhook",
  "categoryName": "IoT",
  "summary": "Temperature sensor alert",
  "severity": "HIGH"
}
# Expected: Push + call
```

#### **7. Query Incidents**
```bash
# Get active incidents
GET /incidents/active?page=1&limit=20
Authorization: Bearer <accessToken>

# Get incident detail
GET /incidents/<incidentId>
Authorization: Bearer <accessToken>
# Check deliveryStatus field
```

#### **8. Accept Incident**
```bash
POST /incidents/<incidentId>/assign
Authorization: Bearer <resolverAccessToken>
# Stops auto-escalation
```

#### **9. Resolve Incident**
```bash
POST /incidents/<incidentId>/resolve
Authorization: Bearer <resolverAccessToken>
# Status changes to RESOLVED
```

#### **10. Test Escalation**
```bash
POST /incidents/<incidentId>/escalate
Authorization: Bearer <accessToken>
# Immediate push + call to all resolvers
```

---

## Environment Variables

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/incident-hub

# JWT
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRY=15m

# MSG91 Voice API
MSG91_AUTH_KEY=your-msg91-auth-key
MSG91_SENDER_ID=your-sender-id
MSG91_ROUTE=route-code
MSG91_TEMPLATE_ID=your-template-id

# Escalation
ESCALATION_TIMEOUT_MINS=10
ESCALATION_CRON_SCHEDULE=*/5 * * * *

# Retry
MAX_RETRIES=2
```

---

## API Summary Table

| # | Endpoint | Method | Auth | Purpose |
|---|----------|--------|------|---------|
| 1 | `/auth/register` | POST | None | Register user |
| 2 | `/auth/login` | POST | None | Login user |
| 3 | `/auth/refresh` | POST | Refresh Token | Get new access token |
| 4 | `/auth/logout` | POST | Refresh Token | Logout user |
| 5 | `/users/device-token` | POST | JWT | Register device token |
| 6 | `/apikeys/create` | POST | JWT | Create API key |
| 7 | `/apikeys/list` | GET | JWT | List API keys |
| 8 | `/apikeys/revoke` | POST | JWT | Revoke API key |
| 9 | `/incidents` | POST | JWT | Create incident (JWT) |
| 10 | `/incidents` | POST | API Key | Create incident (API Key) |
| 11 | `/incidents/active` | GET | JWT | Get active incidents (paginated) |
| 12 | `/incidents` | GET | JWT | Get all open incidents |
| 13 | `/incidents/:id` | GET | JWT | Get incident detail |
| 14 | `/incidents/:id/status` | GET | JWT | Get incident status |
| 15 | `/incidents/:id/assign` | POST | JWT | Accept incident |
| 16 | `/incidents/:id/resolve` | POST | JWT | Resolve incident |
| 17 | `/incidents/:id/escalate` | POST | JWT | Manual escalation |
| 18 | `/mobile/push-token` | POST | JWT | Register push token (mobile) |
| 19 | `/mobile/notifications` | GET | JWT | Get notifications |
| 20 | `/mobile/incidents/active` | GET | JWT | Get active incidents (mobile) |
| 21 | `/context` | POST | None | Create/update user context |
| 22 | `/context/:userId` | GET | None | Get user context |
| 23 | `/resolver-groups` | POST | None | Create resolver group |
| 24 | `/resolver-groups` | GET | None | List resolver groups |
| 25 | `/resolvers/:id/performance` | GET | None | Get resolver performance |

**Total APIs: 25**

---

## Quick Reference

### Authentication Headers

**JWT:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**API Key:**
```
x-api-key: 5813684a2739b3a31a3dcea3fc9455729b713968...
```

### Severity-Based Behavior

| Severity | Push | Call | Auto-Escalate |
|----------|------|------|---------------|
| LOW | ✅ | ❌ | ❌ |
| MEDIUM | ✅ | ❌ | ❌ |
| HIGH | ✅ | ✅ | ✅ (10 min) |
| CRITICAL | ✅ | ✅ | ✅ (10 min) |

### Incident Lifecycle

```
OPEN → ACCEPTED → RESOLVED
  ↓
  └─→ (auto-escalation if HIGH/CRITICAL and not accepted within 10 min)
```

---

**End of Documentation**
