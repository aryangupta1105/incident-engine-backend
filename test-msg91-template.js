require('dotenv').config();
const axios = require('axios');

async function testMSG91Template() {
  const url = process.env.MSG91_VOICE_URL || 'https://control.msg91.com/api/v5/voice/call/';
  const authKey = process.env.MSG91_AUTH_KEY;
  const callerId = process.env.MSG91_CALLER_ID;
  const template = process.env.MSG91_VOICE_TEMPLATE; // Optional

  console.log('🔧 MSG91 Configuration:');
  console.log('URL:', url);
  console.log('Auth Key:', authKey ? `${authKey.substring(0, 10)}...` : 'MISSING');
  console.log('Caller ID:', callerId);
  console.log('Template:', template || 'Not configured (will try direct message)');

  if (!authKey || !callerId) {
    console.log('\n❌ Missing MSG91_AUTH_KEY or MSG91_CALLER_ID in .env file');
    return;
  }

  const testPhone = '916263038693'; // Your phone with country code

  console.log(`\n🚀 Testing MSG91 Voice API call to ${testPhone}...\n`);

  try {
    const payload = {
      caller_id: callerId,
      client_number: testPhone,
    };

    // If template is configured, use it
    if (template) {
      console.log('Using template-based approach');
      payload.template = template;
      payload.variables = {
        message: {
          type: 'text',
          value: 'This is a test call from Incident Hub. Your system is working correctly.'
        }
      };
    } else {
      console.log('Using direct message approach (may not work)');
      payload.message = 'This is a test call from Incident Hub. Your system is working correctly.';
      payload.short_url = false;
      payload.prompt_for_input = false;
    }

    console.log('Payload:', JSON.stringify(payload, null, 2));

    const response = await axios.post(url, payload, {
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        Authkey: authKey,
      },
      timeout: 10000,
    });

    console.log('\n✅ MSG91 API Response:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('\n✅ Call should be received shortly!');
  } catch (error) {
    console.log('\n❌ MSG91 API Error:');
    console.log('Status:', error.response?.status);
    console.log('Status Text:', error.response?.statusText);
    console.log('Response Data:', JSON.stringify(error.response?.data, null, 2));
    console.log('\nFull Error:', error.message);
    
    console.log('\n📝 Next Steps:');
    console.log('1. Create a voice template in MSG91 dashboard:');
    console.log('   - Go to: https://control.msg91.com/voice/templates');
    console.log('   - Create template with variable: {{message}}');
    console.log('   - Add template name to .env: MSG91_VOICE_TEMPLATE=your_template_name');
    console.log('2. Verify caller ID is approved in MSG91 dashboard');
    console.log('3. Check account credits');
    console.log('4. Verify auth key is correct');
  }
}

testMSG91Template();
