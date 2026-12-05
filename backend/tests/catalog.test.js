const { setup, teardown, clear, api, bearer, makeUser, makeDestination, makePackage, makeBooking } = require('./helpers');

beforeAll(setup); afterAll(teardown); beforeEach(clear);

const destBody = { name: 'Hampi', country: 'India', category: 'Heritage', perDay: 3000, desc: 'Boulder-strewn ruins of the Vijayanagara empire.', attractions: ['Virupaksha Temple'] };
const pkgBody = (destId, o = {}) => ({ title: 'Hampi Heritage Walk', destId: String(destId), days: 3, price: 9000, seats: 10, types: ['Cultural'], includes: ['Hotel'], excludes: ['Flights'], ...o });

describe('destinations', () => {
  test('public list, search and filters', async () => {
    await makeDestination({ name: 'Goa', category: 'Beach' });
    await makeDestination({ name: 'Paris', country: 'France', category: 'Romance', domestic: false });
    expect((await api().get('/api/destinations')).body).toHaveLength(2);
    expect((await api().get('/api/destinations?q=paris')).body.map((d) => d.name)).toEqual(['Paris']);
    expect((await api().get('/api/destinations?category=Beach')).body).toHaveLength(1);
    expect((await api().get('/api/destinations?country=france')).body).toHaveLength(1);
    expect((await api().get('/api/destinations?domestic=true')).body.map((d) => d.name)).toEqual(['Goa']);
  });
  test('featured filter', async () => {
    await makeDestination({ name: 'Goa', featured: true });
    await makeDestination({ name: 'Paris', country: 'France', featured: false });
    expect((await api().get('/api/destinations?featured=true')).body).toHaveLength(1);
  });
  test('get by id, 404 and 400', async () => {
    const d = await makeDestination();
    const ok = await api().get(`/api/destinations/${d._id}`);
    expect(ok.status).toBe(200);
    expect(ok.body.id).toBe(String(d._id));
    expect((await api().get('/api/destinations/64b000000000000000000000')).status).toBe(404);
    expect((await api().get('/api/destinations/not-an-id')).status).toBe(400);
  });
  test('only admin can create, update, delete', async () => {
    const admin = await makeUser('admin'); const trav = await makeUser('traveller');
    expect((await api().post('/api/destinations').send(destBody)).status).toBe(401);
    expect((await api().post('/api/destinations').set(bearer(trav.token)).send(destBody)).status).toBe(403);
    const created = await api().post('/api/destinations').set(bearer(admin.token)).send(destBody);
    expect(created.status).toBe(201);
    expect(created.body.domestic).toBe(true);
    const id = created.body.id;
    expect((await api().put(`/api/destinations/${id}`).set(bearer(trav.token)).send(destBody)).status).toBe(403);
    const up = await api().put(`/api/destinations/${id}`).set(bearer(admin.token)).send({ ...destBody, perDay: 3500 });
    expect(up.body.perDay).toBe(3500);
    expect((await api().delete(`/api/destinations/${id}`).set(bearer(trav.token))).status).toBe(403);
    expect((await api().delete(`/api/destinations/${id}`).set(bearer(admin.token))).status).toBe(200);
  });
  test('validation errors return 400 with details', async () => {
    const admin = await makeUser('admin');
    const res = await api().post('/api/destinations').set(bearer(admin.token)).send({ ...destBody, desc: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('desc');
  });
  test('cannot delete a destination used by a package', async () => {
    const admin = await makeUser('admin'); const org = await makeUser('organizer'); const d = await makeDestination();
    await makePackage(org.user, d);
    expect((await api().delete(`/api/destinations/${d._id}`).set(bearer(admin.token))).status).toBe(409);
  });
});

describe('packages', () => {
  test('organizer creates a package as pending and it is hidden from the public until approved', async () => {
    const org = await makeUser('organizer'); const admin = await makeUser('admin'); const d = await makeDestination();
    const res = await api().post('/api/packages').set(bearer(org.token)).send(pkgBody(d._id));
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
    expect(res.body.organizerId).toBe(String(org.user._id));
    expect((await api().get('/api/packages')).body).toHaveLength(0);
    expect((await api().get(`/api/packages/${res.body.id}`)).status).toBe(404);
    expect((await api().get(`/api/packages/${res.body.id}`).set(bearer(org.token))).status).toBe(200); // owner can still see it
    const ap = await api().patch(`/api/packages/${res.body.id}/status`).set(bearer(admin.token)).send({ status: 'approved' });
    expect(ap.body.status).toBe('approved');
    expect((await api().get('/api/packages')).body).toHaveLength(1);
  });
  test('organizer cannot approve their own package', async () => {
    const org = await makeUser('organizer'); const d = await makeDestination(); const p = await makePackage(org.user, d, { status: 'pending' });
    expect((await api().patch(`/api/packages/${p._id}/status`).set(bearer(org.token)).send({ status: 'approved' })).status).toBe(403);
  });
  test('travellers cannot create packages; pending organizers cannot either', async () => {
    const trav = await makeUser('traveller'); const pend = await makeUser('organizer', { status: 'pending' }); const d = await makeDestination();
    expect((await api().post('/api/packages').set(bearer(trav.token)).send(pkgBody(d._id))).status).toBe(403);
    expect((await api().post('/api/packages').set(bearer(pend.token)).send(pkgBody(d._id))).status).toBe(403);
  });
  test('validates price, seats and destination', async () => {
    const org = await makeUser('organizer'); const d = await makeDestination();
    expect((await api().post('/api/packages').set(bearer(org.token)).send(pkgBody(d._id, { price: -5 }))).status).toBe(400);
    expect((await api().post('/api/packages').set(bearer(org.token)).send(pkgBody(d._id, { seats: 500 }))).status).toBe(400);
    expect((await api().post('/api/packages').set(bearer(org.token)).send(pkgBody('64b000000000000000000000'))).status).toBe(400);
  });
  test('ownership: another organizer cannot edit or delete', async () => {
    const a = await makeUser('organizer'); const b = await makeUser('organizer'); const d = await makeDestination(); const p = await makePackage(a.user, d);
    expect((await api().put(`/api/packages/${p._id}`).set(bearer(b.token)).send(pkgBody(d._id))).status).toBe(403);
    expect((await api().patch(`/api/packages/${p._id}/seats`).set(bearer(b.token)).send({ seats: 1 })).status).toBe(403);
    expect((await api().delete(`/api/packages/${p._id}`).set(bearer(b.token))).status).toBe(403);
    expect((await api().delete(`/api/packages/${p._id}`).set(bearer(a.token))).status).toBe(200);
  });
  test('editing sends an approved package back to pending; seat changes do not', async () => {
    const org = await makeUser('organizer'); const d = await makeDestination(); const p = await makePackage(org.user, d);
    const seats = await api().patch(`/api/packages/${p._id}/seats`).set(bearer(org.token)).send({ seats: 12 });
    expect(seats.body.status).toBe('approved'); expect(seats.body.seats).toBe(12);
    const edit = await api().put(`/api/packages/${p._id}`).set(bearer(org.token)).send(pkgBody(d._id, { title: 'Renamed package' }));
    expect(edit.body.status).toBe('pending');
  });
  test('search and filters', async () => {
    const org = await makeUser('organizer'); const d = await makeDestination(); const paris = await makeDestination({ name: 'Paris', country: 'France' });
    await makePackage(org.user, d, { title: 'Goa Beach Escape', price: 10000, days: 4 });
    await makePackage(org.user, paris, { title: 'Paris Romance', price: 90000, days: 6, types: ['Honeymoon'] });
    expect((await api().get('/api/packages?q=paris')).body).toHaveLength(1);
    expect((await api().get('/api/packages?maxPrice=20000')).body.map((p) => p.title)).toEqual(['Goa Beach Escape']);
    expect((await api().get('/api/packages?type=Honeymoon')).body).toHaveLength(1);
    expect((await api().get('/api/packages?minDays=5')).body.map((p) => p.title)).toEqual(['Paris Romance']);
    expect((await api().get('/api/packages?sort=high')).body[0].title).toBe('Paris Romance');
  });
  test('availability lists upcoming departures with seats left', async () => {
    const org = await makeUser('organizer'); const d = await makeDestination(); const p = await makePackage(org.user, d, { seats: 8 });
    const res = await api().get(`/api/packages/${p._id}/availability`);
    expect(res.status).toBe(200);
    expect(res.body.dates).toHaveLength(8);
    expect(res.body.dates[0].seatsLeft).toBe(8);
  });
  test('packages with bookings cannot be deleted', async () => {
    const org = await makeUser('organizer'); const t = await makeUser('traveller'); const d = await makeDestination(); const p = await makePackage(org.user, d);
    await makeBooking(p, t.user);
    expect((await api().delete(`/api/packages/${p._id}`).set(bearer(org.token))).status).toBe(409);
  });
  test('GET /packages/mine returns only the organizer\'s packages in all statuses', async () => {
    const a = await makeUser('organizer'); const b = await makeUser('organizer'); const d = await makeDestination();
    await makePackage(a.user, d, { status: 'pending' }); await makePackage(b.user, d);
    const res = await api().get('/api/packages/mine').set(bearer(a.token));
    expect(res.body).toHaveLength(1);
    expect((await api().get('/api/packages/mine').set(bearer((await makeUser('traveller')).token))).status).toBe(403);
  });
});
