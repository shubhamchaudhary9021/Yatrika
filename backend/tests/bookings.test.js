const { SeatInventory } = require('../models');
const { addDaysISO } = require('../utils/dates');
const { setup, teardown, clear, api, bearer, makeUser, makeDestination, makePackage, makeBooking, DATE, LEAD } = require('./helpers');

beforeAll(setup); afterAll(teardown); beforeEach(clear);

async function world(pkgOver = {}) {
  const org = await makeUser('organizer'); const trav = await makeUser('traveller'); const d = await makeDestination();
  const pkg = await makePackage(org.user, d, pkgOver);
  return { org, trav, pkg };
}
const book = (token, pkg, o = {}) => api().post('/api/bookings').set(bearer(token)).send({ packageId: String(pkg._id), travelDate: DATE(), travellers: 2, lead: LEAD, ...o });

describe('creating bookings', () => {
  test('server calculates the total (price x travellers + 5% GST) and ignores client totals', async () => {
    const { trav, pkg } = await world({ price: 10000 });
    const res = await book(trav.token, pkg, { travellers: 3, total: 1, subtotal: 1 });
    expect(res.status).toBe(201);
    expect(res.body.subtotal).toBe(30000);
    expect(res.body.tax).toBe(1500);
    expect(res.body.total).toBe(31500);
    expect(res.body.status).toBe('pending');
    expect(res.body.ref).toMatch(/^YTR-\d{6}$/);
    expect(res.body.payment).toMatch(/simulated/i);
    expect(res.body.userId).toBe(String(trav.user._id));
  });
  test('booking references are unique', async () => {
    const { trav, pkg } = await world({ seats: 10 });
    const a = await book(trav.token, pkg, { travellers: 1 }); const b = await book(trav.token, pkg, { travellers: 1 });
    expect(a.body.ref).not.toBe(b.body.ref);
  });
  test('requires login and the traveller role', async () => {
    const { org, pkg } = await world();
    expect((await api().post('/api/bookings').send({})).status).toBe(401);
    expect((await book(org.token, pkg)).status).toBe(403);
  });
  test('rejects past dates, non-departure dates, bad traveller counts and bad phone', async () => {
    const { trav, pkg } = await world();
    expect((await book(trav.token, pkg, { travelDate: '2020-01-07' })).status).toBe(400);
    expect((await book(trav.token, pkg, { travelDate: addDaysISO(2) })).status).toBe(400);
    expect((await book(trav.token, pkg, { travellers: 0 })).status).toBe(400);
    expect((await book(trav.token, pkg, { travellers: 11 })).status).toBe(400);
    expect((await book(trav.token, pkg, { lead: { ...LEAD, phone: '123' } })).status).toBe(400);
  });
  test('only approved packages can be booked', async () => {
    const { trav, pkg } = await world({ status: 'pending' });
    expect((await book(trav.token, pkg)).status).toBe(404);
  });
});

describe('capacity', () => {
  test('rejects bookings above the remaining capacity and reports seats left', async () => {
    const { trav, pkg } = await world({ seats: 5 });
    expect((await book(trav.token, pkg, { travellers: 4 })).status).toBe(201);
    const res = await book(trav.token, pkg, { travellers: 2 });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/1 seat/);
    const av = await api().get(`/api/packages/${pkg._id}/availability`);
    expect(av.body.dates.find((x) => x.date === DATE()).seatsLeft).toBe(1);
  });
  test('capacity is tracked per departure date', async () => {
    const { trav, pkg } = await world({ seats: 2 });
    const { departures } = require('../utils/dates');
    const [d1, d2] = departures(8);
    expect((await book(trav.token, pkg, { travelDate: d1 })).status).toBe(201);
    expect((await book(trav.token, pkg, { travelDate: d1 })).status).toBe(409);
    expect((await book(trav.token, pkg, { travelDate: d2 })).status).toBe(201);
  });
  test('simultaneous requests can never oversell (6 seats, 5 parallel bookings of 2)', async () => {
    const { trav, pkg } = await world({ seats: 6 });
    const results = await Promise.all(Array.from({ length: 5 }, () => book(trav.token, pkg, { travellers: 2 })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409)).toHaveLength(2);
    const row = await SeatInventory.findOne({ packageId: pkg._id, date: DATE() });
    expect(row.booked).toBe(6);
  });
  test('a party bigger than the whole capacity is refused', async () => {
    const { trav, pkg } = await world({ seats: 3 });
    expect((await book(trav.token, pkg, { travellers: 4 })).status).toBe(409);
  });
});

describe('history, ownership and cancellation', () => {
  test('travellers see only their own bookings', async () => {
    const { trav, pkg } = await world(); const other = await makeUser('traveller');
    await book(trav.token, pkg, { travellers: 1 });
    expect((await api().get('/api/bookings/mine').set(bearer(trav.token))).body).toHaveLength(1);
    expect((await api().get('/api/bookings/mine').set(bearer(other.token))).body).toHaveLength(0);
  });
  test('booking details are private to the traveller, the package organizer and admins', async () => {
    const { org, trav, pkg } = await world(); const other = await makeUser('traveller'); const org2 = await makeUser('organizer'); const admin = await makeUser('admin');
    const id = (await book(trav.token, pkg)).body.id;
    expect((await api().get(`/api/bookings/${id}`).set(bearer(trav.token))).status).toBe(200);
    expect((await api().get(`/api/bookings/${id}`).set(bearer(org.token))).status).toBe(200);
    expect((await api().get(`/api/bookings/${id}`).set(bearer(admin.token))).status).toBe(200);
    expect((await api().get(`/api/bookings/${id}`).set(bearer(other.token))).status).toBe(404);
    expect((await api().get(`/api/bookings/${id}`).set(bearer(org2.token))).status).toBe(404);
  });
  test('cancelling frees the seats', async () => {
    const { trav, pkg } = await world({ seats: 2 });
    const id = (await book(trav.token, pkg)).body.id;
    expect((await book(trav.token, pkg, { travellers: 1 })).status).toBe(409);
    const res = await api().patch(`/api/bookings/${id}/status`).set(bearer(trav.token)).send({ status: 'cancelled' });
    expect(res.status).toBe(200); expect(res.body.status).toBe('cancelled');
    expect((await book(trav.token, pkg)).status).toBe(201);
  });
  test('cannot cancel within 7 days of departure, nor someone else\'s booking, nor confirm your own', async () => {
    const { org, trav, pkg } = await world(); const other = await makeUser('traveller');
    const soon = await makeBooking(pkg, trav.user, { travelDate: addDaysISO(3) });
    expect((await api().patch(`/api/bookings/${soon._id}/status`).set(bearer(trav.token)).send({ status: 'cancelled' })).status).toBe(409);
    const fine = await makeBooking(pkg, trav.user, { travelDate: addDaysISO(30) });
    expect((await api().patch(`/api/bookings/${fine._id}/status`).set(bearer(other.token)).send({ status: 'cancelled' })).status).toBe(403);
    expect((await api().patch(`/api/bookings/${fine._id}/status`).set(bearer(trav.token)).send({ status: 'confirmed' })).status).toBe(403);
    expect(org).toBeTruthy();
  });
});

describe('organizer and admin management', () => {
  test('organizer sees bookings with traveller details and can confirm then complete', async () => {
    const { org, trav, pkg } = await world();
    const id = (await book(trav.token, pkg)).body.id;
    const list = await api().get('/api/bookings/organizer').set(bearer(org.token));
    expect(list.body.bookings).toHaveLength(1);
    expect(list.body.travellers[0].email).toBe(trav.email);
    expect((await api().patch(`/api/bookings/${id}/status`).set(bearer(org.token)).send({ status: 'confirmed' })).body.status).toBe('confirmed');
    expect((await api().patch(`/api/bookings/${id}/status`).set(bearer(org.token)).send({ status: 'completed' })).body.status).toBe('completed');
    expect((await api().patch(`/api/bookings/${id}/status`).set(bearer(org.token)).send({ status: 'pending' })).status).toBe(409);
  });
  test('rejecting a booking frees seats; another organizer cannot touch it', async () => {
    const { org, trav, pkg } = await world({ seats: 2 }); const org2 = await makeUser('organizer');
    const id = (await book(trav.token, pkg)).body.id;
    expect((await api().patch(`/api/bookings/${id}/status`).set(bearer(org2.token)).send({ status: 'confirmed' })).status).toBe(403);
    expect((await api().get('/api/bookings/organizer').set(bearer(org2.token))).body.bookings).toHaveLength(0);
    await api().patch(`/api/bookings/${id}/status`).set(bearer(org.token)).send({ status: 'rejected' });
    expect((await book(trav.token, pkg)).status).toBe(201);
  });
  test('admin can list all bookings and set any status; others cannot list all', async () => {
    const { org, trav, pkg } = await world(); const admin = await makeUser('admin');
    const id = (await book(trav.token, pkg)).body.id;
    expect((await api().get('/api/bookings/admin').set(bearer(admin.token))).body).toHaveLength(1);
    expect((await api().get('/api/bookings/admin').set(bearer(org.token))).status).toBe(403);
    expect((await api().get('/api/bookings/admin').set(bearer(trav.token))).status).toBe(403);
    expect((await api().patch(`/api/bookings/${id}/status`).set(bearer(admin.token)).send({ status: 'completed' })).status).toBe(200);
  });
  test('admin re-activating a cancelled booking on a full departure is refused', async () => {
    const { trav, pkg } = await world({ seats: 2 }); const admin = await makeUser('admin');
    const id = (await book(trav.token, pkg)).body.id;
    await api().patch(`/api/bookings/${id}/status`).set(bearer(admin.token)).send({ status: 'cancelled' });
    await book(trav.token, pkg); // takes the freed seats
    const res = await api().patch(`/api/bookings/${id}/status`).set(bearer(admin.token)).send({ status: 'confirmed' });
    expect(res.status).toBe(409);
  });
  test('organizer stats summarise performance per package', async () => {
    const { org, trav, pkg } = await world();
    const id = (await book(trav.token, pkg)).body.id;
    await api().patch(`/api/bookings/${id}/status`).set(bearer(org.token)).send({ status: 'confirmed' });
    const res = await api().get('/api/organizer/stats').set(bearer(org.token));
    expect(res.body.totalBookings).toBe(1);
    expect(res.body.revenue).toBe(21000);
    expect(res.body.perPackage[0].travellers).toBe(2);
  });
});
