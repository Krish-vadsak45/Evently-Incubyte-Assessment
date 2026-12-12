import { Server } from 'node:http';
import { createApp } from '../../backend/src/app.js';
import { connectDatabase, disconnectDatabase } from '../../backend/src/config/database.js';
import { parseEnv } from '../../backend/src/config/env.js';
import { Booking } from '../../backend/src/models/Booking.js';
import { Event } from '../../backend/src/models/Event.js';
import { User } from '../../backend/src/models/User.js';
import { MongooseUserRepository } from '../../backend/src/repositories/user.repository.js';
import { seedInitialAdmin } from '../../backend/src/services/adminSeed.service.js';
import { startTestReplSet, stopTestReplSet } from '../../backend/tests/helpers/db.js';
import { E2E_CONFIG } from './constants.js';

let server: Server | null = null;
let isShuttingDown = false;

async function shutdown(exitCode = 0): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  if (server) {
    await new Promise<void>((resolve) => {
      server!.close(() => resolve());
    });
    server = null;
  }

  await disconnectDatabase().catch(() => {});
  await stopTestReplSet().catch(() => {});
  process.exit(exitCode);
}

async function startE2EServer(): Promise<void> {
  const replSetUri = await startTestReplSet();
  await connectDatabase(replSetUri);
  await Promise.all([User.syncIndexes(), Event.syncIndexes(), Booking.syncIndexes()]);

  const env = parseEnv({
    NODE_ENV: 'test',
    PORT: String(E2E_CONFIG.backendPort),
    MONGODB_URI: replSetUri,
    JWT_SECRET: 'e2e-test-only-jwt-secret-at-least-32-characters',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_ROUNDS: '4',
    TRUST_PROXY: 'false',
    CLIENT_URL: E2E_CONFIG.frontendOrigin,
  });

  const userRepository = new MongooseUserRepository();
  await seedInitialAdmin(userRepository, E2E_CONFIG.admin, env.bcryptRounds);

  const app = createApp(env);

  await new Promise<void>((resolve, reject) => {
    const httpServer = app.listen(E2E_CONFIG.backendPort, '127.0.0.1', () => {
      server = httpServer;
      console.log(`E2E backend listening on ${E2E_CONFIG.backendOrigin}`);
      resolve();
    });
    httpServer.on('error', reject);
  });
}

process.on('SIGINT', () => {
  void shutdown(0);
});

process.on('SIGTERM', () => {
  void shutdown(0);
});

startE2EServer().catch((err) => {
  console.error('Failed to start E2E backend server:', err);
  void shutdown(1);
});
