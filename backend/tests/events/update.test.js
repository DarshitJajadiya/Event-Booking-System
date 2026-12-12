/**
 * PUT /api/events/:id (admin only). Updates only the fields that are sent.
 */
const request = require('supertest');
const { createApp } = require('../../src/app');
const { db, resetDatabase, closeDatabase } = require('../helpers/db');
const { createSessions } = require('../helpers/auth');
const { insertEvent, daysFromNow } = require('../helpers/events');

const app = createApp();
let sessions;
let eventId;

function updateEvent(id, body, auth = sessions.adminAuth) {
  const req = request(app).put(`/api/events/${id}`).send(body);
  return auth ? req.set('Authorization', auth) : req;
}

async function getRow(id) {
  const { rows } = await db.query('SELECT * FROM events WHERE id = $1', [id]);
  return rows[0];
}

beforeEach(async () => {
  await resetDatabase();
  sessions = await createSessions(app);
  eventId = await insertEvent({ eventCode: 'ROCK-2027', name: 'Rock Night', ticketPrice: 500, seatsAvailable: 100 });
});

afterAll(closeDatabase);

describe('PUT /api/events/:id', () => {
  describe('as an admin', () => {
    it('updates the given fields, leaves the rest unchanged and returns the event', async () => {
      const startsAt = daysFromNow(40);

      const res = await updateEvent(eventId, { name: 'Rock Night Encore', ticketPrice: 650.25, startsAt });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({
        id: eventId,
        eventCode: 'ROCK-2027',
        name: 'Rock Night Encore',
        venue: 'City Arena',
        ticketPrice: 650.25,
        seatsAvailable: 100,
        startsAt,
      });
      const row = await getRow(eventId);
      expect(row.name).toBe('Rock Night Encore');
      expect(row.ticket_price).toBe('650.25');
    });

    it('can change the event code to a new unique code', async () => {
      const res = await updateEvent(eventId, { eventCode: 'rock-2028' });

      expect(res.status).toBe(200);
      expect(res.body.event.eventCode).toBe('ROCK-2028');
    });

    it('allows sending the event\'s own code unchanged', async () => {
      const res = await updateEvent(eventId, { eventCode: 'rock-2027', name: 'Renamed' });

      expect(res.status).toBe(200);
    });

    it('rejects a code used by another event with 409 and changes nothing', async () => {
      await insertEvent({ eventCode: 'JAZZ-2027' });

      const res = await updateEvent(eventId, { eventCode: 'jazz-2027', name: 'Should not save' });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe('An event with code JAZZ-2027 already exists');
      expect((await getRow(eventId)).name).toBe('Rock Night');
    });

    it.each([
      ['category is unknown', { category: 'karaoke' }, 'category'],
      ['startsAt is in the past', { startsAt: daysFromNow(-1) }, 'startsAt'],
      ['ticketPrice is negative', { ticketPrice: -10 }, 'ticketPrice'],
      ['seatsAvailable is not a whole number', { seatsAvailable: 2.5 }, 'seatsAvailable'],
      ['name is blank', { name: '  ' }, 'name'],
    ])('returns 400 when %s and changes nothing', async (_case, body, field) => {
      const res = await updateEvent(eventId, body);

      expect(res.status).toBe(400);
      expect(res.body.error.details).toHaveProperty(field);
      expect((await getRow(eventId)).ticket_price).toBe('500.00');
    });

    it('returns 400 when no updatable field is sent', async () => {
      const res = await updateEvent(eventId, { unknownField: 'x' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/at least one field/i);
    });

    it.each([['an id that does not exist', 999999], ['a non-numeric id', 'abc']])(
      'returns 404 for %s',
      async (_case, id) => {
        const res = await updateEvent(id, { name: 'Anything' });

        expect(res.status).toBe(404);
        expect(res.body.error.message).toBe('Event not found');
      },
    );
  });

  describe('without admin rights', () => {
    it('returns 401 when not signed in', async () => {
      expect((await updateEvent(eventId, { name: 'x' }, null)).status).toBe(401);
    });

    it('returns 403 for a regular user and changes nothing', async () => {
      const res = await updateEvent(eventId, { name: 'Hacked' }, sessions.userAuth);

      expect(res.status).toBe(403);
      expect((await getRow(eventId)).name).toBe('Rock Night');
    });
  });
});
