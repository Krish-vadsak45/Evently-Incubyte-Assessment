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

  let isShuttingDown = false;
  const SHUTDOWN_TIMEOUT_MS = 10_000;

  const shutdown = (signal: string) => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    console.info(`Received ${signal}; shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error('Graceful shutdown timed out; forcing remaining connections closed.');
      server.closeAllConnections?.();
      void disconnectDatabase().finally(() => {
        process.exit(1);
      });
    }, SHUTDOWN_TIMEOUT_MS);
    forceTimer.unref();

    server.close(async (closeErr) => {
      clearTimeout(forceTimer);
      if (closeErr) {
        console.error('Error closing HTTP server:', closeErr);
      }
      await disconnectDatabase().catch((dbErr: unknown) => {
        console.error('Error disconnecting MongoDB during shutdown:', dbErr);
      });
      process.exit(closeErr ? 1 : 0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void startServer().catch((err: unknown) => {
  console.error('Failed to start Evently API server:', err);
  process.exit(1);
});
