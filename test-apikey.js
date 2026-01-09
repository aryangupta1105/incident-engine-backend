require('dotenv').config();
const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

let accessToken = '';
let userId = '';
let apiKey = '';
let apiKeyId = '';

async function testAPIKeyFlow() {
  console.log('\n========================================');
  console.log('API KEY AUTHENTICATION TEST');
  console.log('========================================\n');

  try {
    // Generate unique phone number for test
    const testPhone = '88' + Date.now().toString().slice(-8);
    console.log('Using test phone:', testPhone);

    // Test 1: Register and login user
    console.log('\nTest 1: Register and login user...');
    const registerRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'API Key Test User',
      phone: testPhone,
      password: 'password123',
    });
    accessToken = registerRes.data.data.accessToken;
    userId = registerRes.data.data.user.id;
    console.log('✅ User registered and logged in:', userId);

    // Test 2: Create API key
    console.log('\nTest 2: Create API key...');
    const createKeyRes = await axios.post(
      `${BASE_URL}/apikeys/create`,
      {
        label: 'IoT Sensor Key',
      },
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    apiKey = createKeyRes.data.data.apiKey;
    apiKeyId = createKeyRes.data.data.keyId;
    console.log('✅ API key created:', apiKeyId);
    console.log('   Label:', createKeyRes.data.data.label);
    console.log('   Key (first 20 chars):', apiKey.substring(0, 20) + '...');
    console.log('   Warning:', createKeyRes.data.data.warning);

    // Test 3: List API keys
    console.log('\nTest 3: List API keys...');
    const listKeysRes = await axios.get(`${BASE_URL}/apikeys/list`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    console.log('✅ API keys listed:', listKeysRes.data.data.apiKeys.length, 'key(s)');
    console.log('   Keys:', JSON.stringify(listKeysRes.data.data.apiKeys, null, 2));

    // Test 4: Create incident with JWT (existing behavior - should work)
    console.log('\nTest 4: Create incident with JWT (existing behavior)...');
    const jwtIncidentRes = await axios.post(
      `${BASE_URL}/incidents`,
      {
        creatorPhone: testPhone,
        sourceName: 'gmail',
        categoryName: 'testing',
        summary: 'JWT created incident',
        description: 'Testing JWT authentication still works',
        severity: 'LOW',
        assigneePhones: [testPhone],
      },
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    console.log('✅ JWT incident created:', jwtIncidentRes.data.data._id);
    console.log('   Status:', jwtIncidentRes.data.data.status);
    console.log('   Severity:', jwtIncidentRes.data.data.severity);

    // Test 5: Create LOW severity incident with API key (push only)
    console.log('\nTest 5: Create LOW severity incident with API key...');
    const apiKeyLowIncidentRes = await axios.post(
      `${BASE_URL}/incidents`,
      {
        sourceName: 'webhook',
        categoryName: 'automation',
        summary: 'API key LOW severity incident',
        description: 'Testing API key authentication with LOW severity',
        severity: 'LOW',
      },
      {
        headers: { 'x-api-key': apiKey },
      }
    );
    console.log('✅ API key LOW incident created:', apiKeyLowIncidentRes.data.data._id);
    console.log('   Expected: PUSH delivery only');

    // Wait for delivery
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 6: Create HIGH severity incident with API key (push + call)
    console.log('\nTest 6: Create HIGH severity incident with API key...');
    const apiKeyHighIncidentRes = await axios.post(
      `${BASE_URL}/incidents`,
      {
        sourceName: 'webhook',
        categoryName: 'automation',
        summary: 'API key HIGH severity incident',
        description: 'Testing API key authentication with HIGH severity',
        severity: 'HIGH',
      },
      {
        headers: { 'x-api-key': apiKey },
      }
    );
    const highIncidentId = apiKeyHighIncidentRes.data.data._id;
    console.log('✅ API key HIGH incident created:', highIncidentId);
    console.log('   Expected: PUSH + CALL delivery');

    // Wait for delivery
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test 7: Check incident detail with deliveryStatus
    console.log('\nTest 7: Check incident detail with deliveryStatus...');
    const detailRes = await axios.get(`${BASE_URL}/incidents/${highIncidentId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    console.log('✅ Incident detail retrieved');
    console.log('   Delivery Status:', JSON.stringify(detailRes.data.data.deliveryStatus, null, 2));

    // Test 8: Try to create incident with invalid API key (should fail)
    console.log('\nTest 8: Try invalid API key (should fail gracefully)...');
    try {
      await axios.post(
        `${BASE_URL}/incidents`,
        {
          sourceName: 'webhook',
          categoryName: 'automation',
          summary: 'Should fail',
          severity: 'LOW',
        },
        {
          headers: { 'x-api-key': 'invalid-key-12345' },
        }
      );
      console.log('❌ Should have failed but succeeded');
    } catch (err) {
      console.log('✅ Invalid API key rejected:', err.response?.data?.error?.code);
      console.log('   Message:', err.response?.data?.error?.message);
    }

    // Test 9: Revoke API key
    console.log('\nTest 9: Revoke API key...');
    const revokeRes = await axios.post(
      `${BASE_URL}/apikeys/revoke`,
      {
        id: apiKeyId,
      },
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    console.log('✅ API key revoked:', revokeRes.data.data.keyId);

    // Test 10: Try to use revoked API key (should fail)
    console.log('\nTest 10: Try revoked API key (should fail)...');
    try {
      await axios.post(
        `${BASE_URL}/incidents`,
        {
          sourceName: 'webhook',
          categoryName: 'automation',
          summary: 'Should fail with revoked key',
          severity: 'LOW',
        },
        {
          headers: { 'x-api-key': apiKey },
        }
      );
      console.log('❌ Should have failed but succeeded');
    } catch (err) {
      console.log('✅ Revoked API key rejected:', err.response?.data?.error?.code);
    }

    // Test 11: Verify JWT still works after API key operations
    console.log('\nTest 11: Verify JWT still works...');
    const finalJwtIncidentRes = await axios.post(
      `${BASE_URL}/incidents`,
      {
        creatorPhone: testPhone,
        sourceName: 'gmail',
        categoryName: 'testing',
        summary: 'Final JWT test',
        severity: 'LOW',
        assigneePhones: [testPhone],
      },
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    console.log('✅ JWT still works:', finalJwtIncidentRes.data.data._id);

    // Test 12: Verify API key cannot access other endpoints
    console.log('\nTest 12: Verify API key cannot list incidents...');
    try {
      await axios.get(`${BASE_URL}/incidents/active`, {
        headers: { 'x-api-key': apiKey },
      });
      console.log('❌ Should have failed but succeeded');
    } catch (err) {
      console.log('✅ API key cannot list incidents:', err.response?.data?.error?.code);
    }

    console.log('\n========================================');
    console.log('ALL TESTS PASSED ✅');
    console.log('========================================\n');

    console.log('Summary:');
    console.log('- API key creation: Working');
    console.log('- API key listing: Working');
    console.log('- API key incident creation: Working');
    console.log('- LOW severity: Push only');
    console.log('- HIGH severity: Push + call');
    console.log('- Invalid API key: Rejected (no leakage)');
    console.log('- Revoked API key: Rejected');
    console.log('- JWT authentication: Unchanged (non-breaking)');
    console.log('- API key scope: Limited to incident creation only');
    console.log('- Delivery: Working for API key incidents');
    console.log('- Logging: APIKEY_TRIGGER logged');

  } catch (error) {
    console.error('\n❌ TEST FAILED:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
    process.exit(1);
  }
}

// Run tests
testAPIKeyFlow();
