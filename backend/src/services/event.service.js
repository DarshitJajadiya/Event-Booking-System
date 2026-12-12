/**
 * Event business logic: no HTTP and no SQL here.
 */
const eventRepository = require('../repositories/event.repository');
const {
  validateCreateEvent,
  validateUpdateEvent,
  validateSearchQuery,
  parseEventId,
} = require('../validators/event.validator');
const { validateSeatsToAdd } = require('../validators/booking.validator');
const { ConflictError, NotFoundError } = require('../utils/errors');

const UNIQUE_VIOLATION = '23505';

function duplicateCodeError(code) {
  return new ConflictError(`An event with code ${code} already exists`);
}

/**
 * Runs a write and turns a unique-index violation on the event code into a
 * 409. The database index is the single source of truth, so two admins
 * saving the same code at the same moment cannot both succeed.
 */
async function withUniqueCode(fields, write) {
  try {
    return await write();
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION && fields.eventCode) throw duplicateCodeError(fields.eventCode);
    throw error;
  }
}

/** Creates an event. @throws {ValidationError} {ConflictError} */
async function createEvent(input, createdBy) {
  const fields = validateCreateEvent(input);
  return withUniqueCode(fields, () => eventRepository.create(fields, createdBy));
}

/** All upcoming events, soonest first. */
function listUpcomingEvents() {
  return eventRepository.findUpcoming();
}

/** Upcoming events matching the query filters. @throws {ValidationError} */
function searchEvents(query) {
  return eventRepository.findUpcoming(validateSearchQuery(query));
}

/** Updates the fields sent. @throws {NotFoundError} {ValidationError} {ConflictError} */
async function updateEvent(idParam, input) {
  const id = parseEventId(idParam);
  const fields = validateUpdateEvent(input);

  const event = await withUniqueCode(fields, () => eventRepository.update(id, fields));
  if (!event) throw new NotFoundError('Event not found');
  return event;
}

/** Adds seats to an event in one atomic update. @throws {NotFoundError} {ValidationError} */
async function addSeats(idParam, input) {
  const id = parseEventId(idParam);
  const seats = validateSeatsToAdd(input);

  const event = await eventRepository.changeSeats(id, seats);
  if (!event) throw new NotFoundError('Event not found');
  return event;
}

/** Deletes an event and its bookings. @throws {NotFoundError} */
async function deleteEvent(idParam) {
  const id = parseEventId(idParam);
  if (!(await eventRepository.remove(id))) throw new NotFoundError('Event not found');
}

module.exports = { createEvent, listUpcomingEvents, searchEvents, updateEvent, addSeats, deleteEvent };
