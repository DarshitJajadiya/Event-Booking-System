/**
 * Helpers for tests that need registered users and session cookies.
 */
const request = require('supertest');

const REFRESH_COOKIE = 'refreshToken';

/** Registers a user through the API and returns the credentials used. */
async function registerUser(app, overrides = {}) {
  const user = { name: 'Asha Patel', email: 'asha@example.com', password: 'secret123', ...overrides };
  await request(app).post('/api/auth/register').send(user).expect(201);
  return user;
}

/** Returns the raw Set-Cookie string for the refresh cookie, or undefined. */
function getRefreshSetCookie(res) {
  const cookies = res.headers['set-cookie'] || [];
  return cookies.find((cookie) => cookie.startsWith(`${REFRESH_COOKIE}=`));
}

/** Returns the refresh token value from a response's Set-Cookie header, or undefined. */
function getRefreshToken(res) {
  const cookie = getRefreshSetCookie(res);
  return cookie ? decodeURIComponent(cookie.split(';')[0].split('=')[1]) : undefined;
}

/** Formats a refresh token as a Cookie request header value. */
function refreshCookieHeader(token) {
  return `${REFRESH_COOKIE}=${encodeURIComponent(token)}`;
}

/** Logs in and returns { res, accessToken, refreshToken }. */
async function loginUser(app, { email, password }) {
  const res = await request(app).post('/api/auth/login').send({ email, password }).expect(200);
  return { res, accessToken: res.body.accessToken, refreshToken: getRefreshToken(res) };
}

module.exports = {
  REFRESH_COOKIE,
  registerUser,
  loginUser,
  getRefreshSetCookie,
  getRefreshToken,
  refreshCookieHeader,
};
