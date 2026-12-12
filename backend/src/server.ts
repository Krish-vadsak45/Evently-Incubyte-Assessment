import { pathToFileURL } from 'node:url';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getEnv } from './config/env.js';

export interface ShutdownDependencies {
  server: {
    close: (cb: (err?: Error) => void) => void;
    closeAllConnections?: () => void;
  };
  disconnectDatabase: () => Promise<void>;
  exit?: (code: number) => void;
  timeoutMs?: number;
}

const DEFAULT_SHUTDOWN_TIMEOUT_MS = 10_000;

export function createGracefulShutdownHandler({
  server,
  disconnectDatabase: disconnectDb,
  exit = (code: number) => process.exit(code),
  timeoutMs = DEFAULT_SHUTDOWN_TIMEOUT_MS,
}: ShutdownDependencies): (signal: string) => void {
  let isShuttingDown = false;
  let isFinalized = false;
  let forceTimer: ReturnType<typeof setTimeout> | undefined;

  const finalize = async (exitCode: number): Promise<void> => {
    if (isFinalized) {
      return;
    }
    isFinalized = true;

    if (forceTimer !== undefined) {
      clearTimeout(forceTimer);
      forceTimer = undefined;
    }

    let finalExitCode = exitCode;
    try {
      await disconnectDb();
    } catch (dbErr: unknown) {
      console.error('Error disconnecting MongoDB during shutdown:', dbErr);
      finalExitCode = 1;
    }

    exit(finalExitCode);
  };

  return (signal: string) => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    console.info(`Received ${signal}; shutting down gracefully...`);

    forceTimer = setTimeout(() => {
      console.error('Graceful shutdown timed out; forcing remaining connections closed.');
      void finalize(1);
      server.closeAllConnections?.();
    }, timeoutMs);
    forceTimer.unref();

    server.close((closeErr) => {
      if (closeErr) {
        console.error('Error closing HTTP server:', closeErr);
      }
      void finalize(closeErr ? 1 : 0);
    });
  };
}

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

  const shutdown = createGracefulShutdownHandler({
    server,
    disconnectDatabase,
  });

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  void startServer().catch((err: unknown) => {
    console.error('Failed to start Evently API server:', err);
    process.exit(1);
  });
}
