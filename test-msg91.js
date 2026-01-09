require('dotenv').config();
const axios = require('axios');

async function testMSG91() {
  const url = process.env.MSG91_VOICE_URL;
  const authKey = process.env.MSG91_AUTH_KEY;
  const callerId = process.env.MSG91_CALLER_ID;

  console.log('🔧 MSG91 Configuration:');
  console.log('URL:', url);
  console.log('Auth Key:', authKey ? `${authKey.substring(0, 10)}...` : 'MISSING');
  console.log('Caller ID:', callerId);

  if (!url || !authKey || !callerId) {
    console.log('\n❌ Missing MSG91 configuration in .env file');
    return;
  }

  console.log('\n🚀 Testing MSG91 Voice API...\n');

  try {
    const response = await axios.post(
      url,
      {
        short_url: false,
        prompt_for_input: false,
        caller_id: callerId,
        message: 'This is a test call from Incident Hub. Your system is working correctly.',
        numbers: ['6263038693'], // Your phone number
      },
      {
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          authkey: authKey,
        },
        timeout: 10000,
      }
    );

    console.log('✅ MSG91 API Response:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('\n✅ Call should be received shortly!');
  } catch (error) {
    console.log('❌ MSG91 API Error:');
    console.log('Status:', error.response?.status);
    console.log('Status Text:', error.response?.statusText);
    console.log('Response Data:', JSON.stringify(error.response?.data, null, 2));
    console.log('\nFull Error:', error.message);
    
    console.log('\n📝 Troubleshooting:');
    console.log('1. Check if MSG91_AUTH_KEY is correct');
    console.log('2. Check if MSG91_CALLER_ID is verified in your MSG91 account');
    console.log('3. Check if your MSG91 account has credits');
    console.log('4. Verify the API endpoint URL is correct');
    console.log('5. Check MSG91 dashboard: https://control.msg91.com/');
  }
}

testMSG91();
