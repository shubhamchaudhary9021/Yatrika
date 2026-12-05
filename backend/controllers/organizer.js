const { Package, Booking } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

/** Per-package performance for the logged-in organizer. */
exports.stats = asyncHandler(async (req, res) => {
  const packages = await Package.find({ organizerId: req.user._id });
  const rows = await Booking.aggregate([
    { $match: { organizerId: req.user._id } },
    { $group: { _id: { p: '$packageId', s: '$status' }, count: { $sum: 1 }, travellers: { $sum: '$travellers' }, revenue: { $sum: '$total' } } },
  ]);
  const earning = ['confirmed', 'completed'];
  const perPackage = packages.map((p) => {
    const mine = rows.filter((r) => String(r._id.p) === String(p._id));
    return {
      packageId: String(p._id), title: p.title, status: p.status,
      bookings: mine.reduce((a, r) => a + r.count, 0),
      travellers: mine.filter((r) => earning.includes(r._id.s)).reduce((a, r) => a + r.travellers, 0),
      revenue: mine.filter((r) => earning.includes(r._id.s)).reduce((a, r) => a + r.revenue, 0),
    };
  });
  res.json({
    totalPackages: packages.length,
    totalBookings: perPackage.reduce((a, p) => a + p.bookings, 0),
    revenue: perPackage.reduce((a, p) => a + p.revenue, 0),
    perPackage,
  });
});
