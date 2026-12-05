const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { setup, teardown, clear, api, bearer, makeUser, PASSWORD } = require('./helpers');

beforeAll(setup); afterAll(teardown); beforeEach(clear);

const reg = (o = {}) => api().post('/api/auth/register').send({ name: 'Asha Rao', email: 'asha@example.com', password: PASSWORD, ...o });

describe('registration', () => {
  test('creates a traveller and never returns the password hash', async () => {
    const res = await reg();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe('traveller');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });
  test('stores a bcrypt hash, not the plain password', async () => {
    await reg();
    const u = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    expect(u.passwordHash).not.toBe(PASSWORD);
    expect(u.passwordHash).toMatch(/^\$2[aby]\$/);
  });
  test('rejects weak passwords', async () => {
    expect((await reg({ password: 'short1' })).status).toBe(400);
    expect((await reg({ password: 'onlyletters' })).status).toBe(400);
  });
  test('rejects duplicate email with 409', async () => {
    await reg();
    expect((await reg()).status).toBe(409);
  });
  test('cannot self-register as admin', async () => {
    expect((await reg({ role: 'admin' })).status).toBe(400);
    expect(await User.countDocuments({ role: 'admin' })).toBe(0);
  });
  test('organizers start as pending', async () => {
    const res = await reg({ role: 'organizer' });
    expect(res.body.user.status).toBe('pending');
  });
});

describe('login / session', () => {
  test('logs in with correct credentials', async () => {
    await reg();
    const res = await api().post('/api/auth/login').send({ email: 'asha@example.com', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });
  test('wrong password and unknown email give the same 401 message', async () => {
    await reg();
    const a = await api().post('/api/auth/login').send({ email: 'asha@example.com', password: 'WrongPass1' });
    const b = await api().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'WrongPass1' });
    expect(a.status).toBe(401); expect(b.status).toBe(401);
    expect(a.body.message).toBe(b.body.message);
  });
  test('suspended users cannot log in', async () => {
    const { email } = await makeUser('traveller', { status: 'suspended' });
    const res = await api().post('/api/auth/login').send({ email, password: PASSWORD });
    expect(res.status).toBe(403);
  });
  test('protected route needs a token', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401);
    expect((await api().get('/api/auth/me').set(bearer('garbage'))).status).toBe(401);
  });
  test('expired token is rejected with a session-expired message', async () => {
    const { user } = await makeUser();
    const old = jwt.sign({ sub: String(user._id), role: 'traveller', v: 0 }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await api().get('/api/auth/me').set(bearer(old));
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
  });
  test('/me returns the user', async () => {
    const { token, email } = await makeUser();
    const res = await api().get('/api/auth/me').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(email);
  });
  test('logout invalidates the token', async () => {
    const { token } = await makeUser();
    expect((await api().post('/api/auth/logout').set(bearer(token))).status).toBe(200);
    expect((await api().get('/api/auth/me').set(bearer(token))).status).toBe(401);
  });
  test('a user suspended after login is blocked immediately', async () => {
    const { user, token } = await makeUser();
    await User.updateOne({ _id: user._id }, { status: 'suspended' });
    expect((await api().get('/api/auth/me').set(bearer(token))).status).toBe(403);
  });
});

describe('profile', () => {
  test('updates own profile but not role or email', async () => {
    const { token, email } = await makeUser();
    const res = await api().patch('/api/auth/profile').set(bearer(token)).send({ name: 'New Name', city: 'Pune', role: 'admin', email: 'x@y.com' });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('New Name');
    expect(res.body.user.city).toBe('Pune');
    expect(res.body.user.role).toBe('traveller');
    expect(res.body.user.email).toBe(email);
  });
  test('changes password with the correct current password', async () => {
    const { token, email } = await makeUser();
    expect((await api().post('/api/auth/change-password').set(bearer(token)).send({ currentPassword: 'nope', newPassword: 'NewPassw0rd1' })).status).toBe(400);
    const ok = await api().post('/api/auth/change-password').set(bearer(token)).send({ currentPassword: PASSWORD, newPassword: 'NewPassw0rd1' });
    expect(ok.status).toBe(200);
    expect((await api().get('/api/auth/me').set(bearer(token))).status).toBe(401); // old token revoked
    expect((await api().post('/api/auth/login').send({ email, password: 'NewPassw0rd1' })).status).toBe(200);
  });
});

test('health endpoint reports the database state', async () => {
  const res = await api().get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body.database).toBe('connected');
});

test('unknown routes return JSON 404', async () => {
  const res = await api().get('/api/does-not-exist');
  expect(res.status).toBe(404);
  expect(res.body.message).toBeTruthy();
});
