const { Review, Package, Booking, User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.listApproved = asyncHandler(async (req, res) => {
  const f = { status: 'approved' };
  if (req.query.packageId) f.packageId = String(req.query.packageId);
  res.json(await Review.find(f).sort({ createdAt: -1 }).limit(1000));
});

exports.mine = asyncHandler(async (req, res) => res.json(await Review.find({ userId: req.user._id }).sort({ createdAt: -1 })));

exports.create = asyncHandler(async (req, res) => {
  const { packageId, rating, comment } = req.body;
  const pkg = await Package.findById(packageId);
  if (!pkg || pkg.status !== 'approved') throw new ApiError(404, 'Package not found');
  // only travellers who actually completed a trip on this package may review it
  if (!(await Booking.exists({ packageId, userId: req.user._id, status: 'completed' }))) throw new ApiError(403, 'You can review a package after completing a trip on it.');
  if (await Review.exists({ packageId, userId: req.user._id })) throw new ApiError(409, 'You have already reviewed this package.');
  res.status(201).json(await Review.create({ packageId, userId: req.user._id, rating, comment, status: 'pending' }));
});

exports.remove = asyncHandler(async (req, res) => {
  const r = await Review.findById(req.params.id);
  if (!r || (req.user.role !== 'admin' && String(r.userId) !== String(req.user._id))) throw new ApiError(404, 'Review not found');
  await r.deleteOne();
  res.json({ message: 'Review deleted' });
});

exports.adminList = asyncHandler(async (req, res) => res.json(await Review.find().sort({ createdAt: -1 }).limit(1000)));

exports.moderate = asyncHandler(async (req, res) => {
  const r = await Review.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!r) throw new ApiError(404, 'Review not found');
  res.json(r);
});

/** Minimal public profile list (id + name) so the UI can show organizer and reviewer names. No emails or phones. */
exports.directory = asyncHandler(async (req, res) => {
  const reviewerIds = await Review.distinct('userId', { status: 'approved' });
  const users = await User.find({ $or: [{ role: 'organizer', status: 'active' }, { _id: { $in: reviewerIds } }] }).select('name role city');
  res.json(users.map((u) => ({ id: String(u._id), name: u.name, role: u.role, city: u.city })));
});
