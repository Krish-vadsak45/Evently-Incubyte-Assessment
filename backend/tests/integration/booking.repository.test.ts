import mongoose, { Types } from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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

  it('atomically cancels confirmed bookings only for matching owner and rejects already-cancelled or wrong user', async () => {
    const owner = await User.create({
      name: 'Owner User',
      email: 'owner@example.com',
      passwordHash: '$2b$04$hashOwner',
    });
    const otherUser = await User.create({
      name: 'Other User',
      email: 'other@example.com',
      passwordHash: '$2b$04$hashOther',
    });
    const event = await Event.create({
      eventCode: 'EVT-CANCEL-REPO',
      name: 'Cancellable Concert',
      description: 'Event for cancellation repository tests.',
      venue: 'Music Hall',
      category: 'concert',
      dateTime: futureDate,
      ticketPricePaise: 100000,
      seatsAvailable: 10,
    });

    const booking = await bookingRepo.createBooking({
      userId: owner._id.toString(),
      eventId: event._id.toString(),
      tickets: 3,
      ticketPriceAtBookingPaise: 100000,
      totalPricePaise: 300000,
      bookingDate: now,
      status: 'confirmed',
    });

    const fetched = await bookingRepo.findById(booking.id);
    expect(fetched?.id).toBe(booking.id);
    expect(await bookingRepo.findById(new Types.ObjectId().toString())).toBeNull();

    // Different user cannot cancel
    const wrongOwner = await bookingRepo.cancelConfirmedBooking(
      booking.id,
      otherUser._id.toString(),
      now,
    );
    expect(wrongOwner).toBeNull();

    // Matching owner transitions confirmed -> cancelled
    const cancelTime = new Date('2027-02-01T12:00:00.000Z');
    const cancelled = await bookingRepo.cancelConfirmedBooking(
      booking.id,
      owner._id.toString(),
      cancelTime,
    );
    expect(cancelled).not.toBeNull();
    expect(cancelled?.status).toBe('cancelled');
    expect(cancelled?.cancelledAt).toEqual(cancelTime);

    // Already-cancelled booking cannot be cancelled again
    const secondCancel = await bookingRepo.cancelConfirmedBooking(
      booking.id,
      owner._id.toString(),
      new Date('2027-02-02T12:00:00.000Z'),
    );
    expect(secondCancel).toBeNull();

    const persisted = await Booking.findById(booking.id);
    expect(persisted?.cancelledAt).toEqual(cancelTime);
  });

  it('atomically restores seats only for events with dateTime strictly after minDateTimeExclusive', async () => {
    const exactBoundaryDate = new Date('2027-05-01T10:00:00.000Z');
    const futureEvent = await Event.create({
      eventCode: 'EVT-RESTORE-OK',
      name: 'Future Show',
      description: 'Event eligible for seat restoration.',
      venue: 'Main Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPricePaise: 100000,
      seatsAvailable: 12,
    });
    const boundaryEvent = await Event.create({
      eventCode: 'EVT-RESTORE-EQ',
      name: 'Boundary Show',
      description: 'Event starting exactly at minDateTimeExclusive.',
      venue: 'Hall B',
      category: 'theatre',
      dateTime: exactBoundaryDate,
      ticketPricePaise: 50000,
      seatsAvailable: 5,
    });
    const pastEvent = await Event.create({
      eventCode: 'EVT-RESTORE-PAST',
      name: 'Started Show',
      description: 'Event already started.',
      venue: 'Hall C',
      category: 'sports',
      dateTime: pastDate,
      ticketPricePaise: 50000,
      seatsAvailable: 5,
    });

    const restored = await eventRepo.restoreSeats(futureEvent._id.toString(), 4, now);
    expect(restored?.seatsAvailable).toBe(16);

    // Equal timestamp rejected
    expect(
      await eventRepo.restoreSeats(boundaryEvent._id.toString(), 2, exactBoundaryDate),
    ).toBeNull();

    // Earlier timestamp rejected
    expect(await eventRepo.restoreSeats(pastEvent._id.toString(), 2, now)).toBeNull();

    // Missing event returns null
    expect(await eventRepo.restoreSeats(new Types.ObjectId().toString(), 2, now)).toBeNull();

    const boundaryDb = await Event.findById(boundaryEvent._id);
    const pastDb = await Event.findById(pastEvent._id);
    expect(boundaryDb?.seatsAvailable).toBe(5);
    expect(pastDb?.seatsAvailable).toBe(5);
  });

  it('rolls back booking cancellation if seat restoration fails inside transaction and ends session', async () => {
    const owner = await User.create({
      name: 'Tx Owner',
      email: 'txowner@example.com',
      passwordHash: '$2b$04$hashTx',
    });
    const event = await Event.create({
      eventCode: 'EVT-CANCEL-ROLLBACK',
      name: 'Rollback Concert',
      description: 'Verifies transaction rollback when seat restoration fails.',
      venue: 'Main Auditorium',
      category: 'concert',
      dateTime: futureDate,
      ticketPricePaise: 100000,
      seatsAvailable: 8,
    });
    const booking = await bookingRepo.createBooking({
      userId: owner._id.toString(),
      eventId: event._id.toString(),
      tickets: 2,
      ticketPriceAtBookingPaise: 100000,
      totalPricePaise: 200000,
      bookingDate: now,
      status: 'confirmed',
    });

    const originalStartSession = mongoose.startSession.bind(mongoose);
    let endSpy: ReturnType<typeof vi.spyOn> | undefined;
    vi.spyOn(mongoose, 'startSession').mockImplementationOnce(async () => {
      const session = await originalStartSession();
      endSpy = vi.spyOn(session, 'endSession');
      return session;
    });

    await expect(
      txRunner.runInTransaction(async (session) => {
        const cancelled = await bookingRepo.cancelConfirmedBooking(
          booking.id,
          owner._id.toString(),
          now,
          session,
        );
        expect(cancelled?.status).toBe('cancelled');

        // Simulate failure during event seat restoration after booking status update
        const restored = await eventRepo.restoreSeats(
          event._id.toString(),
          cancelled!.tickets,
          new Date('2028-01-01T00:00:00.000Z'),
          session,
        );
        if (!restored) {
          throw new Error('Seat restoration failed after event start');
        }
      }),
    ).rejects.toThrow('Seat restoration failed after event start');

    expect(endSpy).toHaveBeenCalledTimes(1);

    const persistedBooking = await Booking.findById(booking.id);
    const persistedEvent = await Event.findById(event._id);
    expect(persistedBooking?.status).toBe('confirmed');
    expect(persistedBooking?.cancelledAt).toBeNull();
    expect(persistedEvent?.seatsAvailable).toBe(8);
  });

  it('atomically increments seats via addSeats, preserves other fields, handles concurrent increments, and returns null for missing events', async () => {
    const event = await Event.create({
      eventCode: 'EVT-ADD-SEATS',
      name: 'Expandable Concert',
      description: 'Tests atomic addSeats repository method.',
      venue: 'Main Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPricePaise: 175000,
      seatsAvailable: 10,
    });

    const singleUpdate = await eventRepo.addSeats(event._id.toString(), 25);
    expect(singleUpdate).not.toBeNull();
    expect(singleUpdate?.seatsAvailable).toBe(35);
    expect(singleUpdate?.eventCode).toBe('EVT-ADD-SEATS');
    expect(singleUpdate?.ticketPricePaise).toBe(175000);

    // Concurrent increments must preserve exact cumulative sum
    const concurrentResults = await Promise.all([
      eventRepo.addSeats(event._id.toString(), 10),
      eventRepo.addSeats(event._id.toString(), 15),
      eventRepo.addSeats(event._id.toString(), 20),
    ]);
    expect(concurrentResults.every((r) => r !== null)).toBe(true);

    const finalDoc = await Event.findById(event._id);
    expect(finalDoc?.seatsAvailable).toBe(80);
    expect(finalDoc?.name).toBe('Expandable Concert');
    expect(finalDoc?.venue).toBe('Main Arena');
    expect(finalDoc?.ticketPricePaise).toBe(175000);

    // Missing event returns null
    const missing = await eventRepo.addSeats(new Types.ObjectId().toString(), 10);
    expect(missing).toBeNull();
  });
});
