const mongoose = require('mongoose');
const { Schema } = mongoose;

const DataSourceSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['gmail', 'viasocket', 'webhook'], required: true },
  sourceIdentifier: { type: String, required: true },
  config: { type: Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

DataSourceSchema.index({ userId: 1 });
DataSourceSchema.index({ type: 1 });
DataSourceSchema.index({ sourceIdentifier: 1 });

DataSourceSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('DataSource', DataSourceSchema);
