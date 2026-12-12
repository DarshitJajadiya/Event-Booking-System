/**
 * Central place for reading environment configuration.
 *
 * Values come from backend/.env (see .env.example). When NODE_ENV is "test"
 * the app talks to a separate "<DB_NAME>_test" database
 * so running the test suite never touches development data.
 */
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const isTest = process.env.NODE_ENV === 'test';
const baseDbName = process.env.DB_NAME || 'event_booking_system';

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: isTest ? `${baseDbName}_test` : baseDbName,
  },
  auth: {
    // bcrypt cost factor. Kept low in tests only so the suite stays fast.
    bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || (isTest ? 4 : 12),
  },
};

module.exports = config;
