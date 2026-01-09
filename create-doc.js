const fs = require('fs');

const documentation = `# Incident Hub - Complete Backend API Documentation

*Generated: December 31, 2024*
*Version: 1.0.0*

## Table of Contents
1. [System Overview](#system-overview)
2. [Architecture & Database Models](#architecture--database-models)
3. [Authentication APIs](#authentication-apis)
4. [Incident Management APIs](#incident-management-apis)
5. [Mobile APIs](#mobile-apis)
6. [Context & Resolver APIs](#context--resolver-apis)
7. [Delivery System](#delivery-system)
8. [Escalation System](#escalation-system)
9. [Error Handling](#error-handling)
10. [Environment Configuration](#environment-configuration)
11. [Testing Guide](#testing-guide)
12. [Troubleshooting](#troubleshooting)
13. [API Summary Table](#api-summary-table)

---

## System Overview

**Incident Hub** is a real-time incident management system with automated delivery and escalation mechanisms.

### Key Features

**Phase-1: Defensive API Layer**
- Zod validation with normalization (trim, lowercase, whitespace collapse)
- Typed error classes (ValidationError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError)
- Centralized error handler with unified responses
- Pagination support on active incidents endpoints

**Phase-2: Severity-Based Delivery**
- Push notifications for all severities
- Voice calls via MSG91 for HIGH/CRITICAL only
- Non-blocking delivery
- Delivery logging in IncidentLog

**Phase-3: Delivery Reliability**
- Retry logic with MAX_RETRIES=2
- Separate retry tracking for push and call
- Computed deliveryStatus field
- Detailed logging with attempt count and errors

**Phase-4: Time-Based Escalation**
- Automatic escalation after 10 minutes (configurable)
- Single-shot escalation (only once per incident)
- Background cron job scanning every 5 minutes
- Escalation tracking via IncidentLog

### Technology Stack
- Node.js + Express.js
- MongoDB with Mongoose
- Zod validation
- JWT authentication
- FCM/Expo push (stubbed)
- MSG91 Voice API (template-based)
- node-cron for background jobs

---

## Architecture & Database Models

### User Model
\`\`\`javascript
{
  phone: String (unique, 10-15 digits),
  passwordHash: String (bcrypt hashed),
  name: String,
  fcmToken: String,
  refreshTokens: [String],
  isActive: Boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
\`\`\`

### Incident Model
\`\`\`javascript
{
  creatorId: ObjectId (ref: User),
  sourceId: ObjectId (ref: DataSource),
  categoryId: ObjectId (ref: IncidentCategory),
  summary: String (5-200 chars),
  description: String (max 2000 chars),
  severity: Enum ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
  status: Enum ['OPEN', 'ACCEPTED', 'RESOLVED'],
  resolverGroup: [ObjectId] (ref: User),
  acceptedBy: ObjectId (ref: User),
  acceptedAt: Date,
  resolvedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
\`\`\`

### IncidentLog Model
\`\`\`javascript
{
  incidentId: ObjectId (ref: Incident),
  userId: ObjectId (ref: User),
  action: Enum ['CREATED', 'ACCEPTED', 'RESOLVED', 'DELIVERY_ATTEMPT', 'ESCALATION_DELIVERY'],
  metadata: {
    channel: 'PUSH' | 'CALL',
    severity: String,
    attempt: Number,
    maxAttempts: Number,
    status: 'SUCCESS' | 'FAILED',
    error: String
  },
  createdAt: Date
}
\`\`\`

### Middleware Stack
1. **validateRequest** - Zod validation with normalization
2. **authJwt** - JWT verification
3. **requireRole** - Role-based access control
4. **asyncHandler** - Async error handling
5. **errorHandler** - Centralized error handling

---

## Authentication APIs

### POST /auth/register
Register a new user account.

**Request Body:**
\`\`\`json
{
  "name": "Alice Creator",
  "phone": "6263038693",
  "password": "password123"
}
\`\`\`

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "user": {
      "id": "676c1a2b3c4d5e6f7a8b9c0d",
      "name": "Alice Creator",
      "phone": "6263038693"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440000"
  }
}
\`\`\`

**Error Response - Duplicate Phone (409):**
\`\`\`json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "phone_already_registered",
    "requestId": "req_676c5a6b7c8d9e0f1a2b3c4d"
  }
}
\`\`\`

**What It Does:**
1. Validates phone format and password length
2. Checks if phone already exists
3. Hashes password using bcrypt (10 rounds)
4. Creates user in database
5. Generates JWT access token (15min expiry)
6. Generates refresh token (UUID)
7. Returns user data + tokens

---

### POST /auth/login
Authenticate user and obtain tokens.

**Request Body:**
\`\`\`json
{
  "phone": "6263038693",
  "password": "password123"
}
\`\`\`

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "user": {
      "id": "676c1a2b3c4d5e6f7a8b9c0d",
      "name": "Alice Creator",
      "phone": "6263038693"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "550e8400-e29b-41d4-a716-446655440001"
  }
}
\`\`\`

---

### POST /auth/refresh
Obtain new access token using refresh token.

**Request Body:**
\`\`\`json
{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440001"
}
\`\`\`

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
\`\`\`

---

### POST /auth/logout
Invalidate refresh token.

**Request Body:**
\`\`\`json
{
  "refreshToken": "550e8400-e29b-41d4-a716-446655440001"
}
\`\`\`

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {}
}
\`\`\`

---

## Incident Management APIs

### POST /incidents
Create a new incident with automatic delivery.

**Authentication:** Required (JWT)

**Request Body:**
\`\`\`json
{
  "creatorPhone": "6263038693",
  "sourceName": "gmail",
  "categoryName": "Network",
  "summary": "Network outage in building D",
  "description": "No connectivity since 9am. All servers unreachable.",
  "severity": "HIGH",
  "assigneePhones": ["6263138693", "6263338693", "6263438693"]
}
\`\`\`

**Validation:**
- creatorPhone: Must match authenticated user's phone
- sourceName: 1-100 chars
- categoryName: 1-100 chars, lowercase
- summary: 5-200 chars
- description: Optional, max 2000 chars
- severity: LOW|MEDIUM|HIGH|CRITICAL
- assigneePhones: Array of 10-15 digit phones

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "_id": "676c2a3b4c5d6e7f8a9b0c1d",
    "creatorId": "676c1a2b3c4d5e6f7a8b9c0d",
    "categoryName": "network",
    "summary": "Network outage in building D",
    "severity": "HIGH",
    "status": "OPEN",
    "resolverGroup": ["676c1a2b3c4d5e6f7a8b9c0e"],
    "createdAt": "2024-12-30T12:30:00.000Z"
  }
}
\`\`\`

**What It Does:**
1. Validates all input fields
2. Verifies creatorPhone matches authenticated user
3. Resolves sourceName/categoryName to IDs (creates if not exists)
4. Resolves assigneePhones to user IDs
5. Creates incident with status OPEN
6. Logs creation in IncidentLog
7. **Triggers delivery asynchronously:**
   - Push notification to all resolvers
   - Voice call to resolvers (HIGH/CRITICAL only)
   - Retries up to 2 times per channel
   - Logs all attempts
8. Returns incident immediately (delivery continues in background)

**Delivery Behavior:**
- **LOW/MEDIUM:** Push notification only
- **HIGH/CRITICAL:** Push notification + Voice call via MSG91

---

### GET /incidents/active
Get paginated list of active (non-resolved) incidents.

**Authentication:** Required (JWT)

**Query Parameters:**
- page: Page number (default: 1)
- limit: Items per page (default: 20, max: 100)

**Example:**
\`\`\`
GET /incidents/active?page=1&limit=20
Authorization: Bearer <token>
\`\`\`

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": [
    {
      "_id": "676c2a3b4c5d6e7f8a9b0c1d",
      "summary": "Network outage in building D",
      "severity": "HIGH",
      "status": "OPEN",
      "createdAt": "2024-12-30T12:30:00.000Z",
      "categoryName": "network"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "hasMore": false
  }
}
\`\`\`

---

### GET /incidents/:id
Get detailed incident with delivery status.

**Authentication:** Required (JWT)

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "_id": "676c2a3b4c5d6e7f8a9b0c1d",
    "summary": "Network outage in building D",
    "severity": "HIGH",
    "status": "OPEN",
    "createdAt": "2024-12-30T12:30:00.000Z",
    "deliveryStatus": {
      "push": {
        "status": "SUCCESS",
        "attempts": 2
      },
      "call": {
        "status": "PARTIAL",
        "attempts": 4
      }
    }
  }
}
\`\`\`

**deliveryStatus Logic:**
- **SUCCESS:** All attempts succeeded
- **FAILED:** All attempts failed
- **PARTIAL:** Some succeeded, some failed

---

### POST /incidents/:id/assign
Accept/acknowledge incident (stops escalation).

**Authentication:** Required (JWT)

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "_id": "676c2a3b4c5d6e7f8a9b0c1d",
    "acceptedBy": "676c1a2b3c4d5e6f7a8b9c0e",
    "acceptedAt": "2024-12-30T12:35:00.000Z"
  }
}
\`\`\`

**What It Does:**
1. Sets acceptedBy to authenticated user
2. Sets acceptedAt timestamp
3. Logs ACCEPTED action
4. **Prevents future escalation**

---

### POST /incidents/:id/resolve
Mark incident as resolved.

**Authentication:** Required (JWT)

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "message": "incident_resolved"
  }
}
\`\`\`

---

### GET /incidents/:id/status
Get incident status (for automation).

**Authentication:** Required (JWT)

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "incidentId": "676c2a3b4c5d6e7f8a9b0c1d",
    "status": "OPEN",
    "severity": "HIGH",
    "updatedAt": "2024-12-30T12:30:00.000Z"
  }
}
\`\`\`

**Use Cases:**
- External monitoring systems (Jira, ServiceNow, PagerDuty)
- Automation scripts checking incident state
- Webhook callbacks
- SLA tracking

---

### POST /incidents/:id/escalate
Manually escalate incident immediately.

**Authentication:** Required (JWT)

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "status": "ESCALATED"
  }
}
\`\`\`

**What It Does:**
1. Checks if already escalated
2. Triggers immediate escalation delivery
3. Sends push + call (HIGH/CRITICAL)
4. Logs with action ESCALATION_DELIVERY

---

## Mobile APIs

### GET /mobile/notifications
Get unread notifications for resolver.

**Authentication:** Required (JWT, RESOLVER role)

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": [
    {
      "_id": "676c3a4b5c6d7e8f9a0b1c2d",
      "incidentId": "676c2a3b4c5d6e7f8a9b0c1d",
      "type": "NEW",
      "read": false,
      "createdAt": "2024-12-30T12:30:00.000Z"
    }
  ]
}
\`\`\`

---

### POST /mobile/push-token
Register FCM/Expo push token.

**Authentication:** Required (JWT, RESOLVER role)

**Request Body:**
\`\`\`json
{
  "fcmToken": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
}
\`\`\`

**Success Response (200):**
\`\`\`json
{
  "success": true,
  "data": {
    "message": "push_token_registered"
  }
}
\`\`\`

---

### GET /mobile/incidents/active
Get active incidents for resolver (paginated).

**Authentication:** Required (JWT, RESOLVER role)

**Query Parameters:** page, limit

---

### POST /mobile/incidents/:id/assign
Accept incident from mobile app.

**Authentication:** Required (JWT, RESOLVER role)

---

## Context & Resolver APIs

### POST /context
Create or update user context/preferences.

**Request Body:**
\`\`\`json
{
  "userId": "676c1a2b3c4d5e6f7a8b9c0e",
  "meetingThresholdMins": 30,
  "allowCall": true,
  "ignorePatterns": ["test", "staging"]
}
\`\`\`

---

### GET /context/:userId
Get user context.

---

### GET /resolver-groups
List all resolver groups.

---

### POST /resolver-groups
Create resolver group.

---

### GET /resolvers/:id/performance
Get resolver performance metrics.

**Success Response (200):**
\`\`\`json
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
\`\`\`

---

## Delivery System

### Push Notifications
- **Target:** All severities
- **Mechanism:** FCM/Expo (stubbed, ready for integration)
- **Retry:** Up to 2 attempts
- **Failure Conditions:** Missing FCM token, network errors

### Voice Calls
- **Target:** HIGH/CRITICAL only
- **Mechanism:** MSG91 Voice API (template-based)
- **Phone format:** 91XXXXXXXXXX (auto-formatted)
- **Retry:** Up to 2 attempts
- **Failure Conditions:** Missing phone, MSG91 API errors, insufficient credits

### Delivery Flow
\`\`\`
Incident Created (POST /incidents)
    ↓
processRawEvent() - Resolve IDs, create incident
    ↓
deliveryService.deliverIncident() - Async, non-blocking
    ↓
For each resolver in resolverGroup:
  1. attemptPushWithRetry()
     - Try push notification
     - Retry up to 2 times if failed
     - Log each attempt in IncidentLog
  
  2. attemptCallWithRetry() (HIGH/CRITICAL only)
     - Try voice call via MSG91
     - Retry up to 2 times if failed
     - Log each attempt in IncidentLog
    ↓
All delivery attempts logged
    ↓
API returns incident data (delivery continues in background)
\`\`\`

### Retry Logic
- **MAX_RETRIES:** 2
- **RETRY_DELAY:** 0ms (immediate retry)
- **Independent retries** for push and call
- **Stops if:** Success, max retries reached, or non-retryable error

### Delivery Logging
Every delivery attempt logged in IncidentLog:
\`\`\`javascript
{
  incidentId: ObjectId,
  action: 'DELIVERY_ATTEMPT',
  metadata: {
    channel: 'PUSH' | 'CALL',
    severity: 'HIGH',
    attempt: 1,
    maxAttempts: 2,
    status: 'SUCCESS' | 'FAILED',
    error: 'error_message' // if failed
  },
  createdAt: Date
}
\`\`\`

---

## Escalation System

### Configuration
\`\`\`bash
ESCALATION_DELAY_MINUTES=10      # Delay before escalation
ESCALATION_SCAN_INTERVAL_MINUTES=5  # Job scan frequency
\`\`\`

### Eligible Incidents
- Severity: HIGH or CRITICAL
- Status: OPEN
- acceptedBy: null (not acknowledged)
- createdAt > ESCALATION_DELAY_MINUTES ago
- Not escalated before (no ESCALATION_DELIVERY logs)

### Escalation Flow
\`\`\`
Background Cron Job (every 5 minutes)
    ↓
escalationService.getEscalationCandidates()
    ↓
Query incidents:
  - severity IN ['HIGH', 'CRITICAL']
  - status = 'OPEN'
  - acceptedBy = null
  - createdAt <= (now - ESCALATION_DELAY_MINUTES)
    ↓
For each candidate:
  - Check if already escalated (IncidentLog)
  - If not escalated: performEscalation()
    ↓
Send push + call to all resolvers
    ↓
Log with action ESCALATION_DELIVERY
    ↓
Single-shot (only once per incident)
\`\`\`

### Escalation Prevention
Escalation stops when:
1. **Incident acknowledged:** acceptedBy field is set
2. **Incident resolved:** status changed to RESOLVED
3. **Already escalated:** ESCALATION_DELIVERY log exists

### Manual vs Automatic Escalation
**Automatic:** After delay, background job, batch processing
**Manual:** POST /incidents/:id/escalate, immediate execution

---

## Error Handling

### Unified Error Response
\`\`\`json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": {},
    "requestId": "req_unique_id"
  }
}
\`\`\`

### Error Types
- **ValidationError (400)** - Invalid request data, Zod validation failure
- **UnauthorizedError (401)** - Missing/invalid JWT, invalid credentials
- **ForbiddenError (403)** - Insufficient permissions, creatorPhone mismatch
- **NotFoundError (404)** - Resource not found
- **ConflictError (409)** - Duplicate resource, unique constraint violation
- **InternalError (500)** - Unexpected server errors

---

## Environment Configuration

\`\`\`bash
# Server
PORT=3000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/incidentHub

# JWT Authentication
JWT_SECRET=your_jwt_secret_key_here

# MSG91 Voice API
MSG91_VOICE_URL=https://control.msg91.com/api/v5/voice/call/
MSG91_AUTH_KEY=your_msg91_auth_key
MSG91_CALLER_ID=your_verified_caller_id
MSG91_VOICE_TEMPLATE=your_template_name

# Escalation Configuration
ESCALATION_DELAY_MINUTES=10
ESCALATION_SCAN_INTERVAL_MINUTES=5
\`\`\`

### MSG91 Setup
1. Create account at https://msg91.com
2. Verify caller ID (Voice → Caller IDs)
3. Create voice template (Voice → Templates):
   - Content: \`Hello, this is an incident alert from Incident Hub. {{message}}. Please check the mobile app for details.\`
   - Variable: \`message\` (type: text)
4. Get auth key (Settings → API Keys)
5. Add credentials to .env file

---

## Testing Guide

### Complete Flow Test
\`\`\`bash
# 1. Register user
POST http://localhost:3000/auth/register
{
  "name": "Test User",
  "phone": "9876543210",
  "password": "password123"
}

# 2. Login
POST http://localhost:3000/auth/login
{
  "phone": "9876543210",
  "password": "password123"
}
# Save accessToken from response

# 3. Create HIGH incident (triggers delivery)
POST http://localhost:3000/incidents
Authorization: Bearer <accessToken>
{
  "creatorPhone": "9876543210",
  "sourceName": "gmail",
  "categoryName": "Network",
  "summary": "Critical network outage in datacenter",
  "description": "All servers unreachable since 2pm",
  "severity": "HIGH",
  "assigneePhones": ["9876543211", "9876543212"]
}

# 4. Check delivery status
GET http://localhost:3000/incidents/<incident_id>
Authorization: Bearer <accessToken>

# 5. Accept incident (stops escalation)
POST http://localhost:3000/incidents/<incident_id>/assign
Authorization: Bearer <accessToken>

# 6. Resolve incident
POST http://localhost:3000/incidents/<incident_id>/resolve
Authorization: Bearer <accessToken>
\`\`\`

### Test Scripts
\`\`\`bash
# Test MSG91 template-based call
node test-msg91-template.js

# Test complete delivery flow
node test-delivery.js

# Check console for:
# [CALL SERVICE] ✅ Call successful to 91XXXXXXXXXX
\`\`\`

### Test Escalation
\`\`\`bash
# Create HIGH incident without accepting
POST /incidents
{
  "severity": "HIGH",
  "creatorPhone": "9876543210",
  "sourceName": "monitoring",
  "categoryName": "Database",
  "summary": "Database connection pool exhausted",
  "assigneePhones": ["9876543211"]
}

# Wait 10 minutes (or configured ESCALATION_DELAY_MINUTES)
# Background job will escalate automatically

# Or manually escalate immediately:
POST /incidents/<incident_id>/escalate
Authorization: Bearer <accessToken>

# Check escalation logs
GET /incidents/<incident_id>
# Look for deliveryStatus with ESCALATION_DELIVERY logs
\`\`\`

---

## Troubleshooting

### MSG91 Call Not Received
**Symptoms:** API returns success but no call received

**Diagnosis:**
\`\`\`bash
node test-msg91-template.js
\`\`\`

**Solutions:**
- Verify template exists in MSG91 dashboard (Voice → Templates)
- Check template has voice content configured with {{message}} variable
- Verify caller ID is approved and verified
- Check account credits (insufficient credits = no call)
- Verify phone number format (should be 91XXXXXXXXXX)
- Check MSG91 dashboard for call logs

---

### Delivery Logs Show All Failed
**Symptoms:** deliveryStatus shows all FAILED for push or call

**Diagnosis:**
\`\`\`bash
node test-delivery.js
# Check server console for detailed error messages
\`\`\`

**Solutions:**
- **For push failures:**
  - Verify users have FCM tokens registered (POST /mobile/push-token)
  - Check push service implementation (currently stubbed)
  - Verify FCM credentials if implemented
  
- **For call failures:**
  - Check MSG91 credentials in .env
  - Verify MSG91_AUTH_KEY is correct
  - Verify MSG91_CALLER_ID is approved
  - Check MSG91_VOICE_TEMPLATE exists and has content
  - Verify network connectivity to MSG91 API
  - Check account credits

---

### Escalation Not Triggering
**Symptoms:** HIGH/CRITICAL incidents not escalated after 10 minutes

**Diagnosis:**
- Check server logs for escalation job execution
- Verify ESCALATION_DELAY_MINUTES in .env
- Check if incident was acknowledged (acceptedBy field)

**Solutions:**
- Restart server to reload .env variables
- Verify cron job is running (check logs every 5 minutes)
- Check incident status (must be OPEN)
- Verify escalation logs don't already exist
- Ensure acceptedBy is null

---

### Validation Errors
**Symptoms:** 400 errors with validation details

**Solutions:**
- Check request body matches schema exactly
- Remove extra fields (schemas use strict mode)
- Verify phone format (10-15 digits, numeric)
- Check severity enum values (LOW/MEDIUM/HIGH/CRITICAL)
- Verify ObjectId format (24 hex characters)

---

### Server Crashes on Error
**Symptoms:** Server exits when error occurs

**Solutions:**
- Verify all routes wrapped in asyncHandler
- Check error handler is registered last in middleware chain
- Verify typed errors are thrown (not raw Error)
- Check for unhandled promise rejections

---

## API Summary Table

| Endpoint | Method | Auth | Purpose | Delivery |
|----------|--------|------|---------|----------|
| /auth/register | POST | No | Register user | - |
| /auth/login | POST | No | Login | - |
| /auth/refresh | POST | No | Refresh token | - |
| /auth/logout | POST | No | Logout | - |
| /incidents | POST | Yes | Create incident | ✅ Push+Call |
| /incidents/active | GET | Yes | List active | - |
| /incidents/:id | GET | Yes | Get detail | - |
| /incidents/:id/assign | POST | Yes | Accept incident | - |
| /incidents/:id/resolve | POST | Yes | Resolve | - |
| /incidents/:id/status | GET | Yes | Get status | - |
| /incidents/:id/escalate | POST | Yes | Manual escalate | ✅ Push+Call |
| /mobile/notifications | GET | Yes (R) | Get notifications | - |
| /mobile/push-token | POST | Yes (R) | Register FCM | - |
| /mobile/incidents/active | GET | Yes (R) | List for resolver | - |
| /mobile/incidents/:id/assign | POST | Yes (R) | Accept from mobile | - |
| /context | POST | No | Create context | - |
| /context/:userId | GET | No | Get context | - |
| /resolver-groups | GET | No | List groups | - |
| /resolver-groups | POST | No | Create group | - |
| /resolvers/:id/performance | GET | No | Get metrics | - |

*(R) = RESOLVER role required*

---

## What the Backend Does - Complete Overview

1. **Incident Lifecycle Management**
   - Create incidents from various sources (gmail, slack, monitoring tools)
   - Track status: OPEN → ACCEPTED → RESOLVED
   - Assign to resolver groups based on category/severity
   - Log all actions in IncidentLog for audit trail

2. **Automated Delivery System**
   - Push notifications to all resolvers (all severities)
   - Voice calls to resolvers (HIGH/CRITICAL only) via MSG91
   - Retry failed deliveries up to 2 times per channel
   - Log all delivery attempts with status, attempt count, error
   - Non-blocking execution (doesn't delay incident creation)

3. **Time-Based Escalation**
   - Background job scans every 5 minutes for eligible incidents
   - Escalates HIGH/CRITICAL incidents after 10 minutes if unacknowledged
   - Single-shot escalation (no loops, only once per incident)
   - Same delivery mechanism as initial delivery (push + call)
   - Prevents escalation when incident acknowledged or resolved

4. **Delivery Tracking & Observability**
   - Every delivery attempt logged in IncidentLog
   - Computed deliveryStatus on incident detail API
   - Status per channel: SUCCESS/FAILED/PARTIAL
   - Attempt count per channel across all resolvers
   - Error messages for failed attempts

5. **Authentication & Authorization**
   - Phone-based registration (no email required)
   - JWT access tokens (15min expiry)
   - Refresh tokens (30 day expiry, stored in DB)
   - Role-based access (USER/RESOLVER)
   - Secure password hashing with bcrypt (10 rounds)

6. **Validation & Error Handling**
   - Zod validation with normalization (trim, lowercase, whitespace collapse)
   - Typed error classes (ValidationError, UnauthorizedError, etc.)
   - Unified error responses with requestId for tracking
   - Centralized error handler mapping errors to HTTP status codes
   - No stack traces exposed to clients

7. **Mobile Support**
   - Notification feed for resolvers (unread notifications)
   - FCM token registration for push notifications
   - Active incidents filtered by resolver
   - Incident assignment from mobile app
   - Role-based access (RESOLVER only)

8. **Performance Tracking**
   - Resolver metrics: assigned/resolved/avg resolution time
   - Incident logs for complete audit trail
   - Delivery success rates computed from logs
   - Active incident counts per resolver

9. **Context & Preferences**
   - User preferences for notification behavior
   - Calendar integration settings (meeting threshold)
   - Call permissions (do not disturb mode)
   - Pattern-based filtering (ignore test/staging)

10. **Resolver Group Management**
    - Create resolver groups with multiple resolvers
    - Assign incidents to groups
    - Custom escalation timeouts per group
    - Group-based routing for incidents

---

*For detailed MSG91 setup instructions, see MSG91_SETUP.md*
*For test scripts, see test-msg91-template.js and test-delivery.js*
`;

fs.writeFileSync('API_DOCUMENTATION.md', documentation, 'utf8');
console.log('✅ API Documentation created successfully!');
console.log('📄 File: API_DOCUMENTATION.md');
