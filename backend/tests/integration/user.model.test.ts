import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { User } from '../../src/models/User.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('User Model (Database Persistence & Indexes)', () => {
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

  it('enforces unique normalized email index across case variants', async () => {
    await User.create({
      name: 'Priya Sharma',
      email: 'Priya@Example.com',
      passwordHash: '$2b$12$hash1',
    });

    await expect(
      User.create({
        name: 'Priya Duplicate',
        email: 'priya@example.com',
        passwordHash: '$2b$12$hash2',
      }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it('excludes passwordHash from default queries and returns it only when explicitly selected', async () => {
    const created = await User.create({
      name: 'Priya Sharma',
      email: 'priya@example.com',
      passwordHash: '$2b$12$secrethashvalue',
    });

    const defaultFetch = await User.findById(created._id);
    expect(defaultFetch).not.toBeNull();
    expect(defaultFetch?.passwordHash).toBeUndefined();

    const authFetch = await User.findById(created._id).select('+passwordHash');
    expect(authFetch?.passwordHash).toBe('$2b$12$secrethashvalue');
  });
});
