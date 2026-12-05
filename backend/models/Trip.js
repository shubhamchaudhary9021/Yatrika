const mongoose = require('mongoose');
const plugin = require('./plugin');

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  destId: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
  start: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  end: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  travellers: { type: Number, default: 1, min: 1, max: 50 },
  budget: { type: Number, default: 0, min: 0 },
  type: { type: String, default: 'Friends', maxlength: 40 },
  accommodation: { type: String, default: 'Standard', maxlength: 40 },
  // itinerary days: { day, title, morning[], afternoon[], evening[], spend, notes }
  itinerary: { type: [mongoose.Schema.Types.Mixed], default: [] },
}, { timestamps: true });

plugin(schema);
module.exports = mongoose.model('Trip', schema);
