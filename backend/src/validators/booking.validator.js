/**
 * Input validation for bookings and seat changes. Checks that depend on the
 * current seats or start time happen in the booking service, inside the
 * transaction that locks the event.
 */
const { ValidationError } = require('../utils/errors');
const { parseId } = require('./common');

const MAX_SEATS_PER_REQUEST = 1000000;

/** Validates { tickets }: a whole number of at least 1. @returns {number} */
function validateTicketCount(body = {}) {
  const { tickets } = body;
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new ValidationError({ tickets: 'Tickets must be a whole number of at least 1' });
  }
  return tickets;
}

/** Validates { seats } for adding seats to an event. @returns {number} */
function validateSeatsToAdd(body = {}) {
  const { seats } = body;
  if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS_PER_REQUEST) {
    throw new ValidationError({ seats: `Seats must be a whole number from 1 to ${MAX_SEATS_PER_REQUEST}` });
  }
  return seats;
}

/** Parses a booking :id route parameter. @throws {NotFoundError} */
function parseBookingId(value) {
  return parseId(value, 'Booking not found');
}

module.exports = { validateTicketCount, validateSeatsToAdd, parseBookingId };
