import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getEnv } from './config/env.js';

async function startServer(): Promise<void> {
  const env = getEnv();
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be configured to start the server');
  }

  await connectDatabase(env.mongodbUri);

  const app = createApp(env);
  const server = app.listen(env.port, () => {
    console.info(`Evently API listening on port ${env.port}`);
  });

  const shutdown = async (signal: string) => {
    console.info(`Received ${signal}; shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void startServer().catch((err: unknown) => {
  console.error('Failed to start Evently API server:', err);
  process.exit(1);
});
