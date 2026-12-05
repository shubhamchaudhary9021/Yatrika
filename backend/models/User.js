const mongoose = require('mongoose');
const plugin = require('./plugin');

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['traveller', 'organizer', 'admin'], default: 'traveller', index: true },
  // organizers start as "pending" until an admin approves them
  status: { type: String, enum: ['active', 'pending', 'suspended'], default: 'active' },
  phone: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, maxlength: 80, default: '' },
  bio: { type: String, trim: true, maxlength: 500, default: '' },
  tokenVersion: { type: Number, default: 0, select: false }, // bump to invalidate every issued JWT (logout, password change)
}, { timestamps: true });

plugin(schema, (doc, ret) => { ret.joined = ret.createdAt ? new Date(ret.createdAt).toISOString().slice(0, 10) : ''; });
module.exports = mongoose.model('User', schema);
