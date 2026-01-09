const mongoose = require('mongoose');
const { Schema } = mongoose;

const IncidentCategorySchema = new Schema({
  name: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

IncidentCategorySchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('IncidentCategory', IncidentCategorySchema);
