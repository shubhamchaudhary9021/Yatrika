process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.BCRYPT_ROUNDS = '4';

const mongoose = require('mongoose');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const { User, Destination, Package, Booking } = require('../models');
const { departures } = require('../utils/dates');

let mongod;
exports.setup = async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('yatrika_test'));
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // build unique indexes before tests run
};
exports.teardown = async () => { await mongoose.disconnect(); await mongod.stop(); };
exports.clear = async () => { for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({}); };

exports.api = () => request(app);
exports.bearer = (token) => ({ Authorization: `Bearer ${token}` });
exports.PASSWORD = 'Passw0rdTest';

let n = 0;
/** Creates a user directly in the DB, logs in through the real endpoint and returns { user, token }. */
exports.makeUser = async (role = 'traveller', extra = {}) => {
  const email = extra.email || `${role}${++n}@example.com`;
  const user = await User.create({ name: extra.name || `Test ${role} ${n}`, email, role, status: extra.status || 'active', passwordHash: await bcrypt.hash(exports.PASSWORD, 4) });
  const res = await request(app).post('/api/auth/login').send({ email, password: exports.PASSWORD });
  return { user, token: res.body.token, email };
};

exports.makeDestination = (o = {}) => Destination.create({
  name: 'Goa', country: 'India', category: 'Beach', perDay: 4500, desc: 'Sun-soaked beaches and a legendary food scene.',
  attractions: ['Baga Beach'], activities: ['Water sports'], tips: [], domestic: true, ...o,
});

exports.makePackage = async (organizer, dest, o = {}) => Package.create({
  title: 'Goa Beach Escape', destId: dest._id, organizerId: organizer._id, days: 4, price: 10000, seats: 6, types: ['Beach'],
  includes: ['Hotel'], excludes: ['Flights'], status: 'approved', ...o,
});

exports.makeBooking = (pkg, traveller, o = {}) => Booking.create({
  ref: 'YTR-' + Math.floor(100000 + Math.random() * 899999), packageId: pkg._id, userId: traveller._id, organizerId: pkg.organizerId,
  travelDate: departures(8)[0], travellers: 2, subtotal: pkg.price * 2, tax: pkg.price * 0.1, total: pkg.price * 2.1, status: 'pending',
  lead: { name: 'Lead', email: 'lead@example.com', phone: '9876543210' }, ...o,
});

exports.DATE = () => departures(8)[0];
exports.LEAD = { name: 'Asha Rao', email: 'asha@example.com', phone: '9876543210' };
