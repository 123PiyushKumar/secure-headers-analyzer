const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFoundHandler, errorHandler } = require('./middleware/errors');

const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth');
const scanRoutes = require('./routes/scans');
const batchRoutes = require('./routes/batches');
const labelRoutes = require('./routes/labels');
const datasetRoutes = require('./routes/datasets');
const modelRoutes = require('./routes/models');
const monitorRoutes = require('./routes/monitors');

const app = express();

app.set('trust proxy', 1);

// Strict self-hardened security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"]
      }
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-origin' }
  })
);

app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(
  cors({
    origin: env.clientOrigin.split(',').map((o) => o.trim()),
    credentials: true
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(mongoSanitize());
app.use('/api', apiLimiter);

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/labels', labelRoutes);
app.use('/api/datasets', datasetRoutes);
app.use('/api/models', modelRoutes);
app.use('/api/monitors', monitorRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
