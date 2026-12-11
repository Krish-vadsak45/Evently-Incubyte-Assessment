import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { User } from '../../src/models/User.js';
import { MongooseUserRepository } from '../../src/repositories/user.repository.js';
import { seedInitialAdmin } from '../../src/services/adminSeed.service.js';
import { verifyPassword } from '../../src/utils/password.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Admin Bootstrap Integration', () => {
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

  it('creates a single hashed admin user and remains idempotent across multiple runs', async () => {
    const repo = new MongooseUserRepository();
    const input = {
      name: 'Root Admin',
      email: 'admin@evently.local',
      password: 'RootAdminPassword123',
    };

    const first = await seedInitialAdmin(repo, input, 4);
    expect(first.status).toBe('created');
    expect(first.admin.role).toBe('admin');

    const second = await seedInitialAdmin(repo, input, 4);
    expect(second.status).toBe('already_exists');

    const admins = await User.find({ email: 'admin@evently.local' }).select('+passwordHash');
    expect(admins).toHaveLength(1);
    expect(admins[0]?.role).toBe('admin');
    expect(admins[0]?.passwordHash).not.toBe('RootAdminPassword123');
    await expect(
      verifyPassword('RootAdminPassword123', admins[0]!.passwordHash),
    ).resolves.toBe(true);
  });
});
