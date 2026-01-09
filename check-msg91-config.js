/**
 * Check MSG91 configuration for voice calls
 * Run with: node check-msg91-config.js
 */

require('dotenv').config();

console.log('🔍 Checking MSG91 Voice Call Configuration\n');

const requiredVars = {
  'MSG91_VOICE_URL': process.env.MSG91_VOICE_URL,
  'MSG91_AUTH_KEY': process.env.MSG91_AUTH_KEY,
  'MSG91_CALLER_ID': process.env.MSG91_CALLER_ID,
  'MSG91_VOICE_TEMPLATE': process.env.MSG91_VOICE_TEMPLATE,
};

let allConfigured = true;

Object.entries(requiredVars).forEach(([key, value]) => {
  if (value) {
    if (key === 'MSG91_AUTH_KEY') {
      console.log(`✅ ${key}: ${value.substring(0, 20)}... (${value.length} chars)`);
    } else if (key === 'MSG91_VOICE_TEMPLATE') {
      console.log(`ℹ️  ${key}: ${value} (optional)`);
    } else {
      console.log(`✅ ${key}: ${value}`);
    }
  } else {
    if (key === 'MSG91_VOICE_TEMPLATE') {
      console.log(`ℹ️  ${key}: Not set (optional - will use TTS)`);
    } else {
      console.log(`❌ ${key}: NOT SET`);
      allConfigured = false;
    }
  }
});

console.log('\n📋 Summary:');
if (allConfigured) {
  console.log('✅ All required MSG91 configuration is set');
  console.log('\n🎯 Voice calls should work for HIGH/CRITICAL incidents');
} else {
  console.log('❌ Missing required MSG91 configuration');
  console.log('\n💡 To enable voice calls:');
  console.log('   1. Sign up at https://msg91.com/');
  console.log('   2. Get your Auth Key from dashboard');
  console.log('   3. Configure a caller ID (verified phone number)');
  console.log('   4. Add to .env file:');
  console.log('      MSG91_VOICE_URL=https://api.msg91.com/api/v5/voice/call');
  console.log('      MSG91_AUTH_KEY=your_auth_key_here');
  console.log('      MSG91_CALLER_ID=your_verified_phone_number');
  console.log('\n⚠️  Voice calls will be SKIPPED until configuration is complete');
}

console.log('\n');
