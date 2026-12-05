const mongoose = require('mongoose');
const plugin = require('./plugin');

const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  destId: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true, index: true },
  organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  days: { type: Number, required: true, min: 1, max: 30 },
  price: { type: Number, required: true, min: 1 }, // per traveller, INR, before 5% GST
  seats: { type: Number, required: true, min: 0, max: 200 }, // capacity per departure date
  types: { type: [String], default: [] },
  includes: { type: [String], default: [] },
  excludes: { type: [String], default: [] },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  baseRating: { type: Number, min: 1, max: 5, default: 4.5 },
  image: { type: String, default: '' }, // URL or small data-URL uploaded by the organizer
}, { timestamps: true });

schema.index({ title: 'text' });
plugin(schema);
module.exports = mongoose.model('Package', schema);
