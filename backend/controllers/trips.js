const { Trip, Expense, Destination } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

async function owned(req) {
  const t = await Trip.findById(req.params.id);
  if (!t || String(t.userId) !== String(req.user._id)) throw new ApiError(404, 'Trip not found'); // 404 hides other users' trips
  return t;
}

exports.list = asyncHandler(async (req, res) => res.json(await Trip.find({ userId: req.user._id }).sort({ start: 1 })));
exports.get = asyncHandler(async (req, res) => res.json(await owned(req)));

exports.create = asyncHandler(async (req, res) => {
  if (!(await Destination.exists({ _id: req.body.destId }))) throw new ApiError(400, 'Destination does not exist');
  res.status(201).json(await Trip.create({ ...req.body, userId: req.user._id }));
});

// PUT replaces trip fields (including the full itinerary); only fields sent are changed.
exports.update = asyncHandler(async (req, res) => {
  const t = await owned(req);
  if (req.body.destId && !(await Destination.exists({ _id: req.body.destId }))) throw new ApiError(400, 'Destination does not exist');
  t.set(req.body);
  if (t.end < t.start) throw new ApiError(400, 'End date must be on or after the start date');
  await t.save();
  res.json(t);
});

exports.remove = asyncHandler(async (req, res) => {
  const t = await owned(req);
  await Expense.deleteMany({ tripId: t._id });
  await t.deleteOne();
  res.json({ message: 'Trip deleted' });
});
