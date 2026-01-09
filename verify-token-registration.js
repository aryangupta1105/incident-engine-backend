/**
 * Comprehensive script to verify device token registration
 * Run with: node verify-token-registration.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');

async function verifyTokenRegistration() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get all users
    const allUsers = await User.find({});
    console.log(`📊 Total users in database: ${allUsers.length}\n`);

    if (allUsers.length === 0) {
      console.log('❌ No users found in database!');
      console.log('💡 Create a user by signing up in the mobile app first.\n');
      process.exit(1);
    }

    // Display all users
    console.log('👥 ALL USERS:\n');
    allUsers.forEach((user, index) => {
      console.log(`${index + 1}. User: ${user.name} (${user.phone})`);
      console.log(`   ID: ${user._id}`);
      console.log(`   Device Tokens: ${user.deviceTokens?.length || 0}`);
      
      if (user.deviceTokens && user.deviceTokens.length > 0) {
        user.deviceTokens.forEach((token, i) => {
          console.log(`      ${i + 1}. ${token.substring(0, 50)}...`);
        });
      } else {
        console.log('      ⚠️ NO DEVICE TOKENS REGISTERED');
      }
      console.log('');
    });

    // Find users WITHOUT device tokens
    const usersWithoutTokens = allUsers.filter(u => !u.deviceTokens || u.deviceTokens.length === 0);
    
    if (usersWithoutTokens.length > 0) {
      console.log(`\n⚠️ WARNING: ${usersWithoutTokens.length} user(s) have NO device tokens:\n`);
      usersWithoutTokens.forEach(user => {
        console.log(`   - ${user.name} (${user.phone}) - ID: ${user._id}`);
      });
      
      console.log('\n📱 TO FIX:');
      console.log('   1. Open mobile app');
      console.log('   2. Logout if already logged in');
      console.log('   3. Login again with the user credentials');
      console.log('   4. Check mobile logs for: "[Login] ✅ Device token registered with backend"');
      console.log('   5. Run this script again to verify\n');
    } else {
      console.log('✅ All users have device tokens registered!\n');
    }

    // Find users WITH device tokens
    const usersWithTokens = allUsers.filter(u => u.deviceTokens && u.deviceTokens.length > 0);
    
    if (usersWithTokens.length > 0) {
      console.log(`\n✅ ${usersWithTokens.length} user(s) have device tokens registered:\n`);
      usersWithTokens.forEach(user => {
        console.log(`   ✓ ${user.name} (${user.phone}) - ${user.deviceTokens.length} token(s)`);
      });
      console.log('\n🎯 These users are ready to receive notifications!\n');
    }

    // Summary
    console.log('\n📋 SUMMARY:');
    console.log(`   Total Users: ${allUsers.length}`);
    console.log(`   With Tokens: ${usersWithTokens.length} ✅`);
    console.log(`   Without Tokens: ${usersWithoutTokens.length} ${usersWithoutTokens.length > 0 ? '⚠️' : '✅'}`);
    
    if (usersWithoutTokens.length > 0) {
      console.log('\n❌ ACTION REQUIRED: Register device tokens for users without tokens');
      console.log('   Method: Logout and login again in mobile app\n');
    } else {
      console.log('\n✅ ALL USERS READY FOR NOTIFICATIONS!\n');
      console.log('🧪 Next step: Test notification delivery');
      console.log('   Run: node test-notification.js\n');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB\n');
  }
}

verifyTokenRegistration();
