const { SavedItem, Destination, Package } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => res.json(await SavedItem.find({ userId: req.user._id }).sort({ createdAt: -1 })));

exports.add = asyncHandler(async (req, res) => {
  const { type, refId } = req.body;
  const exists = await (type === 'destination' ? Destination : Package).exists({ _id: refId });
  if (!exists) throw new ApiError(404, `That ${type} does not exist`);
  // upsert makes saving idempotent: saving twice never creates a duplicate
  const item = await SavedItem.findOneAndUpdate({ userId: req.user._id, type, refId }, { $setOnInsert: { userId: req.user._id, type, refId } }, { upsert: true, new: true });
  res.status(201).json(item);
});

exports.remove = asyncHandler(async (req, res) => {
  const r = await SavedItem.deleteOne({ userId: req.user._id, type: req.params.type, refId: req.params.refId });
  if (!r.deletedCount) throw new ApiError(404, 'Saved item not found');
  res.json({ message: 'Removed from saved' });
});
