const mongoose = require('mongoose');

/** One row per (package, departure date). `booked` is changed only with atomic $inc so seats can never be oversold. */
const schema = new mongoose.Schema({
  packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
  date: { type: String, required: true },
  booked: { type: Number, required: true, default: 0, min: 0 },
});
schema.index({ packageId: 1, date: 1 }, { unique: true });
module.exports = mongoose.model('SeatInventory', schema);
