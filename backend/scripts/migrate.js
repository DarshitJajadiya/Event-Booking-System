#!/usr/bin/env node
/**
 * CLI entry point for `npm run db:migrate`.
 * Pass --test (`npm run db:migrate:test`) to migrate the test database instead;
 * a flag is used rather than NODE_ENV=test so the script works on every OS shell.
 */
if (process.argv.includes('--test')) process.env.NODE_ENV = 'test';

const { migrate } = require('../src/db/migrator');

migrate()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error.message);
    if (/password/i.test(error.message)) {
      console.error('Hint: copy backend/.env.example to backend/.env and set DB_PASSWORD.');
    }
    process.exit(1);
  });
