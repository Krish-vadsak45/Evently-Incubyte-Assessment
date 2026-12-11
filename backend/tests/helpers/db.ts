import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let replSet: MongoMemoryReplSet | null = null;

/**
 * Starts a single-node WiredTiger replica set in memory for tests
 * that require MongoDB ACID transactions and concurrency guarantees.
 */
export async function startTestReplSet(): Promise<string> {
  if (!replSet) {
    replSet = await MongoMemoryReplSet.create({
      replSet: {
        count: 1,
        storageEngine: 'wiredTiger',
      },
    });
  }
  return replSet.getUri('evently_test');
}

/**
 * Removes all documents from every collection while preserving indexes.
 */
export async function clearTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 1) {
    return;
  }
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

/**
 * Stops the in-memory replica set cleanly after test suites finish.
 */
export async function stopTestReplSet(): Promise<void> {
  if (replSet) {
    await replSet.stop();
    replSet = null;
  }
}
