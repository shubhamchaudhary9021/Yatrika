const { Destination, Package, Trip } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.list = asyncHandler(async (req, res) => {
  const { q, category, country, location, featured, domestic } = req.query;
  const f = {};
  if (category) f.category = String(category);
  if (country) f.country = new RegExp(`^${esc(country)}$`, 'i');
  if (location) f.$or = [{ name: new RegExp(esc(location), 'i') }, { country: new RegExp(esc(location), 'i') }];
  if (featured === 'true') f.featured = true;
  if (domestic === 'true' || domestic === 'false') f.domestic = domestic === 'true';
  if (q) {
    const rx = new RegExp(esc(q), 'i');
    f.$and = [{ $or: [{ name: rx }, { country: rx }, { desc: rx }, { attractions: rx }] }];
  }
  res.json(await Destination.find(f).sort({ featured: -1, name: 1 }).limit(500));
});

exports.get = asyncHandler(async (req, res) => {
  const d = await Destination.findById(req.params.id);
  if (!d) throw new ApiError(404, 'Destination not found');
  res.json(d);
});

const withDomestic = (b) => ({ ...b, domestic: b.country.trim().toLowerCase() === 'india' });

exports.create = asyncHandler(async (req, res) => {
  const body = { ...req.body, activities: req.body.activities?.length ? req.body.activities : req.body.attractions };
  res.status(201).json(await Destination.create(withDomestic(body)));
});

exports.update = asyncHandler(async (req, res) => {
  const d = await Destination.findById(req.params.id);
  if (!d) throw new ApiError(404, 'Destination not found');
  d.set(withDomestic(req.body));
  await d.save();
  res.json(d);
});

exports.remove = asyncHandler(async (req, res) => {
  const d = await Destination.findById(req.params.id);
  if (!d) throw new ApiError(404, 'Destination not found');
  const inUse = (await Package.exists({ destId: d._id })) || (await Trip.exists({ destId: d._id }));
  if (inUse) throw new ApiError(409, 'This destination is used by packages or trips and cannot be deleted.');
  await d.deleteOne();
  res.json({ message: 'Destination deleted' });
});
