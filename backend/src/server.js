/**
 * Starts the HTTP server (`npm run dev` / `npm start`).
 */
const config = require('./config/env');
const db = require('./db');
const { createApp } = require('./app');

const server = createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port} (${config.env})`);
});

/** Close the server and database pool cleanly on Ctrl+C or platform shutdown. */
function shutdown() {
  server.close(() => db.end().finally(() => process.exit(0)));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
