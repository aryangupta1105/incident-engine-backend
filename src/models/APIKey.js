const mongoose = require('mongoose');
const { Schema } = mongoose;

const APIKeySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  keyHash: { type: String, required: true },
  label: { type: String },
  disabled: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

APIKeySchema.index({ userId: 1 });
APIKeySchema.index({ disabled: 1 });

module.exports = mongoose.model('APIKey', APIKeySchema);
