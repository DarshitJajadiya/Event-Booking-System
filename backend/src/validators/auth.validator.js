/**
 * Input validation for auth requests. Validators return cleaned values or
 * throw a ValidationError listing every invalid field, so the client can
 * show all problems at once.
 */
const { ValidationError } = require('../utils/errors');

const NAME_MAX_LENGTH = 100;
const EMAIL_MAX_LENGTH = 255;
const PASSWORD_MIN_LENGTH = 8;
// bcrypt only uses the first 72 bytes of a password; longer ones would be silently truncated.
const PASSWORD_MAX_LENGTH = 72;
// Pragmatic check: something@something.tld, no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates a registration payload.
 * @returns {{ name: string, email: string, password: string }} trimmed name, normalised email
 * @throws {ValidationError}
 */
function validateRegistration(body = {}) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const { password } = body;

  if (!name) errors.name = 'Name is required';
  else if (name.length > NAME_MAX_LENGTH) errors.name = `Name must be at most ${NAME_MAX_LENGTH} characters`;

  if (!email) errors.email = 'Email is required';
  else if (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email)) errors.email = 'Email must be a valid email address';

  if (typeof password !== 'string' || password.length === 0) errors.password = 'Password is required';
  else if (password.length < PASSWORD_MIN_LENGTH) errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  else if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_LENGTH) errors.password = `Password must be at most ${PASSWORD_MAX_LENGTH} characters`;

  if (Object.keys(errors).length > 0) throw new ValidationError(errors);

  return { name, email, password };
}

/**
 * Validates a login payload. Only checks presence and type: format rules are
 * not applied, so a login attempt never reveals the registration rules.
 * @returns {{ email: string, password: string }} normalised email
 * @throws {ValidationError}
 */
function validateLogin(body = {}) {
  const errors = {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const { password } = body;

  if (!email) errors.email = 'Email is required';
  if (typeof password !== 'string' || password.length === 0) errors.password = 'Password is required';

  if (Object.keys(errors).length > 0) throw new ValidationError(errors);

  return { email, password };
}

module.exports = { validateRegistration, validateLogin };
