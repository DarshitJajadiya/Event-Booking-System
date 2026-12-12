/**
 * Token primitives.
 *
 * - Access tokens are JWTs: `sub` = user id (string, per the JWT spec),
 *   `role` = user role. Short-lived and checked without a database lookup.
 * - Refresh tokens are random opaque strings. Only their SHA-256 hash is
 *   stored, so they can be revoked and a database leak does not expose them.
 */
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

const ALGORITHM = 'HS256';
const REFRESH_TOKEN_BYTES = 48;

function signAccessToken(user) {
  return jwt.sign({ role: user.role }, config.auth.jwtSecret, {
    subject: String(user.id),
    expiresIn: Math.floor(config.auth.accessTokenTtlMs / 1000),
    algorithm: ALGORITHM,
  });
}

/**
 * Verifies an access token's signature (HS256 only, so unsigned "alg: none"
 * tokens are refused) and expiry.
 * @returns the decoded payload
 * @throws if the token is invalid or expired
 */
function verifyAccessToken(token) {
  return jwt.verify(token, config.auth.jwtSecret, { algorithms: [ALGORITHM] });
}

/** Creates a new random refresh token (URL-safe, 384 bits of randomness). */
function generateRefreshToken() {
  return crypto.randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
}

/** Hashes a refresh token for storage and lookup (64 hex characters). */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = { signAccessToken, verifyAccessToken, generateRefreshToken, hashToken };
