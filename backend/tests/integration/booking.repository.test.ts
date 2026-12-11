import { Types } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { MongooseTransactionRunner } from '../../src/config/transaction.js';
import { Booking } from '../../src/models/Booking.js';
import { Event } from '../../src/models/Event.js';
import { User } from '../../src/models/User.js';
import { MongooseBookingRepository } from '../../src/repositories/booking.repository.js';
import { MongooseEventRepository } from '../../src/repositories/event.repository.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Booking & Event Repository Integration (MongoMemoryReplSet)', () => {
  const eventRepo = new MongooseEventRepository();
  const bookingRepo = new MongooseBookingRepository();
  const txRunner = new MongooseTransactionRunner();

  const futureDate = new Date('2027-08-20T14:00:00.000Z');
  const pastDate = new Date('2025-01-01T10:00:00.000Z');
  const now = new Date('2027-01-10T10:00:00.000Z');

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

  it('atomically reserves seats for upcoming events and rejects insufficient, past, or missing events', async () => {
    const upcoming = await Event.create({
      eventCode: 'EVT-REPO-1',
      name: 'Upcoming Summit',
      description: 'Future technology summit event.',
      venue: 'Bengaluru Palace',
      category: 'conference',
      dateTime: futureDate,
      ticketPricePaise: 150000,
      seatsAvailable: 5,
    });

    const past = await Event.create({
      eventCode: 'EVT-REPO-PAST',
      name: 'Past Summit',
      description: 'Expired event in the past.',
      venue: 'Old Venue',
      category: 'conference',
      dateTime: pastDate,
      ticketPricePaise: 100000,
      seatsAvailable: 50,
    });

    // Successful reservation
    const reserved = await eventRepo.reserveSeats(upcoming._id.toString(), 4, now);
    expect(reserved).not.toBeNull();
    expect(reserved?.seatsAvailable).toBe(1);

    // Insufficient seats (only 1 remaining, requesting 2)
    const insufficient = await eventRepo.reserveSeats(upcoming._id.toString(), 2, now);
    expect(insufficient).toBeNull();

    // Past event rejected
    const pastResult = await eventRepo.reserveSeats(past._id.toString(), 1, now);
    expect(pastResult).toBeNull();

    // Nonexistent event rejected
    const missingResult = await eventRepo.reserveSeats(new Types.ObjectId().toString(), 1, now);
    expect(missingResult).toBeNull();

    const dbEvent = await Event.findById(upcoming._id);
    expect(dbEvent?.seatsAvailable).toBe(1);
  });

  it('rolls back seat decrement if booking insertion fails mid-transaction', async () => {
    const user = await User.create({
      name: 'Rollback Tester',
      email: 'rollback@example.com',
      passwordHash: '$2b$04$hashvalue',
    });
    const event = await Event.create({
      eventCode: 'EVT-TX-ROLLBACK',
      name: 'Transaction Test Event',
      description: 'Testing rollback behavior on failed booking write.',
      venue: 'Main Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPricePaise: 200000,
      seatsAvailable: 10,
    });

    await expect(
      txRunner.runInTransaction(async (session) => {
        const reserved = await eventRepo.reserveSeats(event._id.toString(), 3, now, session);
        expect(reserved?.seatsAvailable).toBe(7);

        // Force invalid booking insert (tickets: 0 violates schema) inside same session
        await bookingRepo.createBooking(
          {
            userId: user._id.toString(),
            eventId: event._id.toString(),
            tickets: 0,
            ticketPriceAtBookingPaise: 200000,
            totalPricePaise: 0,
            bookingDate: now,
            status: 'confirmed',
          },
          session,
        );
      }),
    ).rejects.toThrow();

    const refreshedEvent = await Event.findById(event._id);
    expect(refreshedEvent?.seatsAvailable).toBe(10);
    const bookingCount = await Booking.countDocuments({});
    expect(bookingCount).toBe(0);
  });

  it('creates bookings in session and retrieves paginated, filtered, event-populated history per user', async () => {
    const userA = await User.create({
      name: 'User A',
      email: 'usera@example.com',
      passwordHash: '$2b$04$hashA',
    });
    const userB = await User.create({
      name: 'User B',
      email: 'userb@example.com',
      passwordHash: '$2b$04$hashB',
    });

    const event = await Event.create({
      eventCode: 'EVT-HIST-1',
      name: 'History Concert',
      description: 'Concert used for booking history repository tests.',
      venue: 'Music Academy',
      category: 'concert',
      dateTime: futureDate,
      ticketPricePaise: 125050,
      seatsAvailable: 20,
    });

    await txRunner.runInTransaction(async (session) => {
      await bookingRepo.createBooking(
        {
          userId: userA._id.toString(),
          eventId: event._id.toString(),
          tickets: 2,
          ticketPriceAtBookingPaise: 125050,
          totalPricePaise: 250100,
          bookingDate: new Date('2027-01-01T10:00:00.000Z'),
          status: 'confirmed',
        },
        session,
      );
      await bookingRepo.createBooking(
        {
          userId: userA._id.toString(),
          eventId: event._id.toString(),
          tickets: 1,
          ticketPriceAtBookingPaise: 125050,
          totalPricePaise: 125050,
          bookingDate: new Date('2027-01-02T10:00:00.000Z'),
          status: 'cancelled',
        },
        session,
      );
      await bookingRepo.createBooking(
        {
          userId: userB._id.toString(),
          eventId: event._id.toString(),
          tickets: 4,
          ticketPriceAtBookingPaise: 125050,
          totalPricePaise: 500200,
          bookingDate: new Date('2027-01-03T10:00:00.000Z'),
          status: 'confirmed',
        },
        session,
      );
    });

    const userAAll = await bookingRepo.findByUserId(userA._id.toString(), {
      page: 1,
      limit: 1,
      sortBy: 'bookingDate',
      sortOrder: 'desc',
    });

    expect(userAAll.totalItems).toBe(2);
    expect(userAAll.items).toHaveLength(1);
    expect(userAAll.items[0]?.status).toBe('cancelled');
    expect(userAAll.items[0]?.event).toEqual({
      id: event._id.toString(),
      eventCode: 'EVT-HIST-1',
      name: 'History Concert',
      venue: 'Music Academy',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 1250.5,
      ticketPricePaise: 125050,
      seatsAvailable: 20,
    });

    const userAConfirmed = await bookingRepo.findByUserId(userA._id.toString(), {
      page: 1,
      limit: 10,
      sortBy: 'bookingDate',
      sortOrder: 'desc',
      status: 'confirmed',
    });

    expect(userAConfirmed.totalItems).toBe(1);
    expect(userAConfirmed.items[0]?.totalPrice).toBe(2501);
    expect(userAConfirmed.items[0]?.userId).toBe(userA._id.toString());
  });
});
