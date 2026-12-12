/**
 * Application error types. Services throw these; the central error handler
 * turns them into HTTP responses, so controllers never pick status codes
 * for failures themselves.
 */
class AppError extends Error {
  constructor(message, statusCode, details) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
  }
}

/** Request data is missing or invalid (400). `details` maps field -> message. */
class ValidationError extends AppError {
  constructor(details, message = 'Validation failed') {
    super(message, 400, details);
  }
}

/** The caller is not authenticated or their credentials are wrong (401). */
class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401);
  }
}

/** The caller is signed in but not allowed to do this (403). */
class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403);
  }
}

/** The request clashes with existing data, e.g. a duplicate email (409). */
class ConflictError extends AppError {
  constructor(message) {
    super(message, 409);
  }
}

/** The requested resource does not exist (404). */
class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  NotFoundError,
};
