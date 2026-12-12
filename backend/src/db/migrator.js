/**
 * Minimal, dependency-free SQL migration runner.
 *
 * - Migrations are plain .sql files in database/migrations, applied in
 *   filename order (001_..., 002_..., ...).
 * - Applied files are recorded in the schema_migrations table, so running
 *   the migrator again only applies new files.
 * - Each file runs in its own transaction: a failing migration leaves the
 *   database exactly as it was before that file.
 * - An advisory lock stops two processes from migrating at the same time.
 */
const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const { createPool } = require('./pool');

const MIGRATIONS_DIR = path.resolve(__dirname, '../../database/migrations');
const MIGRATION_LOCK_ID = 727274; // arbitrary, app-specific advisory lock key
const SAFE_DB_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Creates the target database if it does not exist yet, by connecting to
 * the default "postgres" maintenance database.
 * Returns true when the database was created.
 */
async function ensureDatabaseExists(databaseName = config.db.database) {
  if (!SAFE_DB_NAME.test(databaseName)) {
    throw new Error(`Refusing to create database with unsafe name "${databaseName}"`);
  }

  const adminPool = createPool({ database: 'postgres' });
  try {
    const { rowCount } = await adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      databaseName,
    ]);
    if (rowCount > 0) return false;

    // Identifiers cannot be parameterised; the name was validated above.
    await adminPool.query(`CREATE DATABASE "${databaseName}"`);
    return true;
  } finally {
    await adminPool.end();
  }
}

/** Returns the .sql migration filenames in the order they must be applied. */
function listMigrationFiles(dir = MIGRATIONS_DIR) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    .sort();
}

/**
 * Applies every migration that has not been applied yet.
 * Returns the filenames applied during this call.
 */
async function runMigrations(pool, { dir = MIGRATIONS_DIR, log = console.log } = {}) {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name       TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const { rows } = await client.query('SELECT name FROM schema_migrations');
    const alreadyApplied = new Set(rows.map((row) => row.name));
    const pending = listMigrationFiles(dir).filter((file) => !alreadyApplied.has(file));

    for (const file of pending) {
      const sql = fs.readFileSync(path.join(dir, file), 'utf8');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
        log(`  applied ${file}`);
      } catch (error) {
        await client.query('ROLLBACK');
        error.message = `Migration ${file} failed: ${error.message}`;
        throw error;
      }
    }

    return pending;
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]).catch(() => {});
    client.release();
  }
}

/**
 * Full setup used by `npm run db:migrate` and the test suite:
 * create the database if needed, then apply pending migrations.
 */
async function migrate({ log = console.log } = {}) {
  const { database } = config.db;
  if (await ensureDatabaseExists(database)) log(`Created database "${database}"`);

  const pool = createPool();
  try {
    const applied = await runMigrations(pool, { log });
    log(
      applied.length
        ? `Applied ${applied.length} migration(s) to "${database}"`
        : `Database "${database}" is already up to date`,
    );
    return applied;
  } finally {
    await pool.end();
  }
}

module.exports = { ensureDatabaseExists, listMigrationFiles, runMigrations, migrate };
