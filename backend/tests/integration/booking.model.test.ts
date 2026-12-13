import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { Booking } from '../../src/models/Booking.js';
import { Event } from '../../src/models/Event.js';
import { User } from '../../src/models/User.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Booking Model (Database Persistence, Relations & Indexes)', () => {
  beforeAll(async () => {
    const uri = await startTestReplSet();
    await connectDatabase(uri);
    await Promise.all([User.syncIndexes(), Event.syncIndexes(), Booking.syncIndexes()]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    await stopTestReplSet();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  it('persists booking linked to User and Event and populates event details', async () => {
    const user = await User.create({
      name: 'Rohan Verma',
      email: 'rohan@example.com',
      passwordHash: '$2b$12$hash',
    });

    const event = await Event.create({
      eventCode: 'EVT-BOOK-001',
      name: 'Mumbai Jazz Evening',
      description: 'Live jazz quartet performance at NCPA.',
      venue: 'NCPA Tata Theatre, Mumbai',
      category: 'concert',
      dateTime: new Date('2027-09-10T14:00:00.000Z'),
      ticketPricePaise: 125000,
      seatsAvailable: 120,
    });

    const booking = await Booking.create({
      userId: user._id,
      eventId: event._id,
      tickets: 2,
      ticketPriceAtBookingPaise: 125000,
      totalPricePaise: 250000,
    });

    const loaded = await Booking.findById(booking._id).populate('eventId');
    expect(loaded).not.toBeNull();
    expect(loaded?.status).toBe('confirmed');
    expect(loaded?.totalPricePaise).toBe(250000);
  });

  it('creates indexes for user booking history and event booking queries without redundant _id-prefixed index', async () => {
    const indexes = await Booking.collection.indexes();
    const indexKeys = indexes.map((idx) => Object.keys(idx.key).join(','));

    expect(indexKeys).toContain('userId,bookingDate,_id');
    expect(indexKeys).toContain('userId,createdAt,_id');
    expect(indexKeys).toContain('userId,totalPricePaise,_id');
    expect(indexKeys).toContain('eventId,status');
    expect(indexKeys).not.toContain('_id,userId,status');
  });
});
