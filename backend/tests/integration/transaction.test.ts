import mongoose, { ClientSession, Model, Schema } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import {
  ITransactionRunner,
  MongooseTransactionRunner,
} from '../../src/config/transaction.js';
import { ConflictError } from '../../src/errors/AppError.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

interface TxRecordDoc {
  label: string;
}

const txRecordSchema = new Schema<TxRecordDoc>({
  label: { type: String, required: true },
});

const TxRecord: Model<TxRecordDoc> =
  (mongoose.models.TxRecord as Model<TxRecordDoc> | undefined) ??
  mongoose.model<TxRecordDoc>('TxRecord', txRecordSchema);

describe('MongooseTransactionRunner (Integration)', () => {
  const runner: ITransactionRunner = new MongooseTransactionRunner();

  beforeAll(async () => {
    const uri = await startTestReplSet();
    await connectDatabase(uri);
  });

  afterAll(async () => {
    await disconnectDatabase();
    await stopTestReplSet();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    vi.restoreAllMocks();
  });

  it('commits database changes, returns typed result, and ends session cleanly', async () => {
    let capturedSession: ClientSession | undefined;
    let endSpy: ReturnType<typeof vi.spyOn> | undefined;
    const originalStartSession = mongoose.startSession.bind(mongoose);

    vi.spyOn(mongoose, 'startSession').mockImplementationOnce(async () => {
      const session = await originalStartSession();
      capturedSession = session;
      endSpy = vi.spyOn(session, 'endSession');
      return session;
    });

    const result = await runner.runInTransaction<{ count: number }>(async (session) => {
      await TxRecord.create([{ label: 'tx-1' }], { session: session as ClientSession });
      await TxRecord.create([{ label: 'tx-2' }], { session: session as ClientSession });
      return { count: 2 };
    });

    expect(result).toEqual({ count: 2 });
    expect(capturedSession).toBeDefined();
    expect(endSpy).toHaveBeenCalledTimes(1);

    const persisted = await TxRecord.find({}).lean();
    expect(persisted).toHaveLength(2);
  });

  it('rolls back changes, propagates error, and ends session when callback throws', async () => {
    const originalStartSession = mongoose.startSession.bind(mongoose);
    let endSpy: ReturnType<typeof vi.spyOn> | undefined;

    vi.spyOn(mongoose, 'startSession').mockImplementationOnce(async () => {
      const session = await originalStartSession();
      endSpy = vi.spyOn(session, 'endSession');
      return session;
    });

    await expect(
      runner.runInTransaction(async (session) => {
        await TxRecord.create([{ label: 'should-rollback' }], {
          session: session as ClientSession,
        });
        throw new ConflictError('Simulated booking conflict');
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    expect(endSpy).toHaveBeenCalledTimes(1);
    const persisted = await TxRecord.find({ label: 'should-rollback' }).lean();
    expect(persisted).toHaveLength(0);
  });
});
