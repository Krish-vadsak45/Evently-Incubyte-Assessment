import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { Event } from '../../src/models/Event.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Event Model (Database Persistence & Indexes)', () => {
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

  it('enforces unique eventCode across case variants', async () => {
    const baseEvent = {
      eventCode: 'evt-conf-2027',
      name: 'TypeScript Craft Summit',
      description: 'Annual software craftsmanship and testing conference.',
      venue: 'NIMHANS Convention Centre',
      category: 'conference' as const,
      dateTime: new Date('2027-08-20T04:30:00.000Z'),
      ticketPricePaise: 250000,
      seatsAvailable: 100,
    };

    await Event.create(baseEvent);

    await expect(
      Event.create({ ...baseEvent, eventCode: 'EVT-CONF-2027', name: 'Duplicate Event' }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it('creates supporting indexes for lookups, filters, and allowlisted sort orders', async () => {
    const indexes = await Event.collection.indexes();
    const indexKeys = indexes.map((idx) => Object.keys(idx.key).join(','));

    expect(indexKeys).toContain('eventCode');
    expect(indexKeys).toContain('dateTime,_id');
    expect(indexKeys).toContain('category,dateTime');
    expect(indexKeys).toContain('ticketPricePaise,dateTime');
    expect(indexKeys).toContain('ticketPricePaise,_id');
    expect(indexKeys).toContain('name,_id');
    expect(indexKeys).toContain('createdAt,_id');
  });
});
