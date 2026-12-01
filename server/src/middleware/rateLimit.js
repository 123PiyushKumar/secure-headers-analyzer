const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' }
});

const scanCreateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.nodeEnv === 'test' ? 1000 : 15,
  keyGenerator: (req) => (req.user ? `user:${req.user.id}` : `guest:${req.ip}`),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Scan rate limit exceeded. Please wait a minute before scanning again.' }
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.nodeEnv === 'test' ? 2000 : 120,
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  authLimiter,
  scanCreateLimiter,
  apiLimiter
};
