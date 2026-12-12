/**
 * Mounts every feature router under /api.
 */
const { Router } = require('express');

const router = Router();

/** Liveness check for local development and deployment platforms. */
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

module.exports = router;
