import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { parseEnv } from '../../src/config/env.js';
import { startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('GET /api/health', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'test-secret-key-at-least-32-characters-long',
    CLIENT_URL: 'http://localhost:5173',
  });

  let replSetUri = '';

  beforeAll(async () => {
    replSetUri = await startTestReplSet();
  });

  afterAll(async () => {
    await disconnectDatabase();
    await stopTestReplSet();
  });

  it('returns 503 degraded when the database is disconnected without leaking secrets', async () => {
    await disconnectDatabase();
    const app = createApp(testEnv);

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      success: false,
      data: {
        status: 'degraded',
        database: 'disconnected',
      },
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database connection is unavailable',
      },
    });
  });

  it('returns 200 ok when the database is connected without exposing internal configuration', async () => {
    await connectDatabase(replSetUri);
    const app = createApp(testEnv);

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        status: 'ok',
        database: 'connected',
      },
    });
    expect(JSON.stringify(res.body)).not.toMatch(/mongodb|jwt|secret|port|env/i);
  });
});
