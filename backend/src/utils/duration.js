/**
 * Parses durations like "30s", "15m", "1h" or "7d" into milliseconds.
 * Used for token lifetimes from .env, so one value can drive the JWT expiry,
 * the database expiry and the cookie Max-Age consistently.
 */
const UNIT_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

const DURATION_PATTERN = /^(\d+)([smhd])$/;

/**
 * @param {string} value e.g. "15m"
 * @returns {number} milliseconds
 * @throws {Error} when the value is not a positive whole number followed by s, m, h or d
 */
function parseDuration(value) {
  const match = typeof value === 'string' ? DURATION_PATTERN.exec(value.trim()) : null;
  const amount = match ? Number(match[1]) : 0;

  if (!match || amount <= 0) {
    throw new Error(
      `Invalid duration "${value}": use a positive whole number followed by s, m, h or d (e.g. 15m, 7d)`,
    );
  }

  return amount * UNIT_MS[match[2]];
}

module.exports = { parseDuration };
