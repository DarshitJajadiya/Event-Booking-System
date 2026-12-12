/**
 * Login sessions: issuing, rotating and ending access/refresh token pairs.
 */
const config = require('../config/env');
const refreshTokenRepository = require('../repositories/refreshToken.repository');
const userRepository = require('../repositories/user.repository');
const { signAccessToken, generateRefreshToken, hashToken } = require('../utils/token');
const { UnauthorizedError } = require('../utils/errors');

const INVALID_REFRESH_TOKEN_MESSAGE = 'Invalid or expired refresh token';

/**
 * Starts a session for a user who has just proven their identity.
 * @returns {{ accessToken: string, refreshToken: string }}
 */
async function createSession(user) {
  const refreshToken = generateRefreshToken();
  await refreshTokenRepository.create({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + config.auth.refreshTokenTtlMs),
  });
  return { accessToken: signAccessToken(user), refreshToken };
}

/**
 * Exchanges a refresh token for a new access token and a new refresh token.
 * The presented token is revoked (rotation). If an already-revoked token is
 * presented, someone may have stolen it, so all of that user's sessions end.
 * @returns {{ accessToken: string, refreshToken: string, user: object }}
 * @throws {UnauthorizedError}
 */
async function refreshSession(refreshToken) {
  if (!refreshToken) throw new UnauthorizedError(INVALID_REFRESH_TOKEN_MESSAGE);

  const tokenHash = hashToken(refreshToken);
  const userId = await refreshTokenRepository.consumeActive(tokenHash);

  if (!userId) {
    const stored = await refreshTokenRepository.findByHash(tokenHash);
    if (stored && stored.revokedAt) await refreshTokenRepository.revokeAllForUser(stored.userId);
    throw new UnauthorizedError(INVALID_REFRESH_TOKEN_MESSAGE);
  }

  const user = await userRepository.findById(userId);
  if (!user) throw new UnauthorizedError(INVALID_REFRESH_TOKEN_MESSAGE);

  return { ...(await createSession(user)), user };
}

/** Ends the session that owns this refresh token. Safe to call with no or unknown token. */
async function endSession(refreshToken) {
  if (refreshToken) await refreshTokenRepository.revoke(hashToken(refreshToken));
}

module.exports = { createSession, refreshSession, endSession };
