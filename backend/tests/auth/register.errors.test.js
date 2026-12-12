/**
 * POST /api/auth/register: behaviour when an unexpected internal error occurs.
 */
const request = require('supertest');
const { createApp } = require('../../src/app');
const userRepository = require('../../src/repositories/user.repository');
const { resetDatabase, closeDatabase } = require('../helpers/db');

const app = createApp();

beforeEach(resetDatabase);
afterEach(() => jest.restoreAllMocks());
afterAll(closeDatabase);

describe('POST /api/auth/register when something unexpected fails', () => {
  it('returns a generic 500 without leaking internal details', async () => {
    jest.spyOn(userRepository, 'create').mockRejectedValue(new Error('connection lost to db-host-01'));

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha Patel', email: 'asha@example.com', password: 'secret123' });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { message: 'Something went wrong' } });
  });
});
