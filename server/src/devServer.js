const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { connectDB } = require('./config/db');
const env = require('./config/env');
const app = require('./app');
const { setCustomEnqueuer } = require('./queue/scanQueue');
const { processScanJob } = require('./queue/worker');
const User = require('./models/User');

async function seedDefaultUsers() {
  const count = await User.countDocuments();
  if (count > 0) return;
  const adminHash = await bcrypt.hash('Admin123!', 12);
  const analystHash = await bcrypt.hash('Analyst123!', 12);
  await User.create([
    { name: 'HeaderGuard Admin', email: 'admin@headerguard.local', passwordHash: adminHash, role: 'admin' },
    { name: 'HeaderGuard Analyst', email: 'analyst@headerguard.local', passwordHash: analystHash, role: 'analyst' }
  ]);
  console.log('[dev] Seeded demo users: admin@headerguard.local / Admin123! and analyst@headerguard.local / Analyst123!');
}

async function main() {
  const dbDir = path.resolve(__dirname, '..', '.dev-db');
  fs.mkdirSync(dbDir, { recursive: true });

  console.log('[dev] Starting local MongoDB (mongodb-memory-server)...');
  const mongod = await MongoMemoryServer.create({
    instance: {
      dbPath: dbDir,
      storageEngine: 'wiredTiger'
    }
  });

  const uri = mongod.getUri('headerguard');
  await connectDB(uri);
  console.log(`[dev] Connected to MongoDB at ${uri}`);

  await seedDefaultUsers();

  // Process BullMQ jobs inline in standalone dev mode when Redis is not installed
  setCustomEnqueuer((scanId) => {
    setImmediate(() => {
      processScanJob(scanId).catch((err) => {
        console.error(`[dev-worker] Scan ${scanId} error:`, err.message);
      });
    });
    return Promise.resolve({ id: String(scanId) });
  });

  const server = app.listen(env.port, () => {
    console.log(`[dev] HeaderGuard API + inline worker listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close();
    await mongod.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[dev] Fatal startup error:', err);
  process.exit(1);
});
