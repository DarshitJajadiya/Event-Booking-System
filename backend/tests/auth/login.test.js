/**
 * POST /api/auth/login
 */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../../src/app');
const config = require('../../src/config/env');
const { db, resetDatabase, closeDatabase } = require('../helpers/db');
const { registerUser, getRefreshSetCookie, getRefreshToken } = require('../helpers/auth');

const app = createApp();

const INVALID_CREDENTIALS = 'Invalid email or password';

let registeredUser;

function login(body) {
  return request(app).post('/api/auth/login').send(body);
}

function validLogin() {
  return login({ email: registeredUser.email, password: registeredUser.password });
}

beforeEach(async () => {
  await resetDatabase();
  registeredUser = await registerUser(app);
});

afterAll(closeDatabase);

describe('POST /api/auth/login', () => {
  describe('with correct credentials', () => {
    it('returns 200 with an access token and the user profile', async () => {
      const res = await validLogin();

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        accessToken: expect.any(String),
        user: {
          id: expect.any(Number),
          name: 'Asha Patel',
          email: 'asha@example.com',
          role: 'user',
          createdAt: expect.any(String),
        },
      });
    });

    it('issues a signed access token for the user and role that expires after the configured time', async () => {
      const before = Math.floor(Date.now() / 1000);
      const res = await validLogin();

      const payload = jwt.verify(res.body.accessToken, config.auth.jwtSecret);
      const lifetimeSeconds = config.auth.accessTokenTtlMs / 1000;
      expect(payload.sub).toBe(String(res.body.user.id));
      expect(payload.role).toBe('user');
      expect(payload.exp).toBeGreaterThanOrEqual(before + lifetimeSeconds);
      expect(payload.exp).toBeLessThanOrEqual(before + lifetimeSeconds + 5);
    });

    it('sets the refresh token in an httpOnly cookie scoped to /api/auth', async () => {
      const res = await validLogin();

      const cookie = getRefreshSetCookie(res);
      expect(cookie).toBeDefined();
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/Path=\/api\/auth/);
      expect(cookie).toMatch(/SameSite=Strict/i);
      expect(cookie).toContain(`Max-Age=${config.auth.refreshTokenTtlMs / 1000}`);
    });

    it('stores only a hash of the refresh token, never the token itself', async () => {
      const res = await validLogin();
      const refreshToken = getRefreshToken(res);

      const { rows } = await db.query('SELECT token_hash, user_id FROM refresh_tokens');
      expect(rows).toHaveLength(1);
      expect(rows[0].user_id).toBe(res.body.user.id);
      expect(rows[0].token_hash).not.toBe(refreshToken);
    });

    it('keeps the refresh token out of the response body', async () => {
      const res = await validLogin();

      expect(JSON.stringify(res.body)).not.toContain(getRefreshToken(res));
    });

    it('matches the email regardless of letter case and surrounding spaces', async () => {
      const res = await login({ email: '  ASHA@Example.com ', password: registeredUser.password });

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('asha@example.com');
    });

    it('never returns the password or its hash', async () => {
      const res = await validLogin();

      expect(res.body.user).not.toHaveProperty('passwordHash');
      expect(res.body.user).not.toHaveProperty('password_hash');
      expect(JSON.stringify(res.body)).not.toContain(registeredUser.password);
    });
  });

  describe('with wrong credentials', () => {
    it('returns 401 for a wrong password and issues no tokens', async () => {
      const res = await login({ email: registeredUser.email, password: 'wrong-password' });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe(INVALID_CREDENTIALS);
      expect(res.body).not.toHaveProperty('accessToken');
      expect(getRefreshSetCookie(res)).toBeUndefined();
    });

    it('returns the same 401 for an unknown email, so accounts cannot be discovered', async () => {
      const res = await login({ email: 'nobody@example.com', password: registeredUser.password });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe(INVALID_CREDENTIALS);
    });

    it('treats the password as case-sensitive', async () => {
      const res = await login({ email: registeredUser.email, password: 'SECRET123' });

      expect(res.status).toBe(401);
    });
  });

  describe('with invalid input', () => {
    it.each([
      ['email is missing', { password: 'secret123' }, 'email'],
      ['email is blank', { email: '   ', password: 'secret123' }, 'email'],
      ['email is not a string', { email: 123, password: 'secret123' }, 'email'],
      ['password is missing', { email: 'asha@example.com' }, 'password'],
      ['password is empty', { email: 'asha@example.com', password: '' }, 'password'],
      ['password is not a string', { email: 'asha@example.com', password: 12345678 }, 'password'],
    ])('returns 400 when %s', async (_case, body, field) => {
      const res = await login(body);

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Validation failed');
      expect(res.body.error.details).toHaveProperty(field);
    });
  });
});
