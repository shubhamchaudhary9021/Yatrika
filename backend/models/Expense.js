const mongoose = require('mongoose');
const plugin = require('./plugin');

const CATEGORIES = ['Accommodation', 'Transportation', 'Food', 'Activities', 'Shopping', 'Other'];

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
  category: { type: String, enum: CATEGORIES, default: 'Other' },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
}, { timestamps: true });

plugin(schema);
module.exports = mongoose.model('Expense', schema);
module.exports.CATEGORIES = CATEGORIES;
