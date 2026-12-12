/**
 * Password hashing, in one place so registration, login and the admin seed
 * all use the same algorithm and cost factor.
 */
const bcrypt = require('bcrypt');
const config = require('../config/env');

function hashPassword(password) {
  return bcrypt.hash(password, config.auth.bcryptSaltRounds);
}

function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

module.exports = { hashPassword, verifyPassword };
