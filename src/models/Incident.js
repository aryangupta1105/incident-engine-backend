const mongoose = require('mongoose');
const { Schema } = mongoose;

const INCIDENT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const INCIDENT_STATUSES = ['OPEN', 'RESOLVED'];

const IncidentSchema = new Schema({
  creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sourceId: { type: Schema.Types.ObjectId, ref: 'DataSource', required: true },
  categoryId: { type: Schema.Types.ObjectId, ref: 'IncidentCategory', required: true },
  summary: { type: String, required: true },
  description: { type: String },
  severity: { type: String, enum: INCIDENT_SEVERITIES, required: true },
  status: { type: String, enum: INCIDENT_STATUSES, default: 'OPEN' },
  resolverGroup: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  acceptedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  acceptedAt: { type: Date, default: null },
  resolvedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

IncidentSchema.index({ creatorId: 1 });
IncidentSchema.index({ status: 1 });
IncidentSchema.index({ categoryId: 1 });
IncidentSchema.index({ resolverGroup: 1 });
IncidentSchema.index({ acceptedBy: 1 });
IncidentSchema.index({ createdAt: -1 });
IncidentSchema.index({ sourceId: 1 });
IncidentSchema.index({ severity: 1 });

IncidentSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('Incident', IncidentSchema);