const mongoose = require('mongoose');
const { Schema } = mongoose;

const NotificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  incidentId: { type: Schema.Types.ObjectId, ref: 'Incident', required: true },
  type: { type: String, enum: ['NEW', 'ACCEPTED'], required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

NotificationSchema.index({ userId: 1, read: 1 });
NotificationSchema.index({ incidentId: 1 });

module.exports = mongoose.model('Notification', NotificationSchema);
