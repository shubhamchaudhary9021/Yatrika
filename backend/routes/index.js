const router = require('express').Router();
const S = require('../utils/schemas');
const { validate, validId } = require('../middleware/validate');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const auth = require('../controllers/auth');
const dest = require('../controllers/destinations');
const pkg = require('../controllers/packages');
const bookings = require('../controllers/bookings');
const trips = require('../controllers/trips');
const expenses = require('../controllers/expenses');
const reviews = require('../controllers/reviews');
const saved = require('../controllers/saved');
const admin = require('../controllers/admin');
const organizer = require('../controllers/organizer');
const contact = require('../controllers/contact');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

// Brute-force protection for login/register (disabled under test)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, skip: () => env.isTest, message: { message: 'Too many attempts. Please try again in a few minutes.' } });

// ---- Auth
router.post('/auth/register', authLimiter, validate(S.register), auth.register);
router.post('/auth/login', authLimiter, validate(S.login), auth.login);
router.post('/auth/logout', protect, auth.logout);
router.get('/auth/me', protect, auth.me);
router.patch('/auth/profile', protect, validate(S.profile), auth.updateProfile);
router.post('/auth/change-password', protect, validate(S.changePassword), auth.changePassword);

// ---- Destinations
router.get('/destinations', dest.list);
router.get('/destinations/:id', validId('id'), dest.get);
router.post('/destinations', protect, authorize('admin'), validate(S.destination), dest.create);
router.put('/destinations/:id', protect, authorize('admin'), validId('id'), validate(S.destination), dest.update);
router.delete('/destinations/:id', protect, authorize('admin'), validId('id'), dest.remove);

// ---- Packages
router.get('/packages', pkg.list);
router.get('/packages/mine', protect, authorize('organizer'), pkg.mine);
router.get('/packages/:id', optionalAuth, validId('id'), pkg.get);
router.get('/packages/:id/availability', validId('id'), pkg.availability);
router.post('/packages', protect, authorize('organizer', 'admin'), validate(S.pkg), pkg.create);
router.put('/packages/:id', protect, authorize('organizer', 'admin'), validId('id'), validate(S.pkg), pkg.update);
router.patch('/packages/:id/seats', protect, authorize('organizer', 'admin'), validId('id'), validate(S.seats), pkg.setSeats);
router.patch('/packages/:id/status', protect, authorize('admin'), validId('id'), validate(S.statusBody(['pending', 'approved', 'rejected'])), pkg.setStatus);
router.delete('/packages/:id', protect, authorize('organizer', 'admin'), validId('id'), pkg.remove);

// ---- Bookings
router.post('/bookings', protect, authorize('traveller'), validate(S.bookingCreate), bookings.create);
router.get('/bookings/mine', protect, bookings.mine);
router.get('/bookings/organizer', protect, authorize('organizer'), bookings.organizerList);
router.get('/bookings/admin', protect, authorize('admin'), bookings.adminList);
router.get('/bookings/:id', protect, validId('id'), bookings.get);
router.patch('/bookings/:id/status', protect, validId('id'), validate(S.statusBody(['pending', 'confirmed', 'completed', 'cancelled', 'rejected'])), bookings.setStatus);

// ---- Trips and expenses (personal data: every handler filters by the logged-in user)
router.get('/trips', protect, trips.list);
router.post('/trips', protect, validate(S.trip), trips.create);
router.get('/trips/:id', protect, validId('id'), trips.get);
router.patch('/trips/:id', protect, validId('id'), validate(S.tripUpdate), trips.update);
router.delete('/trips/:id', protect, validId('id'), trips.remove);
router.get('/expenses', protect, expenses.list);
router.get('/expenses/summary/:tripId', protect, validId('tripId'), expenses.summary);
router.post('/expenses', protect, validate(S.expense), expenses.create);
router.put('/expenses/:id', protect, validId('id'), validate(S.expense), expenses.update);
router.delete('/expenses/:id', protect, validId('id'), expenses.remove);

// ---- Reviews, saved items, public directory, contact
router.get('/reviews', reviews.listApproved);
router.get('/reviews/mine', protect, reviews.mine);
router.post('/reviews', protect, authorize('traveller'), validate(S.review), reviews.create);
router.delete('/reviews/:id', protect, validId('id'), reviews.remove);
router.get('/directory', reviews.directory);
router.get('/saved', protect, saved.list);
router.post('/saved', protect, validate(S.saved), saved.add);
router.delete('/saved/:type/:refId', protect, validId('refId'), saved.remove);
router.post('/contact', validate(S.contact), contact.send);

// ---- Organizer
router.get('/organizer/stats', protect, authorize('organizer'), organizer.stats);

// ---- Admin
const adminOnly = [protect, authorize('admin')];
router.get('/admin/stats', ...adminOnly, admin.stats);
router.get('/admin/users', ...adminOnly, admin.users);
router.patch('/admin/users/:id/status', ...adminOnly, validId('id'), validate(S.statusBody(['active', 'pending', 'suspended'])), admin.setUserStatus);
router.delete('/admin/users/:id', ...adminOnly, validId('id'), admin.removeUser);
router.get('/admin/packages', ...adminOnly, admin.packages);
router.get('/admin/reviews', ...adminOnly, reviews.adminList);
router.patch('/admin/reviews/:id', ...adminOnly, validId('id'), validate(S.statusBody(['pending', 'approved', 'hidden'])), reviews.moderate);
router.get('/admin/messages', ...adminOnly, admin.messages);

module.exports = router;
