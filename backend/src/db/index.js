/**
 * Shared connection pool used by the running application.
 * Repositories import `db` from here instead of creating their own pools.
 */
const { createPool } = require('./pool');

const db = createPool();

module.exports = db;
