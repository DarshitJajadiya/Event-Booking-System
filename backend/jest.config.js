/** Jest configuration for the backend test suite. */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  // Creates the test database (if missing) and applies all migrations once per run.
  globalSetup: '<rootDir>/tests/setup/globalSetup.js',
  collectCoverageFrom: ['src/**/*.js'],
};
