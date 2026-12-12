/**
 * Central error handling. Every error response has the same shape:
 *   { "error": { "message": "...", "details": { field: "..." } } }
 */
const { AppError, NotFoundError } = require('../utils/errors');

/** Catch-all for routes that do not exist. */
function notFoundHandler(req, res, next) {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

// Express recognises error handlers by their four arguments, so `next` must stay.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const body = { message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.statusCode).json({ error: body });
  }

  // Body that is not valid JSON (raised by express.json()).
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body must be valid JSON' } });
  }

  // Anything else is a bug: log it, but never leak internals to the client.
  if (process.env.NODE_ENV !== 'test') console.error(err);
  return res.status(500).json({ error: { message: 'Something went wrong' } });
}

module.exports = { notFoundHandler, errorHandler };
