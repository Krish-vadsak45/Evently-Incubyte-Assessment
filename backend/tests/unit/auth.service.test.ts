import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { ConflictError, UnauthorizedError } from '../../src/errors/AppError.js';
import { IUserRepository, PublicUserRecord, UserWithPasswordRecord } from '../../src/repositories/user.repository.js';
import { AuthService } from '../../src/services/auth.service.js';
import { verifyAccessToken } from '../../src/utils/jwt.js';
import { hashPassword } from '../../src/utils/password.js';

describe('AuthService (Unit)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'auth-service-unit-test-secret-at-least-32-chars',
    JWT_EXPIRES_IN: '2h',
    BCRYPT_ROUNDS: '4',
  });

  function createMockUserRepo(): IUserRepository {
    return {
      findByEmail: vi.fn(),
      findByEmailWithPassword: vi.fn(),
      findById: vi.fn(),
      createUser: vi.fn(),
      updatePasswordHash: vi.fn(),
    };
  }

  it('registers a regular user with hashed password and never returns passwordHash', async () => {
    const repo = createMockUserRepo();
    const createdId = new Types.ObjectId().toString();
    vi.mocked(repo.findByEmail).mockResolvedValue(null);
    vi.mocked(repo.createUser).mockImplementation(async (input) => ({
      id: createdId,
      name: input.name,
      email: input.email,
      role: input.role,
      createdAt: new Date('2026-12-11T00:00:00.000Z'),
    }));

    const service = new AuthService(repo, testEnv);
    const result = await service.register({
      name: 'Neha Rao',
      email: 'neha@example.com',
      password: 'Password123!',
    });

    expect(repo.createUser).toHaveBeenCalledTimes(1);
    const createArg = vi.mocked(repo.createUser).mock.calls[0]?.[0];
    expect(createArg?.role).toBe('user');
    expect(createArg?.passwordHash).not.toBe('Password123!');
    expect(result.user.role).toBe('user');
    expect('passwordHash' in result.user).toBe(false);
  });

  it('rejects duplicate email registration with ConflictError', async () => {
    const repo = createMockUserRepo();
    const existing: PublicUserRecord = {
      id: new Types.ObjectId().toString(),
      name: 'Existing',
      email: 'neha@example.com',
      role: 'user',
      createdAt: new Date(),
    };
    vi.mocked(repo.findByEmail).mockResolvedValue(existing);

    const service = new AuthService(repo, testEnv);
    await expect(
      service.register({
        name: 'Neha',
        email: 'neha@example.com',
        password: 'Password123!',
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('logs in valid user and returns signed JWT with user identity and role', async () => {
    const repo = createMockUserRepo();
    const passwordHash = await hashPassword('Password123!', 4);
    const userId = new Types.ObjectId().toString();
    const record: UserWithPasswordRecord = {
      id: userId,
      name: 'Neha Rao',
      email: 'neha@example.com',
      role: 'user',
      passwordHash,
      createdAt: new Date(),
    };
    vi.mocked(repo.findByEmailWithPassword).mockResolvedValue(record);

    const service = new AuthService(repo, testEnv);
    const result = await service.login({
      email: 'neha@example.com',
      password: 'Password123!',
    });

    expect(result.user).toEqual({
      id: userId,
      name: 'Neha Rao',
      email: 'neha@example.com',
      role: 'user',
      createdAt: record.createdAt,
    });
    expect('passwordHash' in result.user).toBe(false);

    const decoded = verifyAccessToken(result.token, testEnv.jwtSecret);
    expect(decoded.sub).toBe(userId);
    expect(decoded.role).toBe('user');
  });

  it('upgrades legacy direct bcrypt hashes after a successful login', async () => {
    const bcrypt = await import('bcrypt');
    const repo = createMockUserRepo();
    const userId = new Types.ObjectId().toString();
    vi.mocked(repo.findByEmailWithPassword).mockResolvedValue({
      id: userId, name: 'Legacy User', email: 'legacy@example.com', role: 'user',
      passwordHash: await bcrypt.hash('LongLegacyPassword'.repeat(5), 4), createdAt: new Date(),
    });
    const service = new AuthService(repo, testEnv);
    await service.login({ email: 'legacy@example.com', password: 'LongLegacyPassword'.repeat(5) });
    expect(repo.updatePasswordHash).toHaveBeenCalledWith(userId, expect.stringMatching(/^v2\$\$2[aby]\$/));
  });

  it('returns the same generic UnauthorizedError for unknown email and wrong password', async () => {
    const repo = createMockUserRepo();
    vi.mocked(repo.findByEmailWithPassword).mockResolvedValue(null);
    const service = new AuthService(repo, testEnv);

    let unknownErr: unknown;
    try {
      await service.login({ email: 'nobody@example.com', password: 'Password123!' });
    } catch (err) {
      unknownErr = err;
    }

    const passwordHash = await hashPassword('CorrectPass123!', 4);
    vi.mocked(repo.findByEmailWithPassword).mockResolvedValue({
      id: new Types.ObjectId().toString(),
      name: 'Neha',
      email: 'neha@example.com',
      role: 'user',
      passwordHash,
      createdAt: new Date(),
    });

    let wrongPassErr: unknown;
    try {
      await service.login({ email: 'neha@example.com', password: 'WrongPass123!' });
    } catch (err) {
      wrongPassErr = err;
    }

    expect(unknownErr).toBeInstanceOf(UnauthorizedError);
    expect(wrongPassErr).toBeInstanceOf(UnauthorizedError);
    expect((unknownErr as Error).message).toBe((wrongPassErr as Error).message);
  });
});
