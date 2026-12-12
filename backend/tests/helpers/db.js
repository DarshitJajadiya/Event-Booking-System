/**
 * Database helpers for API tests that commit real rows.
 */
const db = require('../../src/db');

/** Empties every application table and restarts id sequences. */
async function resetDatabase() {
  await db.query('TRUNCATE bookings, events, users RESTART IDENTITY CASCADE');
}

/** Closes the shared pool so Jest can exit. Call from afterAll. */
async function closeDatabase() {
  await db.end();
}

module.exports = { db, resetDatabase, closeDatabase };
