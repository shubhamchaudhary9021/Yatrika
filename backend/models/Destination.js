const mongoose = require('mongoose');
const plugin = require('./plugin');

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  country: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, required: true, enum: ['Beach', 'Heritage', 'Adventure', 'Nature', 'City', 'Romance', 'Culture', 'Spiritual'], index: true },
  perDay: { type: Number, required: true, min: 0 },
  best: { type: String, trim: true, default: '' },
  rating: { type: Number, min: 1, max: 5, default: 4.5 },
  desc: { type: String, required: true, trim: true, maxlength: 2000 },
  attractions: { type: [String], default: [] },
  activities: { type: [String], default: [] },
  tips: { type: [String], default: [] },
  domestic: { type: Boolean, default: false, index: true },
  featured: { type: Boolean, default: false, index: true },
  image: { type: String, default: '' }, // optional image URL; the UI falls back to placeholder photos when empty
}, { timestamps: true });

schema.index({ name: 'text', country: 'text', desc: 'text' });
plugin(schema);
module.exports = mongoose.model('Destination', schema);
