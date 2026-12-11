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

describe('Event Routes Integration (/api/events)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'event-routes-integration-secret-at-least-32-chars',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_ROUNDS: '4',
    CLIENT_URL: 'http://localhost:5173',
  });

  const app = createApp(testEnv);

  let adminToken = '';
  let userToken = '';
  let regularUserId = '';

  const futureDate1 = '2027-06-10T14:00:00.000Z';
  const futureDate2 = '2027-07-20T18:00:00.000Z';
  const futureDate3 = '2027-08-15T10:00:00.000Z';
  const pastDate = '2025-01-10T10:00:00.000Z';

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
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@evently.test',
      passwordHash,
      role: 'admin',
    });
    const regularUser = await User.create({
      name: 'Regular User',
      email: 'user@evently.test',
      passwordHash,
      role: 'user',
    });

    regularUserId = regularUser._id.toString();
    adminToken = signAccessToken(
      { sub: admin._id.toString(), role: 'admin' },
      testEnv.jwtSecret,
      '1h',
    );
    userToken = signAccessToken({ sub: regularUserId, role: 'user' }, testEnv.jwtSecret, '1h');
  });

  describe('POST /api/events', () => {
    const validBody = {
      eventCode: ' evt-2027-live ',
      name: 'Mumbai Indie Live',
      description: 'Live indie music showcase at NCPA.',
      venue: 'NCPA Tata Theatre, Mumbai',
      category: 'concert',
      dateTime: futureDate1,
      ticketPrice: 1299.5,
      seatsAvailable: 200,
    };

    it('rejects unauthenticated (401) and non-admin (403) requests', async () => {
      const unauth = await request(app).post('/api/events').send(validBody);
      expect(unauth.status).toBe(401);

      const nonAdmin = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validBody);
      expect(nonAdmin.status).toBe(403);
    });

    it('allows admin to create an event and enforces unique eventCode', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validBody);

      expect(created.status).toBe(201);
      expect(created.body.success).toBe(true);
      expect(created.body.data.event).toMatchObject({
        eventCode: 'EVT-2027-LIVE',
        name: 'Mumbai Indie Live',
        ticketPrice: 1299.5,
        ticketPricePaise: 129950,
        seatsAvailable: 200,
      });

      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validBody, eventCode: 'evt-2027-live', name: 'Duplicate Code Event' });

      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe('CONFLICT');
    });

    it('rejects past dateTime and invalid price/seats with 400', async () => {
      const pastRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validBody, dateTime: pastDate });
      expect(pastRes.status).toBe(400);

      const badPriceRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validBody, ticketPrice: 19.999 });
      expect(badPriceRes.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search & GET /api/events/:id', () => {
    let upcomingId = '';

    beforeEach(async () => {
      await Event.create([
        {
          eventCode: 'EVT-PAST-1',
          name: 'Past Tech Meetup',
          description: 'Historical meetup already finished.',
          venue: 'Old Hall, Pune',
          category: 'conference',
          dateTime: new Date(pastDate),
          ticketPricePaise: 50000,
          seatsAvailable: 20,
        },
        {
          eventCode: 'EVT-CONF-1',
          name: 'Craft Conf (India)',
          description: 'Software craftsmanship conference in Bengaluru.',
          venue: 'NIMHANS Convention Centre, Bengaluru',
          category: 'conference',
          dateTime: new Date(futureDate2),
          ticketPricePaise: 250000,
          seatsAvailable: 120,
        },
        {
          eventCode: 'EVT-CONCERT-1',
          name: 'Acoustic Night',
          description: 'Unplugged evening concert under the stars.',
          venue: 'Phoenix Arena, Hyderabad',
          category: 'concert',
          dateTime: new Date(futureDate1),
          ticketPricePaise: 75000,
          seatsAvailable: 80,
        },
        {
          eventCode: 'EVT-SPORTS-1',
          name: 'City Marathon',
          description: 'Annual half marathon across city landmarks.',
          venue: 'Kanteerava Stadium, Bengaluru',
          category: 'sports',
          dateTime: new Date(futureDate3),
          ticketPricePaise: 120000,
          seatsAvailable: 500,
        },
      ]);

      const first = await Event.findOne({ eventCode: 'EVT-CONCERT-1' });
      upcomingId = first!._id.toString();
    });

    it('lists only upcoming events with pagination and sorting', async () => {
      const res = await request(app).get(
        '/api/events?page=1&limit=2&sortBy=ticketPrice&sortOrder=desc',
      );

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(2);
      expect(res.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-CONF-1',
        'EVT-SPORTS-1',
      ]);
      expect(res.body.data.pagination).toEqual({
        page: 1,
        limit: 2,
        totalItems: 3,
        totalPages: 2,
        hasNextPage: true,
        hasPrevPage: false,
      });
    });

    it('filters upcoming events by combined name, venue, category, date range, and price range', async () => {
      const byCombo = await request(app).get(
        '/api/events/search?venue=Bengaluru&category=conference&minPrice=2000&maxPrice=3000&q=(India)',
      );
      expect(byCombo.status).toBe(200);
      expect(byCombo.body.data.events).toHaveLength(1);
      expect(byCombo.body.data.events[0].eventCode).toBe('EVT-CONF-1');

      const byDateWindow = await request(app).get(
        '/api/events/search?startDate=2027-06-01T00:00:00.000Z&endDate=2027-07-01T00:00:00.000Z',
      );
      expect(byDateWindow.status).toBe(200);
      expect(byDateWindow.body.data.events).toHaveLength(1);
      expect(byDateWindow.body.data.events[0].eventCode).toBe('EVT-CONCERT-1');
    });

    it('enforces admin-only authorization for includePast=true on search', async () => {
      const publicSearch = await request(app).get('/api/events/search');
      expect(publicSearch.status).toBe(200);
      expect(publicSearch.body.data.pagination.totalItems).toBe(3);

      const unauthPast = await request(app).get('/api/events/search?includePast=true');
      expect(unauthPast.status).toBe(401);

      const userPast = await request(app)
        .get('/api/events/search?includePast=true')
        .set('Authorization', `Bearer ${userToken}`);
      expect(userPast.status).toBe(403);

      const adminPast = await request(app)
        .get('/api/events/search?includePast=true')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminPast.status).toBe(200);
      expect(adminPast.body.data.pagination.totalItems).toBe(4);
    });

    it('rejects malformed query params and fetches single event by ID', async () => {
      const badQuery = await request(app).get('/api/events/search?minPrice=abc');
      expect(badQuery.status).toBe(400);

      const getById = await request(app).get(`/api/events/${upcomingId}`);
      expect(getById.status).toBe(200);
      expect(getById.body.data.event.eventCode).toBe('EVT-CONCERT-1');

      const badId = await request(app).get('/api/events/not-an-object-id');
      expect(badId.status).toBe(400);

      const missingId = await request(app).get(`/api/events/${new Types.ObjectId().toString()}`);
      expect(missingId.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    let eventId = '';

    beforeEach(async () => {
      const event = await Event.create({
        eventCode: 'EVT-MANAGE-1',
        name: 'Manageable Concert',
        description: 'Event created for update and deletion policy checks.',
        venue: 'City Auditorium',
        category: 'concert',
        dateTime: new Date(futureDate1),
        ticketPricePaise: 100000,
        seatsAvailable: 100,
      });
      eventId = event._id.toString();

      await Event.create({
        eventCode: 'EVT-OTHER-1',
        name: 'Other Event',
        description: 'Secondary event for duplicate eventCode check.',
        venue: 'Other Hall',
        category: 'theatre',
        dateTime: new Date(futureDate2),
        ticketPricePaise: 50000,
        seatsAvailable: 50,
      });
    });

    it('enforces admin role on update and preserves existing booking price snapshots', async () => {
      const userPut = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ ticketPrice: 1500 });
      expect(userPut.status).toBe(403);

      const booking = await Booking.create({
        userId: new Types.ObjectId(regularUserId),
        eventId: new Types.ObjectId(eventId),
        tickets: 2,
        ticketPriceAtBookingPaise: 100000,
        totalPricePaise: 200000,
        status: 'confirmed',
      });

      const adminPut = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 1500, name: 'Updated Concert Price' });
      expect(adminPut.status).toBe(200);
      expect(adminPut.body.data.event.ticketPrice).toBe(1500);

      const persistedBooking = await Booking.findById(booking._id);
      expect(persistedBooking?.ticketPriceAtBookingPaise).toBe(100000);
      expect(persistedBooking?.totalPricePaise).toBe(200000);

      const dupCodePut = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'evt-other-1' });
      expect(dupCodePut.status).toBe(409);

      const pastMovePut = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastDate });
      expect(pastMovePut.status).toBe(409);
    });

    it('allows admin to delete event without bookings but blocks deletion for confirmed or cancelled bookings', async () => {
      const userDel = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.status).toBe(403);

      // With confirmed booking -> blocked with 409
      const booking = await Booking.create({
        userId: new Types.ObjectId(regularUserId),
        eventId: new Types.ObjectId(eventId),
        tickets: 1,
        ticketPriceAtBookingPaise: 100000,
        totalPricePaise: 100000,
        status: 'confirmed',
      });

      const blockedConfirmed = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(blockedConfirmed.status).toBe(409);

      // Even if booking is cancelled, history must still be preserved -> blocked with 409
      await Booking.findByIdAndUpdate(booking._id, {
        status: 'cancelled',
        cancelledAt: new Date(),
      });
      const blockedCancelled = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(blockedCancelled.status).toBe(409);

      // Event with zero bookings -> deletes cleanly with 200
      const otherEvent = await Event.findOne({ eventCode: 'EVT-OTHER-1' });
      const cleanDelete = await request(app)
        .delete(`/api/events/${otherEvent!._id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(cleanDelete.status).toBe(200);
      expect(cleanDelete.body.data.deletedId).toBe(otherEvent!._id.toString());

      const afterDelete = await request(app).get(`/api/events/${otherEvent!._id.toString()}`);
      expect(afterDelete.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    let upcomingEventId = '';
    let pastEventId = '';

    beforeEach(async () => {
      const upcoming = await Event.create({
        eventCode: 'EVT-SEATS-UP',
        name: 'Add Seats Upcoming',
        description: 'Upcoming event for add-seats endpoint integration tests.',
        venue: 'Main Arena',
        category: 'concert',
        dateTime: new Date(futureDate1),
        ticketPricePaise: 120000,
        seatsAvailable: 40,
      });
      const past = await Event.create({
        eventCode: 'EVT-SEATS-PAST',
        name: 'Add Seats Past',
        description: 'Past event permitted for add-seats under Option A.',
        venue: 'Old Hall',
        category: 'conference',
        dateTime: new Date(pastDate),
        ticketPricePaise: 80000,
        seatsAvailable: 10,
      });
      upcomingEventId = upcoming._id.toString();
      pastEventId = past._id.toString();
    });

    it('allows admin to add seats (200), ignores untrusted fields, and persists only seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          seats: 50,
          role: 'admin',
          userId: regularUserId,
          ticketPrice: 1,
          seatsAvailable: 99999,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event).toMatchObject({
        id: upcomingEventId,
        eventCode: 'EVT-SEATS-UP',
        name: 'Add Seats Upcoming',
        ticketPrice: 1200,
        ticketPricePaise: 120000,
        seatsAvailable: 90,
      });

      const dbEvent = await Event.findById(upcomingEventId);
      expect(dbEvent?.seatsAvailable).toBe(90);
      expect(dbEvent?.ticketPricePaise).toBe(120000);
      expect(dbEvent?.name).toBe('Add Seats Upcoming');
    });

    it('permits admin to add seats to past events (Option A)', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 15 });

      expect(res.status).toBe(200);
      expect(res.body.data.event.seatsAvailable).toBe(25);
    });

    it('rejects unauthenticated (401), non-admin (403), invalid ID (400), invalid seats (400), and missing event (404)', async () => {
      const unauth = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .send({ seats: 10 });
      expect(unauth.status).toBe(401);

      const nonAdmin = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(nonAdmin.status).toBe(403);

      const badId = await request(app)
        .post('/api/events/not-a-valid-id/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(badId.status).toBe(400);

      for (const invalidBody of [
        { seats: 0 },
        { seats: -5 },
        { seats: 2.5 },
        { seats: '50' },
        { seats: null },
        {},
      ]) {
        const invalidRes = await request(app)
          .post(`/api/events/${upcomingEventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidBody);
        expect(invalidRes.status).toBe(400);
      }

      const missingRes = await request(app)
        .post(`/api/events/${new Types.ObjectId().toString()}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(missingRes.status).toBe(404);

      const unchanged = await Event.findById(upcomingEventId);
      expect(unchanged?.seatsAvailable).toBe(40);
    });
  });
});
