import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { parseEnv } from '../../src/config/env.js';
import { authorize, createAuthenticateMiddleware } from '../../src/middleware/auth.middleware.js';
import { createErrorHandler } from '../../src/middleware/errorHandler.js';
import { User } from '../../src/models/User.js';
import { MongooseUserRepository } from '../../src/repositories/user.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';
import { hashPassword } from '../../src/utils/password.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Auth & Role Middleware Integration', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'middleware-integration-secret-at-least-32-chars',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_ROUNDS: '4',
  });

  function buildTestApp() {
    const app = express();
    const authenticate = createAuthenticateMiddleware(testEnv, new MongooseUserRepository());

    app.get('/test/protected', authenticate, (req, res) => {
      res.status(200).json({ success: true, data: { user: req.user } });
    });

    app.get('/test/admin', authenticate, authorize('admin'), (req, res) => {
      res.status(200).json({ success: true, data: { adminId: req.user?.id } });
    });

    app.use(createErrorHandler(testEnv));
    return app;
  }

  const app = buildTestApp();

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

  it('returns 401 when Authorization header is missing, malformed, or expired', async () => {
    const noHeader = await request(app).get('/test/protected');
    expect(noHeader.status).toBe(401);

    const badToken = await request(app)
      .get('/test/protected')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(badToken.status).toBe(401);

    const expired = jwt.sign({ sub: '507f1f77bcf86cd799439011', role: 'user' }, testEnv.jwtSecret, {
      expiresIn: -10,
    });
    const expiredRes = await request(app)
      .get('/test/protected')
      .set('Authorization', `Bearer ${expired}`);
    expect(expiredRes.status).toBe(401);

    const adminNoAuth = await request(app).get('/test/admin');
    expect(adminNoAuth.status).toBe(401);
  });

  it('returns 401 if token belongs to a deleted/nonexistent user', async () => {
    const user = await User.create({
      name: 'Ghost User',
      email: 'ghost@example.com',
      passwordHash: await hashPassword('Password123', 4),
    });
    const token = signAccessToken(
      { sub: user._id.toString(), role: 'user' },
      testEnv.jwtSecret,
      '1h',
    );
    await User.deleteOne({ _id: user._id });

    const res = await request(app)
      .get('/test/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
  });

  it('allows regular users on protected routes but rejects them on admin routes with 403', async () => {
    const user = await User.create({
      name: 'Regular User',
      email: 'regular@example.com',
      passwordHash: await hashPassword('Password123', 4),
      role: 'user',
    });
    const token = signAccessToken(
      { sub: user._id.toString(), role: 'user' },
      testEnv.jwtSecret,
      '1h',
    );

    const protectedRes = await request(app)
      .get('/test/protected')
      .set('Authorization', `Bearer ${token}`);
    expect(protectedRes.status).toBe(200);
    expect(protectedRes.body.data.user.email).toBe('regular@example.com');

    const adminRes = await request(app)
      .get('/test/admin')
      .set('Authorization', `Bearer ${token}`)
      .set('x-user-role', 'admin');
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.error.code).toBe('FORBIDDEN');
  });

  it('grants admin users access to admin-only routes', async () => {
    const admin = await User.create({
      name: 'Site Admin',
      email: 'admin@example.com',
      passwordHash: await hashPassword('AdminPassword123', 4),
      role: 'admin',
    });
    const token = signAccessToken(
      { sub: admin._id.toString(), role: 'admin' },
      testEnv.jwtSecret,
      '1h',
    );

    const res = await request(app)
      .get('/test/admin')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.adminId).toBe(admin._id.toString());
  });
});
