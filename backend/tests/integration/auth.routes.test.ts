import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { parseEnv } from '../../src/config/env.js';
import { User } from '../../src/models/User.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Auth Routes Integration (/api/auth/register & /api/auth/login)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'auth-routes-integration-secret-at-least-32-chars',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_ROUNDS: '4',
    CLIENT_URL: 'http://localhost:5173',
  });

  const app = createApp(testEnv);

  beforeAll(async () => {
    const uri = await startTestReplSet();
    await connectDatabase(uri);
    await User.syncIndexes();
  });

  afterAll(async () => {
    await disconnectDatabase();
    await stopTestReplSet();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a normal user, normalizes email, ignores client role, and hides passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '  Arjun Kapoor  ',
        email: '  Arjun.Kapoor@Example.COM ',
        password: 'StrongPassword123',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toMatchObject({
        name: 'Arjun Kapoor',
        email: 'arjun.kapoor@example.com',
        role: 'user',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(JSON.stringify(res.body)).not.toContain('passwordHash');

      const saved = await User.findOne({ email: 'arjun.kapoor@example.com' }).select('+passwordHash');
      expect(saved).not.toBeNull();
      expect(saved?.role).toBe('user');
      expect(saved?.passwordHash).not.toBe('StrongPassword123');
    });

    it('rejects duplicate email registration across case differences with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Arjun Kapoor',
        email: 'arjun@example.com',
        password: 'StrongPassword123',
      });

      const duplicateRes = await request(app).post('/api/auth/register').send({
        name: 'Another Arjun',
        email: 'ARJUN@example.com',
        password: 'StrongPassword123',
      });

      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body.success).toBe(false);
      expect(duplicateRes.body.error.code).toBe('CONFLICT');
    });

    it('rejects invalid registration input with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: 'short',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('BAD_REQUEST');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Meera Iyer',
        email: 'meera@example.com',
        password: 'ValidPassword123',
      });
    });

    it('returns a signed JWT and safe user object for valid credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'MEERA@Example.com',
        password: 'ValidPassword123',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(typeof res.body.data.token).toBe('string');
      expect(res.body.data.token.split('.')).toHaveLength(3);
      expect(res.body.data.user).toMatchObject({
        name: 'Meera Iyer',
        email: 'meera@example.com',
        role: 'user',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('returns identical generic 401 message for wrong password and nonexistent email', async () => {
      const wrongPassRes = await request(app).post('/api/auth/login').send({
        email: 'meera@example.com',
        password: 'WrongPassword123',
      });
      const unknownEmailRes = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'ValidPassword123',
      });

      expect(wrongPassRes.status).toBe(401);
      expect(unknownEmailRes.status).toBe(401);
      expect(wrongPassRes.body.error.message).toBe(unknownEmailRes.body.error.message);
    });
  });
});
