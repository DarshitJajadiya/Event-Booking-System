/**
 * Authentication business logic: no HTTP and no SQL here.
 */
const bcrypt = require('bcrypt');
const config = require('../config/env');
const userRepository = require('../repositories/user.repository');
const { validateRegistration, validateLogin } = require('../validators/auth.validator');
const sessionService = require('./session.service');
const { ConflictError, UnauthorizedError } = require('../utils/errors');

const UNIQUE_VIOLATION = '23505';
const EMAIL_TAKEN_MESSAGE = 'An account with this email is already registered';
// Same message for unknown email and wrong password, so logins cannot be used
// to find out which emails have accounts.
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

let dummyHashPromise;
/**
 * A hash to compare against when the email is unknown, so that a failed login
 * takes about as long whether or not the account exists (no timing leak).
 */
function getDummyHash() {
  dummyHashPromise ??= bcrypt.hash('dummy-password-for-timing', config.auth.bcryptSaltRounds);
  return dummyHashPromise;
}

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

/**
 * Checks credentials and starts a session.
 * @returns {{ accessToken: string, refreshToken: string, user: object }} user without the password hash
 * @throws {ValidationError} when email or password is missing
 * @throws {UnauthorizedError} when the credentials are wrong
 */
async function login(input) {
  const { email, password } = validateLogin(input);

  const found = await userRepository.findByEmail(email);
  const passwordMatches = await bcrypt.compare(password, found ? found.passwordHash : await getDummyHash());

  if (!found || !passwordMatches) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
  }

  const { passwordHash, ...user } = found;
  return { ...(await sessionService.createSession(user)), user };
}

module.exports = { register, login };
