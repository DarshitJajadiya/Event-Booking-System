/**
 * Authentication business logic: no HTTP and no SQL here.
 */
const bcrypt = require('bcrypt');
const config = require('../config/env');
const userRepository = require('../repositories/user.repository');
const { validateRegistration } = require('../validators/auth.validator');
const { ConflictError } = require('../utils/errors');

const UNIQUE_VIOLATION = '23505';
const EMAIL_TAKEN_MESSAGE = 'An account with this email is already registered';

/**
 * Registers a new regular user.
 * @returns the created user (without the password hash)
 * @throws {ValidationError} when the input is invalid
 * @throws {ConflictError} when the email is already registered
 */
async function register(input) {
  const { name, email, password } = validateRegistration(input);

  if (await userRepository.findByEmail(email)) {
    throw new ConflictError(EMAIL_TAKEN_MESSAGE);
  }

  const passwordHash = await bcrypt.hash(password, config.auth.bcryptSaltRounds);

  try {
    return await userRepository.create({ name, email, passwordHash });
  } catch (error) {
    // Two simultaneous sign-ups with the same email both pass the check
    // above; the unique index catches the second one.
    if (error.code === UNIQUE_VIOLATION) throw new ConflictError(EMAIL_TAKEN_MESSAGE);
    throw error;
  }
}

module.exports = { register };
