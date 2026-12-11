import mongoose from 'mongoose';

export type TransactionSession = unknown;

export interface ITransactionRunner {
  runInTransaction<T>(work: (session: TransactionSession) => Promise<T>): Promise<T>;
}

/**
 * Executes multi-document database work inside a MongoDB replica-set ACID transaction.
 * Because MongoDB may retry the callback on transient write conflicts, callbacks must
 * remain idempotent and free of external side effects.
 */
export class MongooseTransactionRunner implements ITransactionRunner {
  async runInTransaction<T>(work: (session: TransactionSession) => Promise<T>): Promise<T> {
    const session = await mongoose.startSession();
    try {
      let result!: T;
      await session.withTransaction(async () => {
        result = await work(session);
      });
      return result;
    } finally {
      await session.endSession();
    }
  }
}
