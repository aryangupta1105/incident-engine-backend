const mongoose = require('mongoose');
const { Schema } = mongoose;

const IncidentLogSchema = new Schema({
  incidentId: { type: Schema.Types.ObjectId, ref: 'Incident' },
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  action: { type: String, enum: ['CREATED', 'ACCEPTED', 'RESOLVED', 'NOTIFICATION_SENT', 'DELIVERY_ATTEMPT', 'ESCALATION_DELIVERY', 'APIKEY_CREATED', 'APIKEY_REVOKED', 'APIKEY_TRIGGER'], required: true },
  metadata: { type: Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
});

IncidentLogSchema.index({ incidentId: 1, createdAt: -1 });
IncidentLogSchema.index({ action: 1 });

module.exports = mongoose.model('IncidentLog', IncidentLogSchema);