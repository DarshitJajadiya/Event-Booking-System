/**
 * Runs once before the whole test suite: makes sure the test database exists
 * and is migrated to the latest schema.
 */
process.env.NODE_ENV = 'test';

const { migrate } = require('../../src/db/migrator');

module.exports = async () => {
  await migrate({ log: () => {} });
};
