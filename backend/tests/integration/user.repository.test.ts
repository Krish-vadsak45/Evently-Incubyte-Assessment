import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { ConflictError } from '../../src/errors/AppError.js';
import { User } from '../../src/models/User.js';
import { MongooseUserRepository } from '../../src/repositories/user.repository.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('User Repository E11000 Integration (MongoMemoryReplSet)', () => {
  const userRepo = new MongooseUserRepository();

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

  it('maps real MongoDB E11000 duplicate-key error on createUser() to ConflictError (409) and preserves existing user', async () => {
    const created = await userRepo.createUser({
      name: 'Ada Lovelace',
      email: 'ada@evently.test',
      passwordHash: '$2b$04$hashedpasswordplaceholder000000000000000000000000',
      role: 'user',
    });

    expect(created.email).toBe('ada@evently.test');

    let caughtError: unknown;
    try {
      await userRepo.createUser({
        name: 'Duplicate Ada',
        email: 'ada@evently.test',
        passwordHash: '$2b$04$anotherhashedpassword00000000000000000000000000',
        role: 'user',
      });
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeInstanceOf(ConflictError);
    expect((caughtError as ConflictError).statusCode).toBe(409);
    expect((caughtError as ConflictError).code).toBe('CONFLICT');
    expect((caughtError as ConflictError).message).toBe('Email is already registered');

    const persisted = await userRepo.findByEmail('ada@evently.test');
    expect(persisted).not.toBeNull();
    expect(persisted?.id).toBe(created.id);
    expect(persisted?.name).toBe('Ada Lovelace');
    expect(persisted?.role).toBe('user');
  });
});
