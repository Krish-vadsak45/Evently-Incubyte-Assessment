import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { ForbiddenError, UnauthorizedError } from '../../src/errors/AppError.js';
import { authorize, createAuthenticateMiddleware } from '../../src/middleware/auth.middleware.js';
import { IUserRepository } from '../../src/repositories/user.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

describe('Auth & Role Authorization Middleware (Unit)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'middleware-unit-test-secret-at-least-32-chars',
    JWT_EXPIRES_IN: '1h',
  });

  function createMockRepo(): IUserRepository {
    return {
      findByEmail: vi.fn(),
      findByEmailWithPassword: vi.fn(),
      findById: vi.fn(),
      createUser: vi.fn(),
      updatePasswordHash: vi.fn(),
    };
  }

  function createMockRes(): Response {
    return {} as Response;
  }

  it('rejects missing or non-Bearer Authorization headers with UnauthorizedError', async () => {
    const authenticate = createAuthenticateMiddleware(testEnv, createMockRepo());
    const next = vi.fn() as unknown as NextFunction;

    await authenticate({ headers: {} } as Request, createMockRes(), next);
    expect(vi.mocked(next).mock.calls[0]?.[0]).toBeInstanceOf(UnauthorizedError);

    const next2 = vi.fn() as unknown as NextFunction;
    await authenticate(
      { headers: { authorization: 'Basic abc123' } } as Request,
      createMockRes(),
      next2,
    );
    expect(vi.mocked(next2).mock.calls[0]?.[0]).toBeInstanceOf(UnauthorizedError);
  });

  it('rejects expired or invalid JWTs with UnauthorizedError', async () => {
    const authenticate = createAuthenticateMiddleware(testEnv, createMockRepo());
    const expired = jwt.sign({ sub: new Types.ObjectId().toString(), role: 'user' }, testEnv.jwtSecret, {
      expiresIn: -5,
    });

    const next = vi.fn() as unknown as NextFunction;
    await authenticate(
      { headers: { authorization: `Bearer ${expired}` } } as Request,
      createMockRes(),
      next,
    );

    expect(vi.mocked(next).mock.calls[0]?.[0]).toBeInstanceOf(UnauthorizedError);
  });

  it('rejects valid JWT when user no longer exists in repository', async () => {
    const repo = createMockRepo();
    const userId = new Types.ObjectId().toString();
    vi.mocked(repo.findById).mockResolvedValue(null);

    const authenticate = createAuthenticateMiddleware(testEnv, repo);
    const token = signAccessToken({ sub: userId, role: 'user' }, testEnv.jwtSecret, '1h');
    const next = vi.fn() as unknown as NextFunction;

    await authenticate(
      { headers: { authorization: `Bearer ${token}` } } as Request,
      createMockRes(),
      next,
    );

    expect(vi.mocked(next).mock.calls[0]?.[0]).toBeInstanceOf(UnauthorizedError);
  });

  it('attaches authenticated DB user (ignoring client headers) and enforces authorize roles', async () => {
    const repo = createMockRepo();
    const userId = new Types.ObjectId().toString();
    vi.mocked(repo.findById).mockResolvedValue({
      id: userId,
      name: 'Standard User',
      email: 'user@example.com',
      role: 'user',
      createdAt: new Date(),
    });

    const authenticate = createAuthenticateMiddleware(testEnv, repo);
    const token = signAccessToken({ sub: userId, role: 'admin' }, testEnv.jwtSecret, '1h');
    const req = {
      headers: { authorization: `Bearer ${token}`, 'x-user-role': 'admin' },
    } as unknown as Request;
    const next = vi.fn() as unknown as NextFunction;

    await authenticate(req, createMockRes(), next);
    expect(vi.mocked(next).mock.calls[0]?.[0]).toBeUndefined();
    expect(req.user?.role).toBe('user');

    const adminGuard = authorize('admin');
    const guardNext = vi.fn() as unknown as NextFunction;
    adminGuard(req, createMockRes(), guardNext);
    expect(vi.mocked(guardNext).mock.calls[0]?.[0]).toBeInstanceOf(ForbiddenError);

    const unauthNext = vi.fn() as unknown as NextFunction;
    adminGuard({} as Request, createMockRes(), unauthNext);
    expect(vi.mocked(unauthNext).mock.calls[0]?.[0]).toBeInstanceOf(UnauthorizedError);
  });
});
