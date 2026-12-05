const mongoose = require('mongoose');
const plugin = require('./plugin');

const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'];

const schema = new mongoose.Schema({
  ref: { type: String, required: true, unique: true },
  packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, // copied from the package for fast organizer queries
  travelDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  travellers: { type: Number, required: true, min: 1, max: 10 },
  subtotal: { type: Number, required: true },
  tax: { type: Number, required: true },
  total: { type: Number, required: true }, // always computed by the server
  status: { type: String, enum: STATUSES, default: 'pending', index: true },
  payment: { type: String, default: 'Simulated payment (no money charged)' },
  lead: { name: String, email: String, phone: String },
  others: { type: [String], default: [] },
}, { timestamps: true });

plugin(schema, (doc, ret) => { ret.createdAt = new Date(ret.createdAt).toISOString().slice(0, 10); });
module.exports = mongoose.model('Booking', schema);
module.exports.STATUSES = STATUSES;
