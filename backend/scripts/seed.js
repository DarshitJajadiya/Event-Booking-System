#!/usr/bin/env node
/**
 * CLI entry point for `npm run db:seed`: creates the admin account from
 * ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.
 */
const db = require('../src/db');
const { seedAdmin } = require('../src/db/seed');
const { ValidationError } = require('../src/utils/errors');

const MESSAGES = {
  created: 'Created admin account',
  promoted: 'Promoted existing account to admin',
  unchanged: 'Admin account already exists, nothing changed:',
};

async function main() {
  const { status, user } = await seedAdmin({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  console.log(`${MESSAGES[status]} ${user.email}`);
}

main()
  .then(() => db.end())
  .catch(async (error) => {
    if (error instanceof ValidationError) {
      console.error('Admin details in backend/.env are invalid (see .env.example):');
      Object.entries(error.details).forEach(([field, message]) => console.error(`  ADMIN_${field.toUpperCase()}: ${message}`));
    } else {
      console.error(error.message);
    }
    await db.end();
    process.exit(1);
  });
