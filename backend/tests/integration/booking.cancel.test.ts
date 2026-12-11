import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { parseEnv } from '../../src/config/env.js';
import { Booking } from '../../src/models/Booking.js';
import { Event } from '../../src/models/Event.js';
import { User } from '../../src/models/User.js';
import { signAccessToken } from '../../src/utils/jwt.js';
import { hashPassword } from '../../src/utils/password.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Booking Cancellation & Concurrency Integration (POST /api/bookings/:id/cancel)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'booking-cancel-integration-secret-at-least-32-chars',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_ROUNDS: '4',
    CLIENT_URL: 'http://localhost:5173',
  });

  const app = createApp(testEnv);

  const futureDate = '2027-09-20T16:00:00.000Z';
  const pastDate = '2025-02-01T10:00:00.000Z';

  let userAToken = '';
  let userAId = '';
  let userBToken = '';
  let userBId = '';
  let userCToken = '';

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
    const passwordHash = await hashPassword('Password123', 4);
    const [userA, userB, userC] = await User.create([
      { name: 'User Alpha', email: 'alpha@evently.test', passwordHash, role: 'user' },
      { name: 'User Beta', email: 'beta@evently.test', passwordHash, role: 'user' },
      { name: 'User Gamma', email: 'gamma@evently.test', passwordHash, role: 'user' },
    ]);

    userAId = userA!._id.toString();
    userBId = userB!._id.toString();
    userAToken = signAccessToken({ sub: userAId, role: 'user' }, testEnv.jwtSecret, '1h');
    userBToken = signAccessToken({ sub: userBId, role: 'user' }, testEnv.jwtSecret, '1h');
    userCToken = signAccessToken(
      { sub: userC!._id.toString(), role: 'user' },
      testEnv.jwtSecret,
      '1h',
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function createUpcomingEventAndBook(token: string, tickets: number, seatsAvailable = 20) {
    const event = await Event.create({
      eventCode: `EVT-${new Types.ObjectId().toString().slice(-6).toUpperCase()}`,
      name: 'Cancellable Concert',
      description: 'Upcoming concert used for cancellation integration tests.',
      venue: 'Main Arena',
      category: 'concert',
      dateTime: new Date(futureDate),
      ticketPricePaise: 150000,
      seatsAvailable,
    });

    const bookRes = await request(app)
      .post(`/api/events/${event._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets });

    expect(bookRes.status).toBe(201);
    return {
      eventId: event._id.toString(),
      bookingId: bookRes.body.data.booking.id as string,
    };
  }

  it('cancels a confirmed booking (200), populates cancelledAt, restores exact seats, and persists DB state', async () => {
    const { eventId, bookingId } = await createUpcomingEventAndBook(userAToken, 3, 15);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ userId: userBId, tickets: 99, status: 'confirmed' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.success).toBe(true);
    expect(cancelRes.body.data.booking).toMatchObject({
      id: bookingId,
      userId: userAId,
      eventId,
      tickets: 3,
      status: 'cancelled',
    });
    expect(typeof cancelRes.body.data.booking.cancelledAt).toBe('string');
    expect(cancelRes.body.data.event).toMatchObject({
      id: eventId,
      seatsAvailable: 15,
    });

    const dbBooking = await Booking.findById(bookingId);
    const dbEvent = await Event.findById(eventId);
    expect(dbBooking?.status).toBe('cancelled');
    expect(dbBooking?.cancelledAt).toBeInstanceOf(Date);
    expect(dbEvent?.seatsAvailable).toBe(15);
  });

  it('returns 401 for unauthenticated requests and 400 for invalid booking IDs', async () => {
    const { bookingId } = await createUpcomingEventAndBook(userAToken, 2, 10);

    const unauth = await request(app).post(`/api/bookings/${bookingId}/cancel`);
    expect(unauth.status).toBe(401);

    const badToken = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);

    const badId = await request(app)
      .post('/api/bookings/not-a-valid-object-id/cancel')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(badId.status).toBe(400);
  });

  it('returns 403 for non-owner, 404 for missing booking, and 409 for already-cancelled booking', async () => {
    const { eventId, bookingId } = await createUpcomingEventAndBook(userAToken, 2, 10);

    const nonOwner = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(nonOwner.status).toBe(403);
    expect(nonOwner.body.error.code).toBe('FORBIDDEN');

    const stillConfirmed = await Booking.findById(bookingId);
    expect(stillConfirmed?.status).toBe('confirmed');

    const missing = await request(app)
      .post(`/api/bookings/${new Types.ObjectId().toString()}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(missing.status).toBe(404);

    const firstCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(firstCancel.status).toBe(200);

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(secondCancel.status).toBe(409);
    expect(secondCancel.body.error.code).toBe('CONFLICT');

    const dbEvent = await Event.findById(eventId);
    expect(dbEvent?.seatsAvailable).toBe(10);
  });

  it('returns 400 when associated event has started or is at exact start-time boundary', async () => {
    const startedEvent = await Event.create({
      eventCode: 'EVT-STARTED-1',
      name: 'Already Started Event',
      description: 'Event already in the past.',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: new Date(pastDate),
      ticketPricePaise: 50000,
      seatsAvailable: 10,
    });
    const startedBooking = await Booking.create({
      userId: new Types.ObjectId(userAId),
      eventId: startedEvent._id,
      tickets: 2,
      ticketPriceAtBookingPaise: 50000,
      totalPricePaise: 100000,
      status: 'confirmed',
    });

    const pastRes = await request(app)
      .post(`/api/bookings/${startedBooking._id.toString()}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(pastRes.status).toBe(400);

    const dbPastBooking = await Booking.findById(startedBooking._id);
    const dbPastEvent = await Event.findById(startedEvent._id);
    expect(dbPastBooking?.status).toBe('confirmed');
    expect(dbPastEvent?.seatsAvailable).toBe(10);

    // Exact start-time boundary (event.dateTime === now)
    const boundaryTime = new Date('2027-05-01T12:00:00.000Z');
    const boundaryEvent = await Event.create({
      eventCode: 'EVT-BOUNDARY-1',
      name: 'Boundary Event',
      description: 'Event starting at exact current timestamp.',
      venue: 'Hall B',
      category: 'conference',
      dateTime: boundaryTime,
      ticketPricePaise: 80000,
      seatsAvailable: 15,
    });
    const boundaryBooking = await Booking.create({
      userId: new Types.ObjectId(userAId),
      eventId: boundaryEvent._id,
      tickets: 3,
      ticketPriceAtBookingPaise: 80000,
      totalPricePaise: 240000,
      status: 'confirmed',
    });

    vi.useFakeTimers({ toFake: ['Date'], now: boundaryTime });
    const boundaryToken = signAccessToken({ sub: userAId, role: 'user' }, testEnv.jwtSecret, '1h');

    const boundaryRes = await request(app)
      .post(`/api/bookings/${boundaryBooking._id.toString()}/cancel`)
      .set('Authorization', `Bearer ${boundaryToken}`);
    expect(boundaryRes.status).toBe(400);

    vi.useRealTimers();

    const dbBoundaryBooking = await Booking.findById(boundaryBooking._id);
    const dbBoundaryEvent = await Event.findById(boundaryEvent._id);
    expect(dbBoundaryBooking?.status).toBe('confirmed');
    expect(dbBoundaryEvent?.seatsAvailable).toBe(15);
  });

  it('returns 404 and rolls back booking transition when associated event is missing', async () => {
    const { eventId, bookingId } = await createUpcomingEventAndBook(userAToken, 2, 10);
    await Event.findByIdAndDelete(eventId);

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Event not found');

    const dbBooking = await Booking.findById(bookingId);
    expect(dbBooking?.status).toBe('confirmed');
    expect(dbBooking?.cancelledAt).toBeNull();
  });

  it('delegates unexpected database failures to centralized errorHandler (500)', async () => {
    const { eventId, bookingId } = await createUpcomingEventAndBook(userAToken, 2, 10);

    vi.spyOn(Booking, 'findOneAndUpdate').mockRejectedValueOnce(
      new Error('Simulated unexpected DB failure'),
    );

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userAToken}`);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });

    const dbBooking = await Booking.findById(bookingId);
    const dbEvent = await Event.findById(eventId);
    expect(dbBooking?.status).toBe('confirmed');
    expect(dbEvent?.seatsAvailable).toBe(8);
  });

  it('Concurrency A: simultaneous cancellations of the same booking -> 1x 200, rest 409, seats restored once', async () => {
    const { eventId, bookingId } = await createUpcomingEventAndBook(userAToken, 4, 10);

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userAToken}`),
      ),
    );

    const okCount = responses.filter((r) => r.status === 200).length;
    const conflictCount = responses.filter((r) => r.status === 409).length;
    expect(okCount).toBe(1);
    expect(conflictCount).toBe(4);
    expect(okCount + conflictCount).toBe(5);

    const dbBooking = await Booking.findById(bookingId);
    const dbEvent = await Event.findById(eventId);
    expect(dbBooking?.status).toBe('cancelled');
    expect(dbEvent?.seatsAvailable).toBe(10);
  });

  it('Concurrency B: simultaneous cancellations of distinct bookings for same event -> all succeed and restore exact sum', async () => {
    const event = await Event.create({
      eventCode: 'EVT-MULTI-CANCEL',
      name: 'Multi Booking Event',
      description: 'Tests concurrent cancellations across multiple bookings.',
      venue: 'Grand Hall',
      category: 'conference',
      dateTime: new Date(futureDate),
      ticketPricePaise: 100000,
      seatsAvailable: 20,
    });
    const eventId = event._id.toString();

    const [bookA, bookB, bookC] = await Promise.all([
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ tickets: 3 }),
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userCToken}`)
        .send({ tickets: 4 }),
    ]);

    expect([bookA.status, bookB.status, bookC.status]).toEqual([201, 201, 201]);
    expect((await Event.findById(eventId))?.seatsAvailable).toBe(11);

    const cancelResponses = await Promise.all([
      request(app)
        .post(`/api/bookings/${bookA.body.data.booking.id as string}/cancel`)
        .set('Authorization', `Bearer ${userAToken}`),
      request(app)
        .post(`/api/bookings/${bookB.body.data.booking.id as string}/cancel`)
        .set('Authorization', `Bearer ${userBToken}`),
      request(app)
        .post(`/api/bookings/${bookC.body.data.booking.id as string}/cancel`)
        .set('Authorization', `Bearer ${userCToken}`),
    ]);

    expect(cancelResponses.map((r) => r.status)).toEqual([200, 200, 200]);

    const dbEvent = await Event.findById(eventId);
    expect(dbEvent?.seatsAvailable).toBe(20);

    const cancelledCount = await Booking.countDocuments({ eventId, status: 'cancelled' });
    expect(cancelledCount).toBe(3);
  });
});
