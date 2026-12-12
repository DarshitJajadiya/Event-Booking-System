/**
 * POST /api/auth/refresh and POST /api/auth/logout
 *
 * Refresh tokens live in an httpOnly cookie and are rotated on every use:
 * each refresh revokes the presented token and issues a new one.
 */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../../src/app');
const config = require('../../src/config/env');
const { db, resetDatabase, closeDatabase } = require('../helpers/db');
const {
  registerUser,
  loginUser,
  getRefreshSetCookie,
  getRefreshToken,
  refreshCookieHeader,
} = require('../helpers/auth');

const app = createApp();

function refresh(token) {
  const req = request(app).post('/api/auth/refresh');
  return token === undefined ? req : req.set('Cookie', refreshCookieHeader(token));
}

function logout(token) {
  const req = request(app).post('/api/auth/logout');
  return token === undefined ? req : req.set('Cookie', refreshCookieHeader(token));
}

let session;

beforeEach(async () => {
  await resetDatabase();
  const user = await registerUser(app);
  session = await loginUser(app, user);
});

afterAll(closeDatabase);

describe('POST /api/auth/refresh', () => {
  describe('with a valid refresh token', () => {
    it('returns 200 with a new access token and the user profile', async () => {
      const res = await refresh(session.refreshToken);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        accessToken: expect.any(String),
        user: expect.objectContaining({ email: 'asha@example.com', role: 'user' }),
      });
      const payload = jwt.verify(res.body.accessToken, config.auth.jwtSecret);
      expect(payload.sub).toBe(String(res.body.user.id));
    });

    it('rotates the refresh token: sets a new cookie and the old token stops working', async () => {
      const res = await refresh(session.refreshToken);
      const newToken = getRefreshToken(res);

      expect(newToken).toBeDefined();
      expect(newToken).not.toBe(session.refreshToken);
      expect((await refresh(newToken)).status).toBe(200);
    });

    it('allows only one of two simultaneous refreshes with the same token', async () => {
      const responses = await Promise.all([refresh(session.refreshToken), refresh(session.refreshToken)]);

      expect(responses.map((res) => res.status).sort()).toEqual([200, 401]);
    });
  });

  describe('with a refresh token that was already used', () => {
    it('rejects it with 401', async () => {
      await refresh(session.refreshToken).expect(200);

      const res = await refresh(session.refreshToken);

      expect(res.status).toBe(401);
    });

    it('treats the reuse as theft and revokes every session of that user', async () => {
      const rotated = getRefreshToken(await refresh(session.refreshToken).expect(200));
      const otherDevice = await loginUser(app, { email: 'asha@example.com', password: 'secret123' });

      await refresh(session.refreshToken).expect(401);

      expect((await refresh(rotated)).status).toBe(401);
      expect((await refresh(otherDevice.refreshToken)).status).toBe(401);
    });
  });

  describe('without a usable refresh token', () => {
    it('returns 401 when no cookie is sent', async () => {
      const res = await refresh();

      expect(res.status).toBe(401);
      expect(res.body.error.message).toMatch(/refresh token/i);
    });

    it('returns 401 for an unknown token', async () => {
      const res = await refresh('not-a-real-token');

      expect(res.status).toBe(401);
    });

    it('returns 401 for an expired token', async () => {
      await db.query("UPDATE refresh_tokens SET expires_at = NOW() - INTERVAL '1 second'");

      const res = await refresh(session.refreshToken);

      expect(res.status).toBe(401);
    });

    it('clears the refresh cookie when rejecting', async () => {
      const res = await refresh('not-a-real-token');

      expect(getRefreshSetCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    });
  });
});

describe('POST /api/auth/logout', () => {
  it('returns 204, clears the cookie and revokes the refresh token', async () => {
    const res = await logout(session.refreshToken);

    expect(res.status).toBe(204);
    expect(getRefreshSetCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect((await refresh(session.refreshToken)).status).toBe(401);
  });

  it('only ends the current session, not the user\'s other sessions', async () => {
    const otherDevice = await loginUser(app, { email: 'asha@example.com', password: 'secret123' });

    await logout(session.refreshToken).expect(204);

    expect((await refresh(otherDevice.refreshToken)).status).toBe(200);
  });

  it('returns 204 even without a cookie, so logging out twice is harmless', async () => {
    const res = await logout();

    expect(res.status).toBe(204);
  });
});
