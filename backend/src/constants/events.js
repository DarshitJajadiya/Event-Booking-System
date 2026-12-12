/**
 * Event categories. Must match the CHECK constraint in
 * database/migrations/002_create_events.sql.
 */
const EVENT_CATEGORIES = Object.freeze([
  'concert',
  'conference',
  'sports',
  'theatre',
  'comedy',
  'workshop',
  'other',
]);

module.exports = { EVENT_CATEGORIES };
