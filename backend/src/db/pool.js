/**
 * PostgreSQL connection pool factory.
 */
const { Pool } = require('pg');
const config = require('../config/env');

/**
 * Creates a connection pool. Defaults to the configured application
 * database; pass overrides (e.g. { database: 'postgres' }) to connect elsewhere.
 */
function createPool(overrides = {}) {
  return new Pool({ ...config.db, ...overrides });
}

module.exports = { createPool };
