/**
 * Seeds the admin account. Registration always creates regular users, so
 * this is the only way an admin comes to exist.
 */
const userRepository = require('../repositories/user.repository');
const { validateRegistration } = require('../validators/auth.validator');
const { hashPassword } = require('../utils/password');

/**
 * Ensures an admin account exists for the given details. Safe to run repeatedly.
 *   - no account with this email: creates one with role admin  -> 'created'
 *   - a regular account exists: promotes it, password unchanged -> 'promoted'
 *   - an admin account exists: changes nothing                  -> 'unchanged'
 * @returns {{ status: 'created' | 'promoted' | 'unchanged', user: object }}
 * @throws {ValidationError} when the details break the registration rules
 */
async function seedAdmin(details) {
  const { name, email, password } = validateRegistration(details);

  const existing = await userRepository.findByEmail(email);
  if (existing) {
    const { passwordHash, ...user } = existing;
    if (user.role === 'admin') return { status: 'unchanged', user };
    return { status: 'promoted', user: await userRepository.promoteToAdmin(user.id) };
  }

  const user = await userRepository.createAdmin({ name, email, passwordHash: await hashPassword(password) });
  return { status: 'created', user };
}

module.exports = { seedAdmin };
