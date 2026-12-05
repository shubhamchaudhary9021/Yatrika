const { Package, Destination, Booking, SeatInventory } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { departures } = require('../utils/dates');
const { seatsLeftByDate } = require('../utils/seats');

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Public listing: approved packages only, with search + filters. */
exports.list = asyncHandler(async (req, res) => {
  const { q, destId, type, minPrice, maxPrice, minDays, maxDays, sort } = req.query;
  const f = { status: 'approved' };
  if (destId) f.destId = String(destId);
  if (type) f.types = String(type);
  if (minPrice || maxPrice) f.price = { ...(minPrice && { $gte: Number(minPrice) }), ...(maxPrice && { $lte: Number(maxPrice) }) };
  if (minDays || maxDays) f.days = { ...(minDays && { $gte: Number(minDays) }), ...(maxDays && { $lte: Number(maxDays) }) };
  if (q) {
    const rx = new RegExp(esc(q), 'i');
    const dests = await Destination.find({ $or: [{ name: rx }, { country: rx }] }).select('_id');
    f.$or = [{ title: rx }, { destId: { $in: dests.map((d) => d._id) } }];
  }
  const order = { low: { price: 1 }, high: { price: -1 }, days: { days: 1 } }[sort] || { createdAt: -1 };
  res.json(await Package.find(f).sort(order).limit(500));
});

/** Organizer's own packages in every status. */
exports.mine = asyncHandler(async (req, res) => {
  res.json(await Package.find({ organizerId: req.user._id }).sort({ createdAt: -1 }));
});

exports.get = asyncHandler(async (req, res) => {
  const p = await Package.findById(req.params.id);
  if (!p) throw new ApiError(404, 'Package not found');
  const owner = req.user && (String(p.organizerId) === String(req.user._id) || req.user.role === 'admin');
  if (p.status !== 'approved' && !owner) throw new ApiError(404, 'Package not found');
  res.json(p);
});

exports.availability = asyncHandler(async (req, res) => {
  const p = await Package.findById(req.params.id);
  if (!p) throw new ApiError(404, 'Package not found');
  res.json({ packageId: String(p._id), seats: p.seats, dates: await seatsLeftByDate(p, departures(8)) });
});

exports.create = asyncHandler(async (req, res) => {
  if (req.user.role === 'organizer' && req.user.status !== 'active') throw new ApiError(403, 'Your organizer account is awaiting admin approval.');
  if (!(await Destination.exists({ _id: req.body.destId }))) throw new ApiError(400, 'Destination does not exist');
  const p = await Package.create({ ...req.body, organizerId: req.user._id, status: 'pending' });
  res.status(201).json(p);
});

exports.update = asyncHandler(async (req, res) => {
  const p = await Package.findById(req.params.id);
  if (!p) throw new ApiError(404, 'Package not found');
  if (req.user.role !== 'admin' && String(p.organizerId) !== String(req.user._id)) throw new ApiError(403, 'You can only edit your own packages.');
  if (!(await Destination.exists({ _id: req.body.destId }))) throw new ApiError(400, 'Destination does not exist');
  const max = await SeatInventory.find({ packageId: p._id }).sort({ booked: -1 }).limit(1);
  if (max[0] && req.body.seats < max[0].booked) throw new ApiError(409, `Capacity cannot be lower than ${max[0].booked}, the seats already booked on one departure.`);
  p.set(req.body);
  if (req.user.role !== 'admin') p.status = 'pending'; // every edit by an organizer needs re-approval
  await p.save();
  res.json(p);
});

exports.setSeats = asyncHandler(async (req, res) => {
  const p = await Package.findById(req.params.id);
  if (!p) throw new ApiError(404, 'Package not found');
  if (req.user.role !== 'admin' && String(p.organizerId) !== String(req.user._id)) throw new ApiError(403, 'You can only edit your own packages.');
  const max = await SeatInventory.find({ packageId: p._id }).sort({ booked: -1 }).limit(1);
  if (max[0] && req.body.seats < max[0].booked) throw new ApiError(409, `Capacity cannot be lower than ${max[0].booked}, the seats already booked on one departure.`);
  p.seats = req.body.seats; // availability changes do not need re-approval
  await p.save();
  res.json(p);
});

exports.setStatus = asyncHandler(async (req, res) => {
  const p = await Package.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  if (!p) throw new ApiError(404, 'Package not found');
  res.json(p);
});

exports.remove = asyncHandler(async (req, res) => {
  const p = await Package.findById(req.params.id);
  if (!p) throw new ApiError(404, 'Package not found');
  if (req.user.role !== 'admin' && String(p.organizerId) !== String(req.user._id)) throw new ApiError(403, 'You can only delete your own packages.');
  if (await Booking.exists({ packageId: p._id })) throw new ApiError(409, 'This package has bookings and cannot be deleted. Set its seats to 0 to stop new bookings.');
  await SeatInventory.deleteMany({ packageId: p._id });
  await p.deleteOne();
  res.json({ message: 'Package deleted' });
});
