const mongoose = require('mongoose');

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  normalizedEmail: { type: String },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

// Bug Report Schema
const bugReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  filename: { type: String, required: true },
  code: { type: String, required: true },
  bugs: [{
    type: { type: String, required: true },
    location: { type: String },
    description: { type: String, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
  }],
  repairSuggestions: [{
    bugId: { type: mongoose.Schema.Types.ObjectId },
    suggestion: { type: String, required: true },
    confidence: { type: Number, min: 0, max: 1 }
  }],
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Pre-save hook to normalize email for uniqueness
userSchema.pre('save', async function(next) {
  let normalized;
  if (this.email && this.email.includes('@gmail.com')) {
    // For Gmail: lowercase, remove dots, remove + and after
    const localPart = this.email.split('@')[0].toLowerCase().replace(/\./g, '').split('+')[0];
    normalized = localPart + '@gmail.com';
  } else {
    // For other emails: just lowercase
    normalized = this.email.toLowerCase();
  }
  this.normalizedEmail = normalized;

  // Check if normalizedEmail already exists
  const existing = await this.constructor.findOne({ normalizedEmail: normalized });
  if (existing && existing._id.toString() !== this._id.toString()) {
    const error = new Error('Email already registered');
    return next(error);
  }
  next();
});

const User = mongoose.model('User', userSchema);
const BugReport = mongoose.model('BugReport', bugReportSchema);

module.exports = { User, BugReport };
