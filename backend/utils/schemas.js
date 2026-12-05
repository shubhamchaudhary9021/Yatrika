const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const strList = (max = 30) => z.array(z.string().trim().min(1).max(200)).max(max);
const phone = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number');
const password = z.string().min(8, 'Password must be at least 8 characters').max(72).regex(/^(?=.*[A-Za-z])(?=.*\d)/, 'Password must include letters and numbers');
const imageStr = z.string().max(1_500_000, 'Image is too large (max ~1MB)').optional();

const register = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  password,
  role: z.enum(['traveller', 'organizer']).default('traveller'), // admin accounts can never self-register
  phone: z.union([phone, z.literal('')]).optional(),
});
const login = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(72) });
const profile = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.union([phone, z.literal('')]).optional(),
  city: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(500).optional(),
});
const changePassword = z.object({ currentPassword: z.string().min(1), newPassword: password });

const destination = z.object({
  name: z.string().trim().min(2).max(100),
  country: z.string().trim().min(1).max(80),
  category: z.enum(['Beach', 'Heritage', 'Adventure', 'Nature', 'City', 'Romance', 'Culture', 'Spiritual']),
  perDay: z.coerce.number().positive(),
  best: z.string().trim().max(80).optional(),
  rating: z.coerce.number().min(1).max(5).optional(),
  desc: z.string().trim().min(20).max(2000),
  attractions: strList().min(1),
  activities: strList().optional(),
  tips: strList().optional(),
  featured: z.boolean().optional(),
  image: imageStr,
});

const pkg = z.object({
  title: z.string().trim().min(3).max(120),
  destId: objectId,
  days: z.coerce.number().int().min(1).max(30),
  price: z.coerce.number().min(1).max(10_000_000),
  seats: z.coerce.number().int().min(0).max(200),
  types: strList(10).optional(),
  includes: strList().optional(),
  excludes: strList().optional(),
  image: imageStr,
});

const bookingCreate = z.object({
  packageId: objectId,
  travelDate: isoDate,
  travellers: z.coerce.number().int().min(1).max(10),
  lead: z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email(), phone }),
  others: z.array(z.string().trim().min(2).max(80)).max(9).optional(),
});

const tripBase = z.object({
  title: z.string().trim().min(2).max(120),
  destId: objectId,
  start: isoDate,
  end: isoDate,
  travellers: z.coerce.number().int().min(1).max(50).optional(),
  budget: z.coerce.number().min(0).optional(),
  type: z.string().trim().max(40).optional(),
  accommodation: z.string().trim().max(40).optional(),
  itinerary: z.array(z.record(z.any())).max(60).optional(),
});
const endOk = (t) => !t.start || !t.end || t.end >= t.start;
const endMsg = { message: 'End date must be on or after the start date', path: ['end'] };
const trip = tripBase.refine(endOk, endMsg);
const tripUpdate = tripBase.partial().refine(endOk, endMsg);
const seats = z.object({ seats: z.coerce.number().int().min(0).max(200) });

const expense = z.object({
  tripId: objectId,
  category: z.enum(['Accommodation', 'Transportation', 'Food', 'Activities', 'Shopping', 'Other']),
  title: z.string().trim().min(1).max(120),
  amount: z.coerce.number().positive().max(100_000_000),
  date: isoDate,
});

const review = z.object({ packageId: objectId, rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().min(10).max(1000) });
const saved = z.object({ type: z.enum(['destination', 'package']), refId: objectId });
const contact = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  subject: z.string().trim().min(1).max(140),
  message: z.string().trim().min(15).max(2000),
});

module.exports = {
  register, login, profile, changePassword, destination, pkg, bookingCreate, trip, tripUpdate, seats, expense, review, saved, contact,
  statusBody: (values) => z.object({ status: z.enum(values) }),
};
