/**
 * Test MSG91 voice call directly
 * Run with: node test-voice-call.js
 */

require('dotenv').config();
const { callUser } = require('./src/services/call.service');

async function testVoiceCall() {
  console.log('🔍 Testing MSG91 Voice Call\n');

  // Test with your phone number
  const phoneNumber = '6263038693'; // Update this to your phone number
  const message = 'This is a test call from Incident Hub. Testing voice call delivery.';

  console.log(`📞 Calling: ${phoneNumber}`);
  console.log(`📝 Message: ${message}\n`);

  try {
    const result = await callUser(phoneNumber, message);
    
    if (result.ok) {
      console.log('\n✅ SUCCESS: Voice call placed successfully!');
      console.log('Response:', JSON.stringify(result.data, null, 2));
    } else {
      console.log('\n❌ FAILED: Voice call failed');
      console.log('Error:', result.error);
    }
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error);
  }
}

testVoiceCall();
