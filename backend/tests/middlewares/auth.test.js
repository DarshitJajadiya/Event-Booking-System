/**
 * authenticate and requireRole middleware, tested on a minimal app with one
 * protected route and one admin-only route.
 */
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const config = require('../../src/config/env');
const { authenticate, requireRole } = require('../../src/middlewares/auth');
const { errorHandler } = require('../../src/middlewares/errorHandler');
const { signAccessToken, generateRefreshToken } = require('../../src/utils/token');

function buildApp() {
  const app = express();
  app.get('/protected', authenticate, (req, res) => res.json({ user: req.user }));
  app.get('/admin', authenticate, requireRole('admin'), (req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  return app;
}

const app = buildApp();
const userToken = signAccessToken({ id: 7, role: 'user' });
const adminToken = signAccessToken({ id: 1, role: 'admin' });

function getProtected(authorization) {
  const req = request(app).get('/protected');
  return authorization === undefined ? req : req.set('Authorization', authorization);
}

describe('authenticate', () => {
  it('lets a request with a valid access token through and attaches the user', async () => {
    const res = await getProtected(`Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 7, role: 'user' });
  });

  it('accepts the "bearer" scheme in any letter case', async () => {
    const res = await getProtected(`bearer ${userToken}`);

    expect(res.status).toBe(200);
  });

  it('returns 401 when the Authorization header is missing', async () => {
    const res = await getProtected();

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Authentication required');
  });

  it.each([
    ['uses another scheme', `Basic ${Buffer.from('a:b').toString('base64')}`],
    ['has no token after Bearer', 'Bearer '],
    ['is a bare token without a scheme', userToken],
  ])('returns 401 when the header %s', async (_case, header) => {
    const res = await getProtected(header);

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Authentication required');
  });

  it.each([
    ['is not a JWT', () => 'not-a-jwt'],
    ['is a refresh token', () => generateRefreshToken()],
    ['is signed with another secret', () => jwt.sign({ role: 'admin' }, 'some-other-secret', { subject: '1' })],
    [
      'has expired',
      () => jwt.sign({ role: 'user', exp: Math.floor(Date.now() / 1000) - 10 }, config.auth.jwtSecret, { subject: '7' }),
    ],
    ['is unsigned (alg "none")', () => jwt.sign({ role: 'admin' }, null, { algorithm: 'none', subject: '1' })],
    ['has no subject', () => jwt.sign({ role: 'user' }, config.auth.jwtSecret, { expiresIn: 60 })],
    ['has a non-numeric subject', () => jwt.sign({ role: 'user' }, config.auth.jwtSecret, { subject: 'abc', expiresIn: 60 })],
    ['has no role', () => jwt.sign({}, config.auth.jwtSecret, { subject: '7', expiresIn: 60 })],
  ])('returns 401 when the token %s', async (_case, makeToken) => {
    const res = await getProtected(`Bearer ${makeToken()}`);

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid or expired access token');
  });
});

describe('requireRole', () => {
  it('lets an admin through to an admin-only route', async () => {
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });

  it('returns 403 for a signed-in user without the required role', async () => {
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/permission/i);
  });

  it('returns 401, not 403, when nobody is signed in', async () => {
    const res = await request(app).get('/admin');

    expect(res.status).toBe(401);
  });
});
