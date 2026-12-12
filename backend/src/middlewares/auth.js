/**
 * Route guards.
 *
 *   router.get('/events', authenticate, ...)                         signed-in users
 *   router.post('/events', authenticate, requireRole('admin'), ...)  admins only
 *
 * Access tokens are verified without a database lookup; they are short-lived
 * (ACCESS_TOKEN_EXPIRES_IN), which bounds how long a stale role can be used.
 */
const { verifyAccessToken } = require('../utils/token');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;
const INVALID_TOKEN_MESSAGE = 'Invalid or expired access token';

/** Reads the Bearer token, verifies it and sets req.user = { id, role }. */
function authenticate(req, res, next) {
  const match = BEARER_PATTERN.exec(req.get('Authorization') || '');
  if (!match) return next(new UnauthorizedError());

  let payload;
  try {
    payload = verifyAccessToken(match[1]);
  } catch {
    return next(new UnauthorizedError(INVALID_TOKEN_MESSAGE));
  }

  const id = Number(payload.sub);
  if (!Number.isInteger(id) || id <= 0 || typeof payload.role !== 'string') {
    return next(new UnauthorizedError(INVALID_TOKEN_MESSAGE));
  }

  req.user = { id, role: payload.role };
  return next();
}

/** Allows the request only if the signed-in user has one of the given roles. Use after authenticate. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new UnauthorizedError());
    if (!roles.includes(req.user.role)) return next(new ForbiddenError());
    return next();
  };
}

module.exports = { authenticate, requireRole };
