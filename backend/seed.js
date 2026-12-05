/**
 * Safe seed script.
 *  - Inserts catalogue data (destinations, packages) ONLY when it does not exist yet (matched by name/title).
 *  - NEVER deletes or overwrites existing users, bookings, trips, expenses, reviews or edited catalogue records.
 *  - Seeded organizer accounts get random, discarded passwords: nobody can log in to them.
 *  - An admin is created only when SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are set in your own .env.
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { User, Destination, Package } = require('./models');
const catalog = require('./data/catalog.json');

async function seed() {
  env.assertReady();
  await connectDB();
  const out = { destinations: 0, packages: 0, organizers: 0, admin: 'skipped' };

  const organizerIds = {};
  for (const o of catalog.organizers) {
    let u = await User.findOne({ email: o.email });
    if (!u) {
      u = await User.create({ name: o.name, email: o.email, role: 'organizer', status: 'active', passwordHash: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), env.bcryptRounds) });
      out.organizers++;
    }
    organizerIds[o.name] = u._id;
  }

  const destIds = {};
  for (const { key, ...d } of catalog.destinations) {
    let doc = await Destination.findOne({ name: d.name, country: d.country });
    if (!doc) { doc = await Destination.create(d); out.destinations++; }
    destIds[key] = doc._id;
  }

  for (const p of catalog.packages) {
    const { destKey, organizer, ...rest } = p;
    if (await Package.exists({ title: p.title })) continue;
    await Package.create({ ...rest, destId: destIds[destKey], organizerId: organizerIds[organizer], status: 'approved' });
    out.packages++;
  }

  const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: pw, SEED_ADMIN_NAME: name } = process.env;
  if (email && pw) {
    if (pw.length < 10) throw new Error('SEED_ADMIN_PASSWORD must be at least 10 characters');
    if (await User.exists({ email: email.toLowerCase() })) out.admin = 'already exists (left unchanged)';
    else { await User.create({ name: name || 'Yatrika Admin', email, role: 'admin', status: 'active', passwordHash: await bcrypt.hash(pw, env.bcryptRounds) }); out.admin = 'created'; }
  } else {
    out.admin = 'skipped (set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env to create one)';
  }

  console.log('Seed finished:', out);
  await mongoose.disconnect();
}

seed().catch(async (e) => { console.error('Seed failed:', e.message); await mongoose.disconnect(); process.exit(1); });
