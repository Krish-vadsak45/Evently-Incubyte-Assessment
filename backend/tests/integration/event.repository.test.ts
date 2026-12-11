import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { ConflictError } from '../../src/errors/AppError.js';
import { Event } from '../../src/models/Event.js';
import { MongooseEventRepository } from '../../src/repositories/event.repository.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Event Repository E11000 Integration (MongoMemoryReplSet)', () => {
  const eventRepo = new MongooseEventRepository();
  const futureDate = new Date('2027-09-15T18:00:00.000Z');

  beforeAll(async () => {
    const uri = await startTestReplSet();
    await connectDatabase(uri);
    await Event.syncIndexes();
  });

  afterAll(async () => {
    await disconnectDatabase();
    await stopTestReplSet();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  it('Test A1: maps real MongoDB E11000 duplicate-key error on create() to ConflictError (409 / CONFLICT)', async () => {
    const baseInput = {
      eventCode: 'EVT-DUP-CREATE',
      name: 'Original Event',
      description: 'An upcoming event with a unique event code.',
      venue: 'Bengaluru Convention Center',
      category: 'conference' as const,
      dateTime: futureDate,
      ticketPricePaise: 125000,
      seatsAvailable: 100,
    };

    const created = await eventRepo.create(baseInput);
    expect(created.eventCode).toBe('EVT-DUP-CREATE');

    let caughtError: unknown;
    try {
      await eventRepo.create({
        ...baseInput,
        name: 'Duplicate Code Event',
      });
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeInstanceOf(ConflictError);
    expect((caughtError as ConflictError).statusCode).toBe(409);
    expect((caughtError as ConflictError).code).toBe('CONFLICT');
    expect((caughtError as ConflictError).message).toBe(
      'An event with this eventCode already exists',
    );
  });

  it('Test A2: maps real MongoDB E11000 duplicate-key error on updateById() to ConflictError and preserves original codes', async () => {
    const eventA = await eventRepo.create({
      eventCode: 'EVT-DUP-A',
      name: 'Event Alpha',
      description: 'First event for duplicate update test.',
      venue: 'Mumbai Hall',
      category: 'concert' as const,
      dateTime: futureDate,
      ticketPricePaise: 80000,
      seatsAvailable: 50,
    });

    const eventB = await eventRepo.create({
      eventCode: 'EVT-DUP-B',
      name: 'Event Beta',
      description: 'Second event for duplicate update test.',
      venue: 'Delhi Arena',
      category: 'workshop' as const,
      dateTime: futureDate,
      ticketPricePaise: 60000,
      seatsAvailable: 40,
    });

    let caughtError: unknown;
    try {
      await eventRepo.updateById(eventB.id, { eventCode: eventA.eventCode });
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeInstanceOf(ConflictError);
    expect((caughtError as ConflictError).statusCode).toBe(409);
    expect((caughtError as ConflictError).code).toBe('CONFLICT');

    const persistedA = await eventRepo.findById(eventA.id);
    const persistedB = await eventRepo.findById(eventB.id);
    expect(persistedA?.eventCode).toBe('EVT-DUP-A');
    expect(persistedB?.eventCode).toBe('EVT-DUP-B');
  });
});
