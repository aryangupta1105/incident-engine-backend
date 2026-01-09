/**
 * Test script to verify push notification delivery
 * Run with: node test-notification.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');
const { sendPush } = require('./src/services/push.service');

async function testNotificationDelivery() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find a user with device tokens
    const users = await User.find({ deviceTokens: { $exists: true, $ne: [] } });
    console.log(`\n📊 Found ${users.length} users with device tokens`);

    if (users.length === 0) {
      console.log('\n❌ No users with device tokens found!');
      console.log('💡 Make sure to:');
      console.log('   1. Login to the mobile app');
      console.log('   2. Allow notification permissions');
      console.log('   3. The app will automatically register the token');
      process.exit(1);
    }

    // Display all users with tokens
    users.forEach((user, index) => {
      console.log(`\n👤 User ${index + 1}:`);
      console.log(`   ID: ${user._id}`);
      console.log(`   Name: ${user.name}`);
      console.log(`   Phone: ${user.phone}`);
      console.log(`   Device Tokens: ${user.deviceTokens.length}`);
      user.deviceTokens.forEach((token, i) => {
        console.log(`      ${i + 1}. ${token.substring(0, 40)}...`);
      });
    });

    // Test sending push to first user
    const testUser = users[0];
    console.log(`\n🚀 Testing push notification to user: ${testUser.name}`);

    const result = await sendPush({
      userId: testUser._id.toString(),
      title: '🧪 Test Notification',
      body: 'This is a test push notification from the backend',
      payload: {
        incidentId: 'test-123',
        severity: 'CRITICAL',
        test: true,
      },
    });

    console.log('\n📤 Push notification results:');
    console.log(JSON.stringify(result, null, 2));

    if (result.length === 0) {
      console.log('\n❌ No push notifications were sent!');
    } else {
      const successCount = result.filter(r => r.status === 'SUCCESS').length;
      const failedCount = result.filter(r => r.status === 'FAILED').length;
      console.log(`\n✅ Success: ${successCount}`);
      console.log(`❌ Failed: ${failedCount}`);
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  } finally {
    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
  }
}

testNotificationDelivery();
