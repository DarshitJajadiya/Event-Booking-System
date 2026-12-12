/**
 * HTTP layer for auth: reads the request, calls the service, shapes the response.
 * Errors propagate to the central error handler (Express 5 forwards async errors).
 */
const authService = require('../services/auth.service');

async function register(req, res) {
  const user = await authService.register(req.body);
  res.status(201).json({ user });
}

module.exports = { register };
