/**
 * Diagnose MSG91 configuration issues
 * Run with: node diagnose-msg91.js
 */

require('dotenv').config();

console.log('🔍 MSG91 Configuration Diagnosis\n');
console.log('═══════════════════════════════════════\n');

const config = {
  'MSG91_VOICE_URL': process.env.MSG91_VOICE_URL,
  'MSG91_AUTH_KEY': process.env.MSG91_AUTH_KEY,
  'MSG91_CALLER_ID': process.env.MSG91_CALLER_ID,
  'MSG91_VOICE_TEMPLATE': process.env.MSG91_VOICE_TEMPLATE,
};

console.log('📋 Current Configuration:\n');

Object.entries(config).forEach(([key, value]) => {
  if (!value) {
    console.log(`❌ ${key}: NOT SET`);
  } else if (key === 'MSG91_AUTH_KEY') {
    console.log(`✅ ${key}: ${value.substring(0, 10)}...${value.substring(value.length - 4)} (${value.length} chars)`);
  } else {
    console.log(`✅ ${key}: ${value}`);
  }
});

console.log('\n═══════════════════════════════════════\n');

// Check for common issues
const issues = [];

if (!config.MSG91_VOICE_URL) {
  issues.push('❌ MSG91_VOICE_URL is not set');
} else if (!config.MSG91_VOICE_URL.includes('msg91.com')) {
  issues.push('⚠️  MSG91_VOICE_URL might be incorrect');
}

if (!config.MSG91_AUTH_KEY) {
  issues.push('❌ MSG91_AUTH_KEY is not set');
} else if (config.MSG91_AUTH_KEY.length < 20) {
  issues.push('⚠️  MSG91_AUTH_KEY seems too short (might be invalid)');
}

if (!config.MSG91_CALLER_ID) {
  issues.push('❌ MSG91_CALLER_ID is not set');
} else if (!/^\d+$/.test(config.MSG91_CALLER_ID)) {
  issues.push('⚠️  MSG91_CALLER_ID should be numeric only');
}

if (!config.MSG91_VOICE_TEMPLATE) {
  issues.push('❌ MSG91_VOICE_TEMPLATE is not set');
}

if (issues.length > 0) {
  console.log('🚨 Issues Found:\n');
  issues.forEach(issue => console.log(`   ${issue}`));
  console.log('\n');
} else {
  console.log('✅ All configuration looks good!\n');
}

console.log('═══════════════════════════════════════\n');
console.log('💡 Common MSG91 401 Unauthorized Causes:\n');
console.log('   1. Invalid or expired Auth Key');
console.log('   2. Template ID does not exist in your MSG91 account');
console.log('   3. Caller ID not verified in MSG91 dashboard');
console.log('   4. Account has insufficient credits');
console.log('   5. API endpoint URL is incorrect\n');

console.log('🔧 How to Fix:\n');
console.log('   1. Login to https://control.msg91.com/');
console.log('   2. Go to Settings → API Keys');
console.log('   3. Copy your Auth Key (should be 24+ characters)');
console.log('   4. Go to Voice → Templates');
console.log('   5. Create a template or copy existing template ID');
console.log('   6. Go to Voice → Caller IDs');
console.log('   7. Verify your caller ID (phone number)\n');

console.log('📝 Update your .env file:\n');
console.log('   MSG91_VOICE_URL=https://control.msg91.com/api/v5/voice/call/');
console.log('   MSG91_AUTH_KEY=<your_24_char_auth_key>');
console.log('   MSG91_CALLER_ID=<your_verified_phone_number>');
console.log('   MSG91_VOICE_TEMPLATE=<your_template_id>\n');

console.log('═══════════════════════════════════════\n');
