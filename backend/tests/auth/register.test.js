/**
 * POST /api/auth/register
 */
const request = require('supertest');
const bcrypt = require('bcrypt');
const { createApp } = require('../../src/app');const { db, resetDatabase, closeDatabase } = require('../helpers/db');

const app = createApp();

const validUser = {
  name: 'Asha Patel',
  email: 'asha@example.com',
  password: 'secret123',
};

function register(body) {
  return request(app).post('/api/auth/register').send(body);
}

beforeEach(resetDatabase);
afterAll(closeDatabase);

describe('POST /api/auth/register', () => {
  describe('with valid details', () => {
    it('creates the user and returns 201 with their public profile', async () => {
      const res = await register(validUser);

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Asha Patel',
        email: 'asha@example.com',
        role: 'user',
        createdAt: expect.any(String),
      });
    });

    it('never returns the password or its hash', async () => {
      const res = await register(validUser);

      expect(JSON.stringify(res.body)).not.toContain(validUser.password);
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.user).not.toHaveProperty('passwordHash');
      expect(res.body.user).not.toHaveProperty('password_hash');
    });

    it('stores a bcrypt hash instead of the plain password', async () => {
      await register(validUser);

      const { rows } = await db.query('SELECT password_hash FROM users WHERE email = $1', [
        validUser.email,
      ]);
      expect(rows[0].password_hash).not.toBe(validUser.password);
      await expect(bcrypt.compare(validUser.password, rows[0].password_hash)).resolves.toBe(true);
    });

    it('trims the name and stores the email trimmed and in lower case', async () => {
      const res = await register({ ...validUser, name: '  Asha Patel  ', email: '  Asha@Example.COM ' });

      expect(res.status).toBe(201);
      expect(res.body.user.name).toBe('Asha Patel');
      expect(res.body.user.email).toBe('asha@example.com');
    });

    it('always registers a regular user, even if the request asks for admin', async () => {
      const res = await register({ ...validUser, role: 'admin' });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
      const { rows } = await db.query('SELECT role FROM users');
      expect(rows).toEqual([{ role: 'user' }]);
    });
  });

  describe('with an email that is already registered', () => {
    it('rejects it with 409, ignoring letter case, and creates no second account', async () => {
      await register(validUser);

      const res = await register({ ...validUser, email: 'ASHA@example.com' });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/already registered/i);
      const { rows } = await db.query('SELECT COUNT(*)::int AS count FROM users');
      expect(rows[0].count).toBe(1);
    });

    it('creates only one account when the same email signs up twice at the same time', async () => {
      const responses = await Promise.all([register(validUser), register(validUser)]);

      expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
      const { rows } = await db.query('SELECT COUNT(*)::int AS count FROM users');
      expect(rows[0].count).toBe(1);
    });
  });

  describe('with invalid details', () => {
    it.each([
      ['name is missing', { name: undefined }, 'name'],
      ['name is blank', { name: '   ' }, 'name'],
      ['name is too long', { name: 'a'.repeat(101) }, 'name'],
      ['name is not a string', { name: 42 }, 'name'],
      ['email is missing', { email: undefined }, 'email'],
      ['email has no @', { email: 'asha.example.com' }, 'email'],
      ['email has no domain', { email: 'asha@' }, 'email'],
      ['password is missing', { password: undefined }, 'password'],
      ['password is shorter than 8 characters', { password: 'short1' }, 'password'],
      ['password is longer than 72 characters', { password: 'a'.repeat(73) }, 'password'],
    ])('returns 400 when %s', async (_case, override, field) => {
      const res = await register({ ...validUser, ...override });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Validation failed');
      expect(res.body.error.details).toHaveProperty(field);
      const { rows } = await db.query('SELECT COUNT(*)::int AS count FROM users');
      expect(rows[0].count).toBe(0);
    });

    it('reports every invalid field at once', async () => {
      const res = await register({});

      expect(res.status).toBe(400);
      expect(Object.keys(res.body.error.details).sort()).toEqual(['email', 'name', 'password']);
    });

    it('returns 400 when the body is not valid JSON', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{"name": "Asha",');

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/valid JSON/i);
    });
  });
});
