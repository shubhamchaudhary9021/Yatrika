const { setup, teardown, clear, api, bearer, makeUser, makeDestination, makePackage, makeBooking } = require('./helpers');

beforeAll(setup); afterAll(teardown); beforeEach(clear);

const tripBody = (destId, o = {}) => ({ title: 'Goa with friends', destId: String(destId), start: '2027-01-10', end: '2027-01-14', travellers: 4, budget: 40000, type: 'Friends', accommodation: 'Standard', ...o });
const itinerary = [{ day: 1, title: 'Arrive', morning: ['Check in'], afternoon: ['Beach'], evening: ['Dinner'], spend: 4500, notes: 'Pack sunscreen' }];

describe('trips', () => {
  test('create, list, read, update and delete my trip', async () => {
    const u = await makeUser(); const d = await makeDestination();
    const created = await api().post('/api/trips').set(bearer(u.token)).send(tripBody(d._id, { itinerary }));
    expect(created.status).toBe(201);
    expect(created.body.userId).toBe(String(u.user._id));
    const id = created.body.id;
    expect((await api().get('/api/trips').set(bearer(u.token))).body).toHaveLength(1);
    const got = await api().get(`/api/trips/${id}`).set(bearer(u.token));
    expect(got.body.itinerary[0].notes).toBe('Pack sunscreen'); // itinerary persisted in MongoDB
    const edit = await api().patch(`/api/trips/${id}`).set(bearer(u.token)).send({ budget: 55000, itinerary: [...itinerary, { day: 2, title: 'Explore', morning: [], afternoon: [], evening: [], spend: 3000 }] });
    expect(edit.body.budget).toBe(55000);
    expect(edit.body.itinerary).toHaveLength(2);
    expect(edit.body.title).toBe('Goa with friends'); // untouched fields preserved
    expect((await api().delete(`/api/trips/${id}`).set(bearer(u.token))).status).toBe(200);
    expect((await api().get('/api/trips').set(bearer(u.token))).body).toHaveLength(0);
  });
  test('requires login', async () => {
    expect((await api().get('/api/trips')).status).toBe(401);
    expect((await api().post('/api/trips').send({})).status).toBe(401);
  });
  test('users cannot read, edit or delete each other\'s trips', async () => {
    const a = await makeUser(); const b = await makeUser(); const d = await makeDestination();
    const id = (await api().post('/api/trips').set(bearer(a.token)).send(tripBody(d._id))).body.id;
    expect((await api().get(`/api/trips/${id}`).set(bearer(b.token))).status).toBe(404);
    expect((await api().patch(`/api/trips/${id}`).set(bearer(b.token)).send({ title: 'Hacked' })).status).toBe(404);
    expect((await api().delete(`/api/trips/${id}`).set(bearer(b.token))).status).toBe(404);
    expect((await api().get('/api/trips').set(bearer(b.token))).body).toHaveLength(0);
  });
  test('validates dates and destination', async () => {
    const u = await makeUser(); const d = await makeDestination();
    expect((await api().post('/api/trips').set(bearer(u.token)).send(tripBody(d._id, { start: '2027-01-14', end: '2027-01-10' }))).status).toBe(400);
    expect((await api().post('/api/trips').set(bearer(u.token)).send(tripBody(d._id, { start: 'tomorrow' }))).status).toBe(400);
    expect((await api().post('/api/trips').set(bearer(u.token)).send(tripBody('64b000000000000000000000'))).status).toBe(400);
  });
});

describe('expenses', () => {
  async function setupTrip() {
    const u = await makeUser(); const d = await makeDestination();
    const trip = (await api().post('/api/trips').set(bearer(u.token)).send(tripBody(d._id, { budget: 10000 }))).body;
    return { u, trip };
  }
  const exp = (tripId, o = {}) => ({ tripId, category: 'Food', title: 'Dinner', amount: 1200, date: '2027-01-11', ...o });

  test('add, list, edit, delete', async () => {
    const { u, trip } = await setupTrip();
    const created = await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id));
    expect(created.status).toBe(201);
    expect((await api().get(`/api/expenses?tripId=${trip.id}`).set(bearer(u.token))).body).toHaveLength(1);
    const up = await api().put(`/api/expenses/${created.body.id}`).set(bearer(u.token)).send(exp(trip.id, { amount: 1500, title: 'Big dinner' }));
    expect(up.body.amount).toBe(1500);
    expect((await api().delete(`/api/expenses/${created.body.id}`).set(bearer(u.token))).status).toBe(200);
    expect((await api().get('/api/expenses').set(bearer(u.token))).body).toHaveLength(0);
  });
  test('summary totals by category and flags overspending', async () => {
    const { u, trip } = await setupTrip();
    await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id, { amount: 6000 }));
    await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id, { category: 'Shopping', title: 'Gifts', amount: 5000 }));
    const s = (await api().get(`/api/expenses/summary/${trip.id}`).set(bearer(u.token))).body;
    expect(s.spent).toBe(11000); expect(s.remaining).toBe(-1000); expect(s.overBudget).toBe(true);
    expect(s.byCategory.find((c) => c.category === 'Food').total).toBe(6000);
  });
  test('validates amount, category and date', async () => {
    const { u, trip } = await setupTrip();
    expect((await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id, { amount: -5 }))).status).toBe(400);
    expect((await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id, { amount: 0 }))).status).toBe(400);
    expect((await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id, { category: 'Gambling' }))).status).toBe(400);
    expect((await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id, { date: '11/01/2027' }))).status).toBe(400);
  });
  test('expenses are private: no adding to, reading or changing another user\'s trip/expenses', async () => {
    const { u, trip } = await setupTrip(); const other = await makeUser();
    const mine = (await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id))).body;
    expect((await api().post('/api/expenses').set(bearer(other.token)).send(exp(trip.id))).status).toBe(404);
    expect((await api().get('/api/expenses').set(bearer(other.token))).body).toHaveLength(0);
    expect((await api().put(`/api/expenses/${mine.id}`).set(bearer(other.token)).send(exp(trip.id))).status).toBe(404);
    expect((await api().delete(`/api/expenses/${mine.id}`).set(bearer(other.token))).status).toBe(404);
    expect((await api().get(`/api/expenses/summary/${trip.id}`).set(bearer(other.token))).status).toBe(404);
  });
  test('deleting a trip removes its expenses', async () => {
    const { u, trip } = await setupTrip();
    await api().post('/api/expenses').set(bearer(u.token)).send(exp(trip.id));
    await api().delete(`/api/trips/${trip.id}`).set(bearer(u.token));
    expect((await api().get('/api/expenses').set(bearer(u.token))).body).toHaveLength(0);
  });
});

describe('reviews', () => {
  async function world() {
    const org = await makeUser('organizer'); const trav = await makeUser('traveller'); const admin = await makeUser('admin'); const d = await makeDestination();
    const pkg = await makePackage(org.user, d);
    return { org, trav, admin, pkg };
  }
  const post = (token, pkg, o = {}) => api().post('/api/reviews').set(bearer(token)).send({ packageId: String(pkg._id), rating: 5, comment: 'Wonderful trip, well organised.', ...o });

  test('only travellers who completed a trip can review', async () => {
    const { trav, pkg } = await world();
    expect((await post(trav.token, pkg)).status).toBe(403);
    await makeBooking(pkg, trav.user, { status: 'confirmed' });
    expect((await post(trav.token, pkg)).status).toBe(403);
  });
  test('review is pending, hidden from the public until an admin approves it', async () => {
    const { trav, admin, pkg } = await world();
    await makeBooking(pkg, trav.user, { status: 'completed' });
    const r = await post(trav.token, pkg);
    expect(r.status).toBe(201); expect(r.body.status).toBe('pending');
    expect((await api().get('/api/reviews')).body).toHaveLength(0);
    expect((await api().get('/api/reviews/mine').set(bearer(trav.token))).body).toHaveLength(1);
    expect((await api().patch(`/api/admin/reviews/${r.body.id}`).set(bearer(admin.token)).send({ status: 'approved' })).body.status).toBe('approved');
    expect((await api().get(`/api/reviews?packageId=${pkg._id}`)).body).toHaveLength(1);
    await api().patch(`/api/admin/reviews/${r.body.id}`).set(bearer(admin.token)).send({ status: 'hidden' });
    expect((await api().get('/api/reviews')).body).toHaveLength(0);
  });
  test('one review per traveller per package', async () => {
    const { trav, pkg } = await world();
    await makeBooking(pkg, trav.user, { status: 'completed' });
    expect((await post(trav.token, pkg)).status).toBe(201);
    expect((await post(trav.token, pkg)).status).toBe(409);
  });
  test('validates rating and comment length', async () => {
    const { trav, pkg } = await world();
    await makeBooking(pkg, trav.user, { status: 'completed' });
    expect((await post(trav.token, pkg, { rating: 6 })).status).toBe(400);
    expect((await post(trav.token, pkg, { rating: 0 })).status).toBe(400);
    expect((await post(trav.token, pkg, { comment: 'short' })).status).toBe(400);
  });
  test('moderation is admin-only; authors and admins can delete, others cannot', async () => {
    const { trav, admin, org, pkg } = await world(); const other = await makeUser('traveller');
    await makeBooking(pkg, trav.user, { status: 'completed' });
    const r = (await post(trav.token, pkg)).body;
    expect((await api().patch(`/api/admin/reviews/${r.id}`).set(bearer(trav.token)).send({ status: 'approved' })).status).toBe(403);
    expect((await api().patch(`/api/admin/reviews/${r.id}`).set(bearer(org.token)).send({ status: 'approved' })).status).toBe(403);
    expect((await api().get('/api/admin/reviews').set(bearer(admin.token))).body).toHaveLength(1);
    expect((await api().delete(`/api/reviews/${r.id}`).set(bearer(other.token))).status).toBe(404);
    expect((await api().delete(`/api/reviews/${r.id}`).set(bearer(admin.token))).status).toBe(200);
  });
  test('organizers cannot post reviews', async () => {
    const { org, pkg } = await world();
    expect((await post(org.token, pkg)).status).toBe(403);
  });
});

describe('saved items', () => {
  test('save and remove destinations and packages, without duplicates', async () => {
    const u = await makeUser(); const org = await makeUser('organizer'); const d = await makeDestination(); const p = await makePackage(org.user, d);
    const save = (type, refId) => api().post('/api/saved').set(bearer(u.token)).send({ type, refId: String(refId) });
    expect((await save('destination', d._id)).status).toBe(201);
    expect((await save('destination', d._id)).status).toBe(201); // idempotent
    expect((await save('package', p._id)).status).toBe(201);
    expect((await api().get('/api/saved').set(bearer(u.token))).body).toHaveLength(2);
    expect((await api().delete(`/api/saved/destination/${d._id}`).set(bearer(u.token))).status).toBe(200);
    expect((await api().delete(`/api/saved/destination/${d._id}`).set(bearer(u.token))).status).toBe(404);
    expect((await api().get('/api/saved').set(bearer(u.token))).body).toHaveLength(1);
  });
  test('rejects unknown items and unauthenticated requests; lists are per-user', async () => {
    const u = await makeUser(); const other = await makeUser(); const d = await makeDestination();
    expect((await api().post('/api/saved').set(bearer(u.token)).send({ type: 'destination', refId: '64b000000000000000000000' })).status).toBe(404);
    expect((await api().post('/api/saved').set(bearer(u.token)).send({ type: 'hotel', refId: String(d._id) })).status).toBe(400);
    expect((await api().get('/api/saved')).status).toBe(401);
    await api().post('/api/saved').set(bearer(u.token)).send({ type: 'destination', refId: String(d._id) });
    expect((await api().get('/api/saved').set(bearer(other.token))).body).toHaveLength(0);
  });
});
