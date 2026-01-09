require('dotenv').config();
const axios = require('axios');

async function testMSG91TTS() {
  const url = process.env.MSG91_VOICE_URL || 'https://control.msg91.com/api/v5/voice/call/';
  const authKey = process.env.MSG91_AUTH_KEY;
  const callerId = process.env.MSG91_CALLER_ID;

  console.log('🔧 Testing MSG91 TTS (Text-to-Speech) without template\n');

  const testPhone = '916263038693';

  try {
    // Test 1: Direct TTS without template
    console.log('📞 Test 1: Direct TTS approach');
    const payload = {
      caller_id: callerId,
      client_number: testPhone,
      message: 'Hello, this is a test call from Incident Hub. Critical alert: Network outage in building D. Please check the app for details.',
      voice: 'female',
      language: 'en-US'
    };

    console.log('Payload:', JSON.stringify(payload, null, 2));

    const response = await axios.post(url, payload, {
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        Authkey: authKey,
      },
      timeout: 10000,
    });

    console.log('\n✅ TTS Call Response:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('\n✅ You should receive a call with voice message!');

  } catch (error) {
    console.log('\n❌ TTS Call Failed:');
    console.log('Status:', error.response?.status);
    console.log('Response:', JSON.stringify(error.response?.data, null, 2));
    
    console.log('\n📝 This means MSG91 requires template-based approach.');
    console.log('You need to:');
    console.log('1. Go to: https://control.msg91.com/voice/templates');
    console.log('2. Edit template: template_test1234');
    console.log('3. Add voice content with variable: {{message}}');
    console.log('   Example: "Hello, this is an incident alert. {{message}}"');
    console.log('4. Save the template');
  }
}

testMSG91TTS();
