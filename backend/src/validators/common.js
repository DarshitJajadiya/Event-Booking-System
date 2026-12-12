/**
 * Validation helpers shared by several resources.
 */
const { NotFoundError } = require('../utils/errors');

const MAX_ID = 2147483647; // PostgreSQL INTEGER

/**
 * Parses an :id route parameter. Anything that cannot be an id is reported
 * as "not found", the same as an id that does not exist.
 * @throws {NotFoundError} with `notFoundMessage`
 */
function parseId(value, notFoundMessage) {
  const id = /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(id) || id < 1 || id > MAX_ID) throw new NotFoundError(notFoundMessage);
  return id;
}

module.exports = { parseId };
