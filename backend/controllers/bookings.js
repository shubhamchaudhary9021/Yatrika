const crypto = require('crypto');
const { Booking, Package, User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { departures, todayISO, addDaysISO } = require('../utils/dates');
const { HOLDING, reserve, release } = require('../utils/seats');

const GST = 0.05;
const newRef = () => 'YTR-' + crypto.randomInt(100000, 1000000);

/** Create a booking. Price, capacity and reference are all decided here, never by the client. */
exports.create = asyncHandler(async (req, res) => {
  const { packageId, travelDate, travellers, lead, others } = req.body;
  const pkg = await Package.findById(packageId);
  if (!pkg || pkg.status !== 'approved') throw new ApiError(404, 'This package is not available for booking.');
  if (travelDate <= todayISO()) throw new ApiError(400, 'Travel date must be in the future');
  if (!departures(8).includes(travelDate)) throw new ApiError(400, 'Choose one of the listed departure dates');
  if ((others?.length || 0) > travellers - 1) throw new ApiError(400, 'Too many additional traveller names');

  const subtotal = pkg.price * travellers;
  const tax = Math.round(subtotal * GST);
  await reserve(pkg, travelDate, travellers); // throws 409 when sold out

  let booking;
  try {
    for (let attempt = 0; attempt < 5 && !booking; attempt++) {
      try {
        booking = await Booking.create({
          ref: newRef(), packageId: pkg._id, userId: req.user._id, organizerId: pkg.organizerId, travelDate, travellers,
          subtotal, tax, total: subtotal + tax, status: 'pending', lead, others: others || [],
        });
      } catch (e) { if (!(e.code === 11000 && e.keyPattern?.ref)) throw e; } // retry only on a duplicate reference
    }
    if (!booking) throw new ApiError(500, 'Could not generate a booking reference');
  } catch (e) {
    await release(pkg._id, travelDate, travellers); // never leave seats reserved for a booking that failed
    throw e;
  }
  res.status(201).json(booking);
});

exports.mine = asyncHandler(async (req, res) => {
  res.json(await Booking.find({ userId: req.user._id }).sort({ createdAt: -1 }));
});

exports.get = asyncHandler(async (req, res) => {
  const b = await Booking.findById(req.params.id);
  if (!b) throw new ApiError(404, 'Booking not found');
  const u = req.user;
  const allowed = u.role === 'admin' || String(b.userId) === String(u._id) || String(b.organizerId) === String(u._id);
  if (!allowed) throw new ApiError(404, 'Booking not found'); // do not reveal that it exists
  res.json(b);
});

/** Bookings for the organizer's own packages, with traveller contact details (they are the organizer's customers). */
exports.organizerList = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ organizerId: req.user._id }).sort({ createdAt: -1 });
  const travellers = await User.find({ _id: { $in: [...new Set(bookings.map((b) => String(b.userId)))] } }).select('name email phone city');
  res.json({ bookings, travellers });
});

exports.adminList = asyncHandler(async (req, res) => {
  res.json(await Booking.find().sort({ createdAt: -1 }).limit(1000));
});

const ORGANIZER_MOVES = { pending: ['confirmed', 'rejected'], confirmed: ['completed', 'cancelled'] };

/** Applies a status change and keeps seat inventory consistent with it. */
async function applyStatus(b, next) {
  const was = HOLDING.includes(b.status);
  const will = HOLDING.includes(next);
  if (!was && will) await reserve(await Package.findById(b.packageId), b.travelDate, b.travellers);
  if (was && !will) await release(b.packageId, b.travelDate, b.travellers);
  b.status = next;
  await b.save();
  return b;
}

exports.setStatus = asyncHandler(async (req, res) => {
  const b = await Booking.findById(req.params.id);
  if (!b) throw new ApiError(404, 'Booking not found');
  const next = req.body.status;
  const u = req.user;
  if (next === b.status) return res.json(b);

  if (u.role === 'admin') {
    return res.json(await applyStatus(b, next));
  }
  if (u.role === 'organizer') {
    if (String(b.organizerId) !== String(u._id)) throw new ApiError(403, 'You can only manage bookings for your own packages.');
    if (!(ORGANIZER_MOVES[b.status] || []).includes(next)) throw new ApiError(409, `A ${b.status} booking cannot be changed to ${next}.`);
    return res.json(await applyStatus(b, next));
  }
  // traveller: may only cancel their own booking, at least 7 days before departure
  if (String(b.userId) !== String(u._id)) throw new ApiError(403, 'You can only change your own bookings.');
  if (next !== 'cancelled') throw new ApiError(403, 'Travellers can only cancel bookings.');
  if (!['pending', 'confirmed'].includes(b.status)) throw new ApiError(409, `A ${b.status} booking cannot be cancelled.`);
  if (b.travelDate < addDaysISO(7)) throw new ApiError(409, 'Bookings can only be cancelled up to 7 days before departure.');
  res.json(await applyStatus(b, next));
});
