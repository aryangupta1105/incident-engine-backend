const mongoose = require('mongoose');
const { Schema } = mongoose;

const UserSchema = new Schema({
  phone: { type: String, required: true },
  passwordHash: { type: String, required: true },
  name: { type: String },
  fcmToken: { type: String },
  refreshToken: { type: String },
  refreshTokenExpiresAt: { type: Date },
  lastLoginAt: { type: Date },
  performance: {
    totalAssigned: { type: Number, default: 0 },
    totalResolved: { type: Number, default: 0 },
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

UserSchema.index({ phone: 1 }, { unique: true });
UserSchema.index({ isActive: 1 });
UserSchema.index({ refreshToken: 1 });

UserSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('User', UserSchema);
