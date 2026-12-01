const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/headerguard',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_jwt_secret_change_me_please_32chars',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'dev_only_refresh_secret_change_me_32chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mlServiceUrl: process.env.ML_SERVICE_URL || 'http://localhost:8000',
  scanTimeoutMs: Number(process.env.SCAN_TIMEOUT_MS || 10000),
  maxRedirects: Number(process.env.MAX_REDIRECTS || 5),
  maxBodyBytes: Number(process.env.MAX_BODY_BYTES || 1048576),
  scanRatePerHost: Number(process.env.SCAN_RATE_PER_HOST || 1)
};

module.exports = env;
