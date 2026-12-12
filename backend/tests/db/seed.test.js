/**
 * seedAdmin: creates (or promotes) the admin account configured in .env.
 */
const request = require('supertest');
const { createApp } = require('../../src/app');
const { seedAdmin } = require('../../src/db/seed');
const { ValidationError } = require('../../src/utils/errors');
const { db, resetDatabase, closeDatabase } = require('../helpers/db');
const { registerUser } = require('../helpers/auth');

const app = createApp();

const admin = { name: 'Site Admin', email: 'admin@example.com', password: 'admin-pass-123' };

async function countUsers() {
  const { rows } = await db.query('SELECT COUNT(*)::int AS count FROM users');
  return rows[0].count;
}

beforeEach(resetDatabase);
afterAll(closeDatabase);

describe('seedAdmin', () => {
  it('creates an admin account that can log in', async () => {
    const result = await seedAdmin(admin);

    expect(result.status).toBe('created');
    expect(result.user).toMatchObject({ name: 'Site Admin', email: 'admin@example.com', role: 'admin' });

    const res = await request(app).post('/api/auth/login').send({ email: admin.email, password: admin.password });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
  });

  it('stores the password hashed, not in plain text', async () => {
    await seedAdmin(admin);

    const { rows } = await db.query('SELECT password_hash FROM users');
    expect(rows[0].password_hash).not.toBe(admin.password);
  });

  it('normalises the email like registration does', async () => {
    const result = await seedAdmin({ ...admin, email: '  Admin@Example.COM ' });

    expect(result.user.email).toBe('admin@example.com');
  });

  it('is safe to run again: leaves an existing admin unchanged', async () => {
    await seedAdmin(admin);

    const result = await seedAdmin({ ...admin, password: 'a-different-password' });

    expect(result.status).toBe('unchanged');
    expect(await countUsers()).toBe(1);
    const res = await request(app).post('/api/auth/login').send({ email: admin.email, password: admin.password });
    expect(res.status).toBe(200);
  });

  it('promotes an existing regular account with the admin email, keeping its password', async () => {
    await registerUser(app, { name: 'Already Here', email: 'admin@example.com', password: 'original-pass' });

    const result = await seedAdmin(admin);

    expect(result.status).toBe('promoted');
    expect(result.user.role).toBe('admin');
    expect(await countUsers()).toBe(1);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'original-pass' });
    expect(res.body.user.role).toBe('admin');
  });

  it.each([
    ['the email is missing', { email: undefined }],
    ['the email is invalid', { email: 'not-an-email' }],
    ['the password is too short', { password: 'short' }],
    ['the name is missing', { name: undefined }],
  ])('rejects the configuration when %s and creates nothing', async (_case, override) => {
    await expect(seedAdmin({ ...admin, ...override })).rejects.toBeInstanceOf(ValidationError);
    expect(await countUsers()).toBe(0);
  });
});
