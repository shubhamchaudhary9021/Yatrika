const { User } = require('../models');
const { setup, teardown, clear, api, bearer, makeUser, makeDestination, makePackage, makeBooking, PASSWORD } = require('./helpers');

beforeAll(setup); afterAll(teardown); beforeEach(clear);

describe('admin permissions', () => {
  const routes = [['get', '/api/admin/stats'], ['get', '/api/admin/users'], ['get', '/api/admin/packages'], ['get', '/api/admin/reviews'], ['get', '/api/admin/messages']];
  test.each(routes)('%s %s is admin-only', async (method, url) => {
    const trav = await makeUser('traveller'); const org = await makeUser('organizer'); const admin = await makeUser('admin');
    expect((await api()[method](url)).status).toBe(401);
    expect((await api()[method](url).set(bearer(trav.token))).status).toBe(403);
    expect((await api()[method](url).set(bearer(org.token))).status).toBe(403);
    expect((await api()[method](url).set(bearer(admin.token))).status).toBe(200);
  });
  test('organizer stats are organizer-only', async () => {
    const trav = await makeUser('traveller'); const admin = await makeUser('admin');
    expect((await api().get('/api/organizer/stats').set(bearer(trav.token))).status).toBe(403);
    expect((await api().get('/api/organizer/stats').set(bearer(admin.token))).status).toBe(403);
  });
});

describe('admin dashboard data', () => {
  test('stats come from recorded data; revenue counts only confirmed and completed bookings', async () => {
    const admin = await makeUser('admin'); const org = await makeUser('organizer'); const t = await makeUser('traveller'); const d = await makeDestination(); const p = await makePackage(org.user, d);
    await makeBooking(p, t.user, { status: 'confirmed', total: 21000 });
    await makeBooking(p, t.user, { status: 'completed', total: 10500 });
    await makeBooking(p, t.user, { status: 'cancelled', total: 99999 });
    await makeBooking(p, t.user, { status: 'pending', total: 5000 });
    const s = (await api().get('/api/admin/stats').set(bearer(admin.token))).body;
    expect(s.totalUsers).toBe(1); expect(s.totalOrganizers).toBe(1); expect(s.totalPackages).toBe(1);
    expect(s.totalDestinations).toBe(1); expect(s.totalBookings).toBe(4);
    expect(s.revenue).toBe(31500);
    expect(s.bookingsByStatus.cancelled).toBe(1);
    expect(s.revenueNote).toMatch(/simulated/i);
  });
  test('user list never exposes password hashes', async () => {
    const admin = await makeUser('admin'); await makeUser('traveller');
    const res = await api().get('/api/admin/users').set(bearer(admin.token));
    expect(res.body.length).toBe(2);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });
});

describe('user management', () => {
  test('approve an organizer so they can create packages', async () => {
    const admin = await makeUser('admin'); const org = await makeUser('organizer', { status: 'pending' }); const d = await makeDestination();
    const body = { title: 'Fresh package', destId: String(d._id), days: 3, price: 5000, seats: 5 };
    expect((await api().post('/api/packages').set(bearer(org.token)).send(body)).status).toBe(403);
    expect((await api().patch(`/api/admin/users/${org.user._id}/status`).set(bearer(admin.token)).send({ status: 'active' })).body.status).toBe('active');
    expect((await api().post('/api/packages').set(bearer(org.token)).send(body)).status).toBe(201);
  });
  test('suspending a user blocks their login and existing token', async () => {
    const admin = await makeUser('admin'); const t = await makeUser('traveller');
    await api().patch(`/api/admin/users/${t.user._id}/status`).set(bearer(admin.token)).send({ status: 'suspended' });
    expect((await api().post('/api/auth/login').send({ email: t.email, password: PASSWORD })).status).toBe(403);
    expect((await api().get('/api/auth/me').set(bearer(t.token))).status).toBe(403);
  });
  test('admin cannot suspend or delete themselves, or delete other admins', async () => {
    const admin = await makeUser('admin'); const admin2 = await makeUser('admin');
    expect((await api().patch(`/api/admin/users/${admin.user._id}/status`).set(bearer(admin.token)).send({ status: 'suspended' })).status).toBe(400);
    expect((await api().delete(`/api/admin/users/${admin.user._id}`).set(bearer(admin.token))).status).toBe(400);
    expect((await api().delete(`/api/admin/users/${admin2.user._id}`).set(bearer(admin.token))).status).toBe(403);
  });
  test('deleting users: allowed when they have no bookings, blocked otherwise', async () => {
    const admin = await makeUser('admin'); const org = await makeUser('organizer'); const t1 = await makeUser('traveller'); const t2 = await makeUser('traveller'); const d = await makeDestination(); const p = await makePackage(org.user, d);
    await makeBooking(p, t1.user);
    expect((await api().delete(`/api/admin/users/${t1.user._id}`).set(bearer(admin.token))).status).toBe(409);
    expect((await api().delete(`/api/admin/users/${t2.user._id}`).set(bearer(admin.token))).status).toBe(200);
    expect(await User.findById(t2.user._id)).toBeNull();
  });
});

describe('contact form', () => {
  const msg = { name: 'Asha', email: 'asha@example.com', subject: 'Question', message: 'Do you run trips in March?' };
  test('stores the message in the database and admins can read it', async () => {
    const admin = await makeUser('admin');
    expect((await api().post('/api/contact').send(msg)).status).toBe(201);
    const list = await api().get('/api/admin/messages').set(bearer(admin.token));
    expect(list.body).toHaveLength(1);
    expect(list.body[0].subject).toBe('Question');
  });
  test('validates input', async () => {
    expect((await api().post('/api/contact').send({ ...msg, message: 'short' })).status).toBe(400);
    expect((await api().post('/api/contact').send({ ...msg, email: 'nope' })).status).toBe(400);
  });
});

test('public directory exposes only names, never emails', async () => {
  const org = await makeUser('organizer'); await makeUser('traveller');
  const res = await api().get('/api/directory');
  expect(res.body.map((u) => u.id)).toEqual([String(org.user._id)]);
  expect(JSON.stringify(res.body)).not.toMatch(/email|phone/);
});
