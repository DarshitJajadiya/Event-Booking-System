/**
 * GET /api/events (any signed-in user)
 */
const request = require('supertest');
const { createApp } = require('../../src/app');
const { resetDatabase, closeDatabase } = require('../helpers/db');
const { createSessions } = require('../helpers/auth');
const { insertEvent, daysFromNow } = require('../helpers/events');

const app = createApp();
let sessions;

function listEvents(auth = sessions.userAuth) {
  const req = request(app).get('/api/events');
  return auth ? req.set('Authorization', auth) : req;
}

beforeEach(async () => {
  await resetDatabase();
  sessions = await createSessions(app);
});

afterAll(closeDatabase);

describe('GET /api/events', () => {
  it('returns only upcoming events, soonest first', async () => {
    await insertEvent({ name: 'Later', startsAt: daysFromNow(30) });
    await insertEvent({ name: 'Already happened', startsAt: daysFromNow(-1) });
    await insertEvent({ name: 'Sooner', startsAt: daysFromNow(2) });

    const res = await listEvents();

    expect(res.status).toBe(200);
    expect(res.body.events.map((event) => event.name)).toEqual(['Sooner', 'Later']);
  });

  it('returns events in the same shape as when they were created', async () => {
    await insertEvent({ eventCode: 'ROCK-2027', ticketPrice: 499.5, seatsAvailable: 100 });

    const res = await listEvents();

    expect(res.body.events[0]).toMatchObject({
      id: expect.any(Number),
      eventCode: 'ROCK-2027',
      ticketPrice: 499.5,
      seatsAvailable: 100,
      startsAt: expect.any(String),
    });
  });

  it('returns an empty list when there are no upcoming events', async () => {
    const res = await listEvents();

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('is available to admins too', async () => {
    const res = await listEvents(sessions.adminAuth);

    expect(res.status).toBe(200);
  });

  it('returns 401 when not signed in', async () => {
    const res = await listEvents(null);

    expect(res.status).toBe(401);
  });
});
