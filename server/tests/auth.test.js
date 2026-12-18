import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/index.js';
import { loginLimiterStore } from '../src/middleware/rateLimit.js';
import { BCRYPT_ROUNDS } from '../src/services/authService.js';

const EMAIL = 'owner@example.ae';
const PASSWORD = 'correct-horse-battery';

let passwordHash;

beforeAll(async () => {
  passwordHash = await bcrypt.hash(PASSWORD, BCRYPT_ROUNDS);
});

beforeEach(async () => {
  loginLimiterStore.resetAll();
  await User.create({ email: EMAIL, passwordHash, name: 'Owner' });
});

const login = (client, body = { email: EMAIL, password: PASSWORD }) =>
  client.post('/api/auth/login').send(body);

const sessionCookie = (res) =>
  [res.headers['set-cookie'] ?? []].flat().find((c) => c.startsWith('session='));

describe('POST /api/auth/login', () => {
  it('returns 401 for a wrong password, without setting a cookie', async () => {
    const res = await login(request(app), { email: EMAIL, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { code: 'UNAUTHENTICATED', message: 'Email or password is incorrect', details: null },
    });
    expect(sessionCookie(res)).toBeUndefined();
  });

  it('returns the same 401 for an unknown email', async () => {
    const res = await login(request(app), { email: 'nobody@example.ae', password: PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Email or password is incorrect');
  });

  it('sets an httpOnly, SameSite=Strict session cookie for 7 days and returns the user', async () => {
    const res = await login(request(app), { email: '  OWNER@example.ae ', password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email: EMAIL, name: 'Owner', role: 'admin' });
    expect(res.body.data).not.toHaveProperty('passwordHash');

    const cookie = sessionCookie(res);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\//);
    expect(cookie).toMatch(/Max-Age=604800/);
    // Secure is only set in production, so the cookie still works on http://localhost.
    expect(cookie).not.toMatch(/Secure/);

    const token = cookie.split(';')[0].slice('session='.length);
    const payload = jwt.decode(token);
    expect(payload.exp - payload.iat).toBe(7 * 24 * 60 * 60);

    const user = await User.findOne({ email: EMAIL });
    expect(user.lastLoginAt).toBeInstanceOf(Date);
  });

  it('rejects bodies with unknown keys or MongoDB operators', async () => {
    const extra = await login(request(app), { email: EMAIL, password: PASSWORD, role: 'x' });
    expect(extra.status).toBe(400);
    expect(extra.body.error.code).toBe('VALIDATION_ERROR');

    const injection = await login(request(app), { email: { $gt: '' }, password: { $gt: '' } });
    expect(injection.status).toBe(400);
    expect(injection.body.error.details.map((d) => d.field).sort()).toEqual(['email', 'password']);
  });

  it('returns 429 RATE_LIMITED after 5 failed attempts', async () => {
    const client = request(app);
    for (let i = 0; i < 5; i += 1) {
      const res = await login(client, { email: EMAIL, password: 'wrong-password' });
      expect(res.status).toBe(401);
    }

    const blocked = await login(client);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });

  it('does not count successful logins towards the limit', async () => {
    const client = request(app);
    for (let i = 0; i < 6; i += 1) {
      expect((await login(client)).status).toBe(200);
    }
  });
});

describe('GET /api/auth/me', () => {
  it('returns 401 without a cookie', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 200 and the user with a valid cookie', async () => {
    const agent = request.agent(app);
    await login(agent);

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email: EMAIL, role: 'admin' });
    expect(res.body.data).not.toHaveProperty('passwordHash');
  });

  it('returns 401 for a tampered, expired or orphaned token', async () => {
    const user = await User.findOne({ email: EMAIL });
    const secret = process.env.JWT_SECRET;
    const tokens = [
      jwt.sign({ sub: String(user._id) }, 'some-other-secret'),
      jwt.sign({ sub: String(user._id) }, secret, { expiresIn: -10 }),
      jwt.sign({ sub: '675a1c2e9f1b2a0012ab34cd' }, secret),
      jwt.sign({ sub: 'not-an-id' }, secret),
      'garbage',
    ];

    for (const token of tokens) {
      const res = await request(app).get('/api/auth/me').set('Cookie', `session=${token}`);
      expect(res.status).toBe(401);
    }
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the cookie and returns 204', async () => {
    const agent = request.agent(app);
    await login(agent);

    const res = await agent.post('/api/auth/logout');
    expect(res.status).toBe(204);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);

    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('requires a session', async () => {
    expect((await request(app).post('/api/auth/logout')).status).toBe(401);
  });
});

describe('PATCH /api/auth/password', () => {
  const NEW_PASSWORD = 'a-brand-new-password';

  it('changes the password: the old one stops working and the new one logs in', async () => {
    const agent = request.agent(app);
    await login(agent);

    const res = await agent
      .patch('/api/auth/password')
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    expect(res.status).toBe(204);

    const stored = await User.findOne({ email: EMAIL }).select('+passwordHash');
    expect(bcrypt.getRounds(stored.passwordHash)).toBe(12);

    expect((await login(request(app))).status).toBe(401);
    expect((await login(request(app), { email: EMAIL, password: NEW_PASSWORD })).status).toBe(200);
  });

  it('ends every other session but keeps the one that changed it', async () => {
    const changer = request.agent(app);
    const otherDevice = request.agent(app);
    await login(changer);
    await login(otherDevice);

    await changer
      .patch('/api/auth/password')
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
      .expect(204);

    expect((await otherDevice.get('/api/auth/me')).status).toBe(401);
    expect((await changer.get('/api/auth/me')).status).toBe(200);
  });

  it('returns 400 when the current password is wrong', async () => {
    const agent = request.agent(app);
    await login(agent);

    const res = await agent
      .patch('/api/auth/password')
      .send({ currentPassword: 'not-my-password', newPassword: NEW_PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([
      { field: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  });

  it('validates the new password', async () => {
    const agent = request.agent(app);
    await login(agent);

    const res = await agent
      .patch('/api/auth/password')
      .send({ currentPassword: PASSWORD, newPassword: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('newPassword');
  });

  it('requires a session', async () => {
    const res = await request(app)
      .patch('/api/auth/password')
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    expect(res.status).toBe(401);
  });
});
