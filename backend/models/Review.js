const mongoose = require('mongoose');
const plugin = require('./plugin');

const schema = new mongoose.Schema({
  packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
  status: { type: String, enum: ['pending', 'approved', 'hidden'], default: 'pending', index: true },
}, { timestamps: true });

schema.index({ packageId: 1, userId: 1 }, { unique: true }); // one review per traveller per package
plugin(schema, (doc, ret) => { ret.date = new Date(ret.createdAt).toISOString().slice(0, 10); });
module.exports = mongoose.model('Review', schema);
