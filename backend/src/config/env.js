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
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: isTest ? `${baseDbName}_test` : baseDbName,
  },
};

module.exports = config;
