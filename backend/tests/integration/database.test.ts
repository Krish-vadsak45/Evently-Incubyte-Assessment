import mongoose, { Model, Schema } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
  isDatabaseConnected,
} from '../../src/config/database.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

interface TestItemDoc {
  label: string;
}

const testItemSchema = new Schema<TestItemDoc>({ label: { type: String, required: true } });
const TestItem: Model<TestItemDoc> =
  (mongoose.models.TestItem as Model<TestItemDoc> | undefined) ??
  mongoose.model<TestItemDoc>('TestItem', testItemSchema);

describe('Database connection & MongoMemoryReplSet transactions', () => {
  let replSetUri = '';

  beforeAll(async () => {
    replSetUri = await startTestReplSet();
  });

  afterAll(async () => {
    await disconnectDatabase();
    await stopTestReplSet();
  });

  beforeEach(async () => {
    if (isDatabaseConnected()) {
      await clearTestDatabase();
    }
  });

  it('connects and disconnects cleanly using the replica-set URI', async () => {
    expect(isDatabaseConnected()).toBe(false);
    expect(getDatabaseStatus()).toBe('disconnected');

    await connectDatabase(replSetUri);

    expect(isDatabaseConnected()).toBe(true);
    expect(getDatabaseStatus()).toBe('connected');

    await disconnectDatabase();

    expect(isDatabaseConnected()).toBe(false);
    expect(getDatabaseStatus()).toBe('disconnected');
  });

  it('commits multi-operation transactions when all operations succeed', async () => {
    await connectDatabase(replSetUri);
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        await TestItem.create([{ label: 'tx-commit-1' }], { session });
        await TestItem.create([{ label: 'tx-commit-2' }], { session });
      });
    } finally {
      await session.endSession();
    }

    const items = await TestItem.find({}).lean();
    expect(items).toHaveLength(2);
  });

  it('rolls back all writes inside a transaction when an error occurs', async () => {
    await connectDatabase(replSetUri);
    const session = await mongoose.startSession();

    await expect(
      session.withTransaction(async () => {
        await TestItem.create([{ label: 'tx-rollback-before-error' }], { session });
        throw new Error('Simulated failure after first write');
      }),
    ).rejects.toThrow('Simulated failure after first write');

    await session.endSession();

    const items = await TestItem.find({ label: 'tx-rollback-before-error' }).lean();
    expect(items).toHaveLength(0);
  });
});
