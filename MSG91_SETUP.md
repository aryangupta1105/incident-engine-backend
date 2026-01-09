# MSG91 Voice API Setup Guide

## Current Issue
MSG91 Voice API requires a **template-based approach**, not direct message text. The API was returning 500 errors because we were using the wrong payload format.

## Setup Steps

### 1. Create Voice Template in MSG91 Dashboard

1. Go to: https://control.msg91.com/voice/templates
2. Click "Create Template"
3. Template content example:
   ```
   Hello, this is an incident alert from Incident Hub. {{message}}
   ```
4. Add a variable named `message` (type: text)
5. Save the template and note the **template name**

### 2. Update .env File

Add the template name to your `.env` file:

```bash
# MSG91 Voice API Configuration
MSG91_VOICE_URL=https://control.msg91.com/api/v5/voice/call/
MSG91_AUTH_KEY=your_auth_key_here
MSG91_CALLER_ID=your_verified_caller_id
MSG91_VOICE_TEMPLATE=your_template_name_here
```

### 3. Verify Caller ID

1. Go to: https://control.msg91.com/voice/caller-ids
2. Ensure your caller ID is **verified/approved**
3. If not verified, complete the verification process

### 4. Check Account Credits

1. Go to: https://control.msg91.com/wallet
2. Ensure you have sufficient credits for voice calls
3. Voice calls consume more credits than SMS

## Testing

### Test 1: Direct MSG91 API Test
```bash
node test-msg91-template.js
```

This will:
- Show your MSG91 configuration
- Attempt a test call to your phone
- Display detailed error messages if it fails

### Test 2: Full Delivery Flow Test
```bash
node test-delivery.js
```

This will:
- Find the latest incident
- Show resolver group users
- Trigger delivery (push + call)
- Display delivery logs

### Test 3: Create Incident via API
```bash
POST http://localhost:3000/incidents
Authorization: Bearer <your_token>

{
  "creatorPhone": "6263038693",
  "sourceName": "gmail",
  "categoryName": "Network",
  "summary": "Network outage in building D",
  "description": "No connectivity since 9am",
  "severity": "HIGH",
  "assigneePhones": ["6263038693", "6263338693", "6263438693"]
}
```

Check server console for delivery logs:
```
[CALL SERVICE] Attempting call to 916263038693
[CALL SERVICE] ✅ Call successful to 916263038693
```

## Troubleshooting

### Error: "Something went wrong..."
- **Cause:** Template not configured or caller ID not verified
- **Fix:** Create template in MSG91 dashboard and add to .env

### Error: "voice_config_missing"
- **Cause:** Missing environment variables
- **Fix:** Check .env file has all MSG91_* variables

### Error: "Request failed with status code 401"
- **Cause:** Invalid auth key
- **Fix:** Regenerate auth key in MSG91 dashboard

### Error: "Request failed with status code 403"
- **Cause:** Caller ID not verified or insufficient credits
- **Fix:** Verify caller ID and top up credits

### No call received but API returns success
- **Cause:** Phone number format issue
- **Fix:** Ensure phone is in format `916263038693` (country code + number)

## API Payload Format

### With Template (Recommended)
```javascript
{
  "template": "your_template_name",
  "caller_id": "91999999999",
  "client_number": "916263038693",
  "variables": {
    "message": {
      "type": "text",
      "value": "Critical alert: Network outage in building D"
    }
  }
}
```

### Without Template (May not work)
```javascript
{
  "caller_id": "91999999999",
  "client_number": "916263038693",
  "message": "Critical alert: Network outage in building D",
  "short_url": false,
  "prompt_for_input": false
}
```

## Environment Variables Required

```bash
MSG91_VOICE_URL=https://control.msg91.com/api/v5/voice/call/
MSG91_AUTH_KEY=<your_auth_key>
MSG91_CALLER_ID=<your_verified_caller_id>
MSG91_VOICE_TEMPLATE=<your_template_name>  # Optional but recommended
```

## Next Steps

1. Create voice template in MSG91 dashboard
2. Add `MSG91_VOICE_TEMPLATE` to .env
3. Run `node test-msg91-template.js`
4. If successful, test full flow with `node test-delivery.js`
5. Create incident via API and verify call is received
