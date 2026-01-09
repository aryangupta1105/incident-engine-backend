require('dotenv').config();
const mongoose = require('mongoose');
const deliveryService = require('./src/services/delivery.service');

async function testDelivery() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/incidentHub');
    console.log('✅ MongoDB connected');

    // Get the latest incident
    const Incident = require('./src/models/Incident');
    const incident = await Incident.findOne().sort({ createdAt: -1 });
    
    if (!incident) {
      console.log('❌ No incidents found in database');
      process.exit(1);
    }

    console.log('\n📋 Testing delivery for incident:');
    console.log('ID:', incident._id);
    console.log('Summary:', incident.summary);
    console.log('Severity:', incident.severity);
    console.log('Resolver Group:', incident.resolverGroup);

    // Check if users exist
    const User = require('./src/models/User');
    for (const userId of incident.resolverGroup) {
      const user = await User.findById(userId);
      if (user) {
        console.log(`\n👤 User found: ${user.name} (${user.phone})`);
        console.log('   FCM Token:', user.fcmToken ? 'Present' : 'Missing');
      } else {
        console.log(`\n❌ User ${userId} not found`);
      }
    }

    console.log('\n🚀 Triggering delivery...\n');
    await deliveryService.deliverIncident(incident);
    
    console.log('\n✅ Delivery completed');

    // Check logs
    const IncidentLog = require('./src/models/IncidentLog');
    const logs = await IncidentLog.find({ 
      incidentId: incident._id, 
      action: 'DELIVERY_ATTEMPT' 
    }).sort({ createdAt: -1 });

    console.log(`\n📊 Delivery logs (${logs.length} attempts):`);
    logs.forEach(log => {
      const meta = log.metadata || {};
      console.log(`  ${meta.channel} - Attempt ${meta.attempt}/${meta.maxAttempts}: ${meta.status}`);
      if (meta.error) console.log(`    Error: ${meta.error}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testDelivery();
