const { SeatInventory } = require('../models');
const ApiError = require('./ApiError');

/** Statuses that occupy seats. cancelled / rejected free them. */
const HOLDING = ['pending', 'confirmed', 'completed'];

/**
 * Atomically reserves seats. The filter only matches when enough room is left; if the row exists but is
 * too full the upsert tries to insert a duplicate (packageId,date) which the unique index rejects (E11000).
 */
async function reserve(pkg, date, n) {
  if (n > pkg.seats) throw new ApiError(409, `Only ${pkg.seats} seat${pkg.seats === 1 ? '' : 's'} available per departure`);
  try {
    await SeatInventory.updateOne({ packageId: pkg._id, date, booked: { $lte: pkg.seats - n } }, { $inc: { booked: n } }, { upsert: true });
  } catch (e) {
    if (e.code === 11000) {
      const row = await SeatInventory.findOne({ packageId: pkg._id, date });
      const left = Math.max(0, pkg.seats - (row?.booked || 0));
      throw new ApiError(409, left === 0 ? 'This departure is sold out' : `Only ${left} seat${left > 1 ? 's' : ''} left on this date`);
    }
    throw e;
  }
}

const release = (packageId, date, n) => SeatInventory.updateOne({ packageId, date }, { $inc: { booked: -n } });

async function seatsLeftByDate(pkg, dates) {
  const rows = await SeatInventory.find({ packageId: pkg._id, date: { $in: dates } });
  const map = Object.fromEntries(rows.map((r) => [r.date, r.booked]));
  return dates.map((date) => ({ date, seatsLeft: Math.max(0, pkg.seats - (map[date] || 0)) }));
}

module.exports = { HOLDING, reserve, release, seatsLeftByDate };
