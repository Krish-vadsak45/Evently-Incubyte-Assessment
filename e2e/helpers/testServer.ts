import { createServer, IncomingMessage, Server } from 'node:http';
import { createApp } from '../../backend/src/app.js';
import { connectDatabase, disconnectDatabase } from '../../backend/src/config/database.js';
import { parseEnv } from '../../backend/src/config/env.js';
import { Booking } from '../../backend/src/models/Booking.js';
import { Event } from '../../backend/src/models/Event.js';
import { User } from '../../backend/src/models/User.js';
import { MongooseUserRepository } from '../../backend/src/repositories/user.repository.js';
import { seedInitialAdmin } from '../../backend/src/services/adminSeed.service.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../../backend/tests/helpers/db.js';
import { E2E_CONFIG } from './constants.js';

let server: Server | null = null;
let controlServer: Server | null = null;
let isShuttingDown = false;

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    return {};
  }
  return JSON.parse(raw) as Record<string, unknown>;
}

async function closeHttpServer(target: Server | null): Promise<void> {
  if (!target) {
    return;
  }
  await new Promise<void>((resolve) => {
    target.close(() => resolve());
  });
}

async function shutdown(exitCode = 0): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  await closeHttpServer(controlServer);
  controlServer = null;
  await closeHttpServer(server);
  server = null;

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

  const ctrl = createServer((req, res) => {
    void (async () => {
      try {
        if (req.method === 'POST' && req.url === '/reset') {
          await clearTestDatabase();
          await seedInitialAdmin(userRepository, E2E_CONFIG.admin, env.bcryptRounds);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
          return;
        }

        if (req.method === 'POST' && req.url === '/seed-past-event') {
          const body = await readJsonBody(req);
          const created = await Event.create({
            eventCode: typeof body.eventCode === 'string' ? body.eventCode : `PAST-${Date.now()}`,
            name: typeof body.name === 'string' ? body.name : 'Archived Past Summit',
            description:
              typeof body.description === 'string'
                ? body.description
                : 'A past event seeded directly for E2E verification.',
            venue: typeof body.venue === 'string' ? body.venue : 'Old Hall',
            category: typeof body.category === 'string' ? body.category : 'conference',
            dateTime:
              typeof body.dateTime === 'string'
                ? new Date(body.dateTime)
                : new Date(Date.now() - 48 * 60 * 60 * 1000),
            ticketPricePaise: typeof body.ticketPricePaise === 'number' ? body.ticketPricePaise : 50000,
            seatsAvailable: typeof body.seatsAvailable === 'number' ? body.seatsAvailable : 25,
          });
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ event: created.toJSON() }));
          return;
        }

        if (req.method === 'POST' && req.url === '/set-event-date') {
          const body = await readJsonBody(req);
          const eventId = typeof body.eventId === 'string' ? body.eventId : '';
          const dateTime = typeof body.dateTime === 'string' ? new Date(body.dateTime) : null;
          if (!eventId || !dateTime || Number.isNaN(dateTime.getTime())) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid eventId or dateTime' }));
            return;
          }
          const updated = await Event.findByIdAndUpdate(
            eventId,
            { $set: { dateTime } },
            { returnDocument: 'after' },
          );
          if (!updated) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Event not found' }));
            return;
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ event: updated.toJSON() }));
          return;
        }

        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Control error' }));
      }
    })();
  });

  await new Promise<void>((resolve, reject) => {
    ctrl.listen(E2E_CONFIG.controlPort, '127.0.0.1', () => {
      controlServer = ctrl;
      console.log(`E2E control server listening on ${E2E_CONFIG.controlOrigin}`);
      resolve();
    });
    ctrl.on('error', reject);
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
