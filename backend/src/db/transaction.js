/**
 * Runs `work(client)` inside a database transaction on one pooled connection.
 * Commits if `work` resolves, rolls back if it throws (and rethrows), and
 * always releases the connection.
 */
const db = require('./index');

async function withTransaction(work) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { withTransaction };
