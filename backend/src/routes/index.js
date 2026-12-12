/**
 * Mounts every feature router under /api.
 */
const { Router } = require('express');
const authRoutes = require('./auth.routes');
const eventRoutes = require('./event.routes');

const router = Router();

/** Liveness check for local development and deployment platforms. */
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/events', eventRoutes);

module.exports = router;
