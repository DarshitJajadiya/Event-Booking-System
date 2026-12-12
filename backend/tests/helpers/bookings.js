/**
 * Helpers for booking tests: API calls plus direct database access for
 * situations the API refuses to create (e.g. bookings for past events).
 */
const request = require('supertest');
const { db } = require('./db');

function bookTickets(app, eventId, body, auth) {
  const req = request(app).post(`/api/events/${eventId}/book`).send(body);
  return auth ? req.set('Authorization', auth) : req;
}

function cancelBooking(app, bookingId, auth) {
  const req = request(app).post(`/api/bookings/${bookingId}/cancel`);
  return auth ? req.set('Authorization', auth) : req;
}

/** Inserts a booking row directly and returns its id. */
async function insertBooking({ userId, eventId, tickets = 2, totalPrice = 1000, status = 'confirmed' }) {
  const { rows } = await db.query(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, cancelled_at)
     VALUES ($1, $2, $3, $4, $5::text, CASE WHEN $5::text = 'cancelled' THEN NOW() END) RETURNING id`,
    [userId, eventId, tickets, totalPrice, status],
  );
  return rows[0].id;
}

async function getSeats(eventId) {
  const { rows } = await db.query('SELECT seats_available FROM events WHERE id = $1', [eventId]);
  return rows[0].seats_available;
}

async function countBookings() {
  const { rows } = await db.query('SELECT COUNT(*)::int AS count FROM bookings');
  return rows[0].count;
}

module.exports = { bookTickets, cancelBooking, insertBooking, getSeats, countBookings };
