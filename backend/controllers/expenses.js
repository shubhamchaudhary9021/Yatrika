const { Expense, Trip } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

async function ownedExpense(req) {
  const e = await Expense.findById(req.params.id);
  if (!e || String(e.userId) !== String(req.user._id)) throw new ApiError(404, 'Expense not found');
  return e;
}
async function ownedTrip(req, tripId) {
  const t = await Trip.findById(tripId);
  if (!t || String(t.userId) !== String(req.user._id)) throw new ApiError(404, 'Trip not found');
  return t;
}

exports.list = asyncHandler(async (req, res) => {
  const f = { userId: req.user._id };
  if (req.query.tripId) f.tripId = String(req.query.tripId);
  res.json(await Expense.find(f).sort({ date: -1, createdAt: -1 }));
});

exports.create = asyncHandler(async (req, res) => {
  await ownedTrip(req, req.body.tripId);
  res.status(201).json(await Expense.create({ ...req.body, userId: req.user._id }));
});

exports.update = asyncHandler(async (req, res) => {
  const e = await ownedExpense(req);
  await ownedTrip(req, req.body.tripId);
  e.set(req.body);
  await e.save();
  res.json(e);
});

exports.remove = asyncHandler(async (req, res) => {
  await (await ownedExpense(req)).deleteOne();
  res.json({ message: 'Expense deleted' });
});

/** Budget vs spend for one trip, totals per category. */
exports.summary = asyncHandler(async (req, res) => {
  const trip = await ownedTrip(req, req.params.tripId);
  const rows = await Expense.aggregate([{ $match: { tripId: trip._id } }, { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }]);
  const spent = rows.reduce((a, r) => a + r.total, 0);
  res.json({ tripId: String(trip._id), budget: trip.budget, spent, remaining: trip.budget - spent, overBudget: spent > trip.budget, byCategory: rows.map((r) => ({ category: r._id, total: r.total, count: r.count })) });
});
