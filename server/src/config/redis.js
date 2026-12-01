const IORedis = require('ioredis');
const env = require('./env');

let connection = null;

function getRedisConnection() {
  if (!connection) {
    connection = new IORedis(env.redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false
    });
  }
  return connection;
}

module.exports = { getRedisConnection };
