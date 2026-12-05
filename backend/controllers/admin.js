const { User, Booking, Package, Destination, Review, Trip, Expense, SavedItem, ContactMessage } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const REVENUE_STATUSES = ['confirmed', 'completed'];

exports.stats = asyncHandler(async (req, res) => {
  const [users, organizers, packages, pendingPackages, destinations, bookings, pendingReviews, pendingOrganizers, revenueRows, monthly, byStatus] = await Promise.all([
    User.countDocuments({ role: 'traveller' }),
    User.countDocuments({ role: 'organizer' }),
    Package.countDocuments(),
    Package.countDocuments({ status: 'pending' }),
    Destination.countDocuments(),
    Booking.countDocuments(),
    Review.countDocuments({ status: 'pending' }),
    User.countDocuments({ role: 'organizer', status: 'pending' }),
    Booking.aggregate([{ $match: { status: { $in: REVENUE_STATUSES } } }, { $group: { _id: null, revenue: { $sum: '$total' } } }]),
    Booking.aggregate([{ $match: { status: { $in: REVENUE_STATUSES } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, revenue: { $sum: '$total' }, bookings: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({
    totalUsers: users, totalOrganizers: organizers, totalPackages: packages, totalDestinations: destinations, totalBookings: bookings,
    revenue: revenueRows[0]?.revenue || 0,
    revenueNote: 'Sum of confirmed and completed bookings. Payments are simulated; no real money is collected.',
    pending: { packages: pendingPackages, organizers: pendingOrganizers, reviews: pendingReviews },
    revenueByMonth: monthly.map((m) => ({ month: m._id, revenue: m.revenue, bookings: m.bookings })),
    bookingsByStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
  });
});

exports.users = asyncHandler(async (req, res) => res.json(await User.find().sort({ createdAt: -1 }).limit(1000)));

exports.setUserStatus = asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) throw new ApiError(404, 'User not found');
  if (String(u._id) === String(req.user._id)) throw new ApiError(400, 'You cannot change your own status.');
  u.status = req.body.status;
  await u.save();
  res.json(u);
});

exports.removeUser = asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) throw new ApiError(404, 'User not found');
  if (String(u._id) === String(req.user._id)) throw new ApiError(400, 'You cannot delete your own account.');
  if (u.role === 'admin') throw new ApiError(403, 'Admin accounts cannot be deleted here.');
  if ((await Booking.exists({ $or: [{ userId: u._id }, { organizerId: u._id }] })) || (await Package.exists({ organizerId: u._id }))) {
    throw new ApiError(409, 'This user has bookings or packages. Suspend the account instead of deleting it.');
  }
  const trips = await Trip.find({ userId: u._id }).select('_id');
  await Promise.all([
    Expense.deleteMany({ tripId: { $in: trips.map((t) => t._id) } }), Trip.deleteMany({ userId: u._id }),
    SavedItem.deleteMany({ userId: u._id }), Review.deleteMany({ userId: u._id }), u.deleteOne(),
  ]);
  res.json({ message: 'User deleted' });
});

exports.packages = asyncHandler(async (req, res) => res.json(await Package.find().sort({ createdAt: -1 }).limit(1000)));
exports.messages = asyncHandler(async (req, res) => res.json(await ContactMessage.find().sort({ createdAt: -1 }).limit(500)));
