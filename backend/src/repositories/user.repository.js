/**
 * Data access for the users table. The only module that writes SQL for users.
 */
const db = require('../db');

const PUBLIC_COLUMNS = 'id, name, email, role, created_at';

/** Maps a database row to the shape the rest of the app uses. */
function toUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    ...(row.password_hash !== undefined && { passwordHash: row.password_hash }),
  };
}

/** Finds a user by email (case-insensitive), including the password hash for login checks. */
async function findByEmail(email) {
  const { rows } = await db.query(
    `SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE LOWER(email) = LOWER($1)`,
    [email],
  );
  return toUser(rows[0]);
}

/** Finds a user by id (without the password hash). */
async function findById(id) {
  const { rows } = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`, [id]);
  return toUser(rows[0]);
}

/**
 * Inserts a user with the default "user" role. The role is never taken from
 * input here, so nobody can register themselves as an admin.
 */
async function create({ name, email, passwordHash }) {
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${PUBLIC_COLUMNS}`,
    [name, email, passwordHash],
  );
  return toUser(rows[0]);
}

module.exports = { findByEmail, findById, create };
