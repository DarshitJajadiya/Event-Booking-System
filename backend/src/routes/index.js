/**
 * Mounts every feature router under /api.
 */
const { Router } = require('express');
const authRoutes = require('./auth.routes');

const router = Router();

/** Liveness check for local development and deployment platforms. */
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

router.use('/auth', authRoutes);

module.exports = router;
