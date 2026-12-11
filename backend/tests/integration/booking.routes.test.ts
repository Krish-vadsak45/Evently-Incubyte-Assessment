import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { parseEnv } from '../../src/config/env.js';
import { Booking } from '../../src/models/Booking.js';
import { Event } from '../../src/models/Event.js';
import { User } from '../../src/models/User.js';
import { signAccessToken } from '../../src/utils/jwt.js';
import { hashPassword } from '../../src/utils/password.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Booking Routes & Concurrency Integration', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'booking-routes-integration-secret-at-least-32-chars',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_ROUNDS: '4',
    CLIENT_URL: 'http://localhost:5173',
  });

  const app = createApp(testEnv);

  const futureDate1 = '2027-09-15T14:00:00.000Z';
  const futureDate2 = '2027-10-20T18:00:00.000Z';
  const pastDate = '2025-01-10T10:00:00.000Z';

  let adminToken = '';
  let userAToken = '';
  let userAId = '';
  let userBToken = '';
  let userBId = '';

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
    const [admin, userA, userB] = await User.create([
      { name: 'Admin User', email: 'admin@evently.test', passwordHash, role: 'admin' },
      { name: 'User Alpha', email: 'alpha@evently.test', passwordHash, role: 'user' },
      { name: 'User Beta', email: 'beta@evently.test', passwordHash, role: 'user' },
    ]);

    userAId = userA!._id.toString();
    userBId = userB!._id.toString();
    adminToken = signAccessToken(
      { sub: admin!._id.toString(), role: 'admin' },
      testEnv.jwtSecret,
      '1h',
    );
    userAToken = signAccessToken({ sub: userAId, role: 'user' }, testEnv.jwtSecret, '1h');
    userBToken = signAccessToken({ sub: userBId, role: 'user' }, testEnv.jwtSecret, '1h');
  });

  describe('POST /api/events/:id/book', () => {
    it('creates a confirmed booking (201), decrements seats, and strips untrusted client fields', async () => {
      const event = await Event.create({
        eventCode: 'EVT-BOOK-LIVE',
        name: 'Indie Night Live',
        description: 'Live indie music festival in Bengaluru.',
        venue: 'Phoenix Marketcity',
        category: 'concert',
        dateTime: new Date(futureDate1),
        ticketPricePaise: 1999,
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          tickets: 3,
          userId: userBId,
          status: 'cancelled',
          ticketPrice: 1,
          totalPrice: 1,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.booking).toMatchObject({
        userId: userAId,
        eventId: event._id.toString(),
        tickets: 3,
        ticketPriceAtBooking: 19.99,
        ticketPriceAtBookingPaise: 1999,
        totalPrice: 59.97,
        totalPricePaise: 5997,
        status: 'confirmed',
      });
      expect(res.body.data.event).toMatchObject({
        id: event._id.toString(),
        eventCode: 'EVT-BOOK-LIVE',
        seatsAvailable: 7,
      });

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent?.seatsAvailable).toBe(7);
    });

    it('rejects unauthenticated requests (401), invalid IDs (400), and invalid ticket quantities (400)', async () => {
      const event = await Event.create({
        eventCode: 'EVT-VAL-1',
        name: 'Validation Concert',
        description: 'Testing booking validation boundaries.',
        venue: 'City Hall',
        category: 'concert',
        dateTime: new Date(futureDate1),
        ticketPricePaise: 50000,
        seatsAvailable: 10,
      });

      const unauth = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .send({ tickets: 1 });
      expect(unauth.status).toBe(401);

      const badId = await request(app)
        .post('/api/events/invalid-id/book')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 1 });
      expect(badId.status).toBe(400);

      for (const invalidQty of [0, -2, 1.5, '2', null]) {
        const res = await request(app)
          .post(`/api/events/${event._id.toString()}/book`)
          .set('Authorization', `Bearer ${userAToken}`)
          .send({ tickets: invalidQty });
        expect(res.status).toBe(400);
      }

      const unchanged = await Event.findById(event._id);
      expect(unchanged?.seatsAvailable).toBe(10);
    });

    it('returns 404 for missing events, 400 for past events, and 409 for insufficient seats', async () => {
      const pastEvent = await Event.create({
        eventCode: 'EVT-PAST-BOOK',
        name: 'Expired Concert',
        description: 'Event already in the past.',
        venue: 'Old Hall',
        category: 'concert',
        dateTime: new Date(pastDate),
        ticketPricePaise: 50000,
        seatsAvailable: 50,
      });

      const limitedEvent = await Event.create({
        eventCode: 'EVT-LOW-SEATS',
        name: 'Intimate Acoustic Set',
        description: 'Small venue with limited capacity.',
        venue: 'Studio 1',
        category: 'concert',
        dateTime: new Date(futureDate1),
        ticketPricePaise: 100000,
        seatsAvailable: 2,
      });

      const missingRes = await request(app)
        .post(`/api/events/${new Types.ObjectId().toString()}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 1 });
      expect(missingRes.status).toBe(404);

      const pastRes = await request(app)
        .post(`/api/events/${pastEvent._id.toString()}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 1 });
      expect(pastRes.status).toBe(400);

      const insufficientRes = await request(app)
        .post(`/api/events/${limitedEvent._id.toString()}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 3 });
      expect(insufficientRes.status).toBe(409);
      expect(insufficientRes.body.error.code).toBe('CONFLICT');

      const stillTwo = await Event.findById(limitedEvent._id);
      expect(stillTwo?.seatsAvailable).toBe(2);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('requires authentication and returns only the logged-in user bookings with immutable price snapshots', async () => {
      const event1 = await Event.create({
        eventCode: 'EVT-ME-1',
        name: 'First Event',
        description: 'First bookable upcoming event.',
        venue: 'Hall A',
        category: 'conference',
        dateTime: new Date(futureDate1),
        ticketPricePaise: 100000,
        seatsAvailable: 30,
      });
      const event2 = await Event.create({
        eventCode: 'EVT-ME-2',
        name: 'Second Event',
        description: 'Second bookable upcoming event.',
        venue: 'Hall B',
        category: 'theatre',
        dateTime: new Date(futureDate2),
        ticketPricePaise: 50000,
        seatsAvailable: 30,
      });

      const unauth = await request(app).get('/api/bookings/me');
      expect(unauth.status).toBe(401);

      // User A books both events; User B books event1
      await request(app)
        .post(`/api/events/${event1._id.toString()}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });
      await request(app)
        .post(`/api/events/${event2._id.toString()}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 1 });
      await request(app)
        .post(`/api/events/${event1._id.toString()}/book`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ tickets: 4 });

      // Admin updates event1 price -> User A's snapshot must remain 1000 INR (2000 total)
      const updateRes = await request(app)
        .put(`/api/events/${event1._id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 2500 });
      expect(updateRes.status).toBe(200);

      // Insert a cancelled booking for User A to test status filtering
      await Booking.create({
        userId: new Types.ObjectId(userAId),
        eventId: event2._id,
        tickets: 1,
        ticketPriceAtBookingPaise: 50000,
        totalPricePaise: 50000,
        bookingDate: new Date('2026-12-01T00:00:00.000Z'),
        status: 'cancelled',
        cancelledAt: new Date(),
      });

      // Attempting to spoof userId query param must never expose User B's bookings
      const userAHistory = await request(app)
        .get(`/api/bookings/me?userId=${userBId}&status=confirmed&sortBy=totalPrice&sortOrder=asc&page=1&limit=1`)
        .set('Authorization', `Bearer ${userAToken}`);

      expect(userAHistory.status).toBe(200);
      expect(userAHistory.body.data.pagination).toEqual({
        page: 1,
        limit: 1,
        totalItems: 2,
        totalPages: 2,
        hasNextPage: true,
        hasPrevPage: false,
      });
      expect(userAHistory.body.data.bookings).toHaveLength(1);
      expect(userAHistory.body.data.bookings[0]).toMatchObject({
        userId: userAId,
        tickets: 1,
        totalPrice: 500,
        status: 'confirmed',
      });
      expect(userAHistory.body.data.bookings[0].event.eventCode).toBe('EVT-ME-2');

      const page2 = await request(app)
        .get('/api/bookings/me?status=confirmed&sortBy=totalPrice&sortOrder=asc&page=2&limit=1')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(page2.status).toBe(200);
      expect(page2.body.data.bookings[0]).toMatchObject({
        userId: userAId,
        tickets: 2,
        ticketPriceAtBooking: 1000,
        totalPrice: 2000,
      });
      expect(page2.body.data.bookings[0].event.eventCode).toBe('EVT-ME-1');
    });

    it('rejects malformed booking history query parameters with 400', async () => {
      const res = await request(app)
        .get('/api/bookings/me?status=pending')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(400);
    });
  });

  describe('Concurrent Booking Acceptance Tests (Promise.all on MongoMemoryReplSet)', () => {
    it('Scenario A: 1 seat left with 10 simultaneous users -> exactly 1 succeeds (201), 9 fail (409), 0 seats left', async () => {
      const event = await Event.create({
        eventCode: 'EVT-RACE-10',
        name: 'Last Seat Show',
        description: 'Concurrency stress test with a single seat.',
        venue: 'Main Stage',
        category: 'concert',
        dateTime: new Date(futureDate1),
        ticketPricePaise: 150000,
        seatsAvailable: 1,
      });

      const passwordHash = await hashPassword('Password123', 4);
      const users = await User.create(
        Array.from({ length: 10 }, (_, idx) => ({
          name: `Racer ${idx + 1}`,
          email: `racer${idx + 1}@evently.test`,
          passwordHash,
          role: 'user' as const,
        })),
      );
      const tokens = users.map((u) =>
        signAccessToken({ sub: u._id.toString(), role: 'user' }, testEnv.jwtSecret, '1h'),
      );

      const responses = await Promise.all(
        tokens.map((token) =>
          request(app)
            .post(`/api/events/${event._id.toString()}/book`)
            .set('Authorization', `Bearer ${token}`)
            .send({ tickets: 1 }),
        ),
      );

      const createdCount = responses.filter((r) => r.status === 201).length;
      const conflictCount = responses.filter((r) => r.status === 409).length;

      expect(createdCount).toBe(1);
      expect(conflictCount).toBe(9);
      expect(createdCount + conflictCount).toBe(10);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent?.seatsAvailable).toBe(0);

      const confirmedBookings = await Booking.find({ eventId: event._id, status: 'confirmed' });
      expect(confirmedBookings).toHaveLength(1);
      expect(confirmedBookings[0]?.tickets).toBe(1);
    });

    it('Scenario B: 5 seats left with 2 simultaneous requests for 4 seats each -> 1 succeeds (201), 1 fails (409), 1 seat left', async () => {
      const event = await Event.create({
        eventCode: 'EVT-RACE-5',
        name: 'Limited Group Booking',
        description: 'Concurrency test preventing overselling on partial capacity.',
        venue: 'Grand Theatre',
        category: 'theatre',
        dateTime: new Date(futureDate1),
        ticketPricePaise: 120000,
        seatsAvailable: 5,
      });

      const responses = await Promise.all([
        request(app)
          .post(`/api/events/${event._id.toString()}/book`)
          .set('Authorization', `Bearer ${userAToken}`)
          .send({ tickets: 4 }),
        request(app)
          .post(`/api/events/${event._id.toString()}/book`)
          .set('Authorization', `Bearer ${userBToken}`)
          .send({ tickets: 4 }),
      ]);

      const statuses = responses.map((r) => r.status).sort();
      expect(statuses).toEqual([201, 409]);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent?.seatsAvailable).toBe(1);

      const confirmedBookings = await Booking.find({ eventId: event._id, status: 'confirmed' });
      expect(confirmedBookings).toHaveLength(1);
      const totalTicketsConfirmed = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
      expect(totalTicketsConfirmed).toBe(4);
    });
  });
});
