const mongoose = require('mongoose');
const plugin = require('./plugin');

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['destination', 'package'], required: true },
  refId: { type: String, required: true }, // string form of the Destination/Package _id
}, { timestamps: true });

schema.index({ userId: 1, type: 1, refId: 1 }, { unique: true }); // no duplicates
plugin(schema);
module.exports = mongoose.model('SavedItem', schema);
