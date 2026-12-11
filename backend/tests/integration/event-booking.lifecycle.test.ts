import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { parseEnv } from '../../src/config/env.js';
import { Booking } from '../../src/models/Booking.js';
import { Event } from '../../src/models/Event.js';
import { User } from '../../src/models/User.js';
import { MongooseUserRepository } from '../../src/repositories/user.repository.js';
import { seedInitialAdmin } from '../../src/services/adminSeed.service.js';
import { clearTestDatabase, startTestReplSet, stopTestReplSet } from '../helpers/db.js';

describe('Event & Booking Cross-Module Lifecycle Integration (MongoMemoryReplSet)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'lifecycle-integration-secret-at-least-32-characters',
    JWT_EXPIRES_IN: '1h',
    BCRYPT_ROUNDS: '4',
    CLIENT_URL: 'http://localhost:5173',
  });

  const app = createApp(testEnv);
  const adminCredentials = {
    name: 'Lifecycle Admin',
    email: 'admin.lifecycle@evently.test',
    password: 'AdminPassword123',
  };

  let adminToken = '';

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
    const userRepo = new MongooseUserRepository();
    await seedInitialAdmin(userRepo, adminCredentials, testEnv.bcryptRounds);

    const adminLoginRes = await request(app).post('/api/auth/login').send({
      email: adminCredentials.email,
      password: adminCredentials.password,
    });
    expect(adminLoginRes.status).toBe(200);
    adminToken = adminLoginRes.body.data.token as string;
  });

  async function registerAndLoginUser(email: string): Promise<{ userId: string; token: string }> {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Lifecycle User',
      email,
      password: 'UserPassword123',
    });
    expect(registerRes.status).toBe(201);
    return {
      userId: registerRes.body.data.user.id as string,
      token: registerRes.body.data.token as string,
    };
  }

  async function createUpcomingEvent(overrides: Record<string, unknown> = {}): Promise<string> {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-LIFE-100',
        name: 'Lifecycle Tech Summit',
        description: 'End-to-end event for booking and cancellation lifecycle tests.',
        venue: 'Hyderabad Convention Hall',
        category: 'conference',
        dateTime: '2027-11-20T15:00:00.000Z',
        ticketPrice: 499.5,
        seatsAvailable: 10,
        ...overrides,
      });
    expect(createRes.status).toBe(201);
    return createRes.body.data.event.id as string;
  }

  it('Test B1: completes registration -> event creation -> booking -> cancellation -> seat restoration -> history', async () => {
    const { userId, token: userToken } = await registerAndLoginUser('buyer.b1@evently.test');
    const eventId = await createUpcomingEvent({
      eventCode: 'EVT-LIFE-B1',
      ticketPrice: 499.5,
      seatsAvailable: 10,
    });

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.success).toBe(true);

    const createdBooking = bookRes.body.data.booking;
    expect(createdBooking.userId).toBe(userId);
    expect(createdBooking.eventId).toBe(eventId);
    expect(createdBooking.tickets).toBe(3);
    expect(createdBooking.status).toBe('confirmed');
    expect(createdBooking.ticketPriceAtBookingPaise).toBe(49950);
    expect(createdBooking.totalPricePaise).toBe(149850);
    expect(createdBooking.ticketPriceAtBooking).toBe(499.5);
    expect(createdBooking.totalPrice).toBe(1498.5);
    expect(bookRes.body.data.event.seatsAvailable).toBe(7);

    const eventAfterBook = await Event.findById(eventId);
    expect(eventAfterBook?.seatsAvailable).toBe(7);

    const cancelRes = await request(app)
      .post(`/api/bookings/${createdBooking.id as string}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.success).toBe(true);
    expect(cancelRes.body.data.booking.status).toBe('cancelled');
    expect(cancelRes.body.data.booking.cancelledAt).toBeTruthy();
    expect(cancelRes.body.data.event.seatsAvailable).toBe(10);

    const eventAfterCancel = await Event.findById(eventId);
    expect(eventAfterCancel?.seatsAvailable).toBe(10);

    const historyRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.bookings).toHaveLength(1);
    expect(historyRes.body.data.bookings[0].id).toBe(createdBooking.id);
    expect(historyRes.body.data.bookings[0].status).toBe('cancelled');
    expect(historyRes.body.data.bookings[0].cancelledAt).toBeTruthy();
  });

  it('Test B2: preserves historical booking price snapshot (paise & INR) after admin updates event price', async () => {
    const { token: userToken } = await registerAndLoginUser('buyer.b2@evently.test');
    const eventId = await createUpcomingEvent({
      eventCode: 'EVT-LIFE-B2',
      ticketPrice: 750.25,
      seatsAvailable: 8,
    });

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data.booking.id as string;

    const updateRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 1200.75 });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.event.ticketPricePaise).toBe(120075);
    expect(updateRes.body.data.event.ticketPrice).toBe(1200.75);

    const historyRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.bookings).toHaveLength(1);
    const savedBooking = historyRes.body.data.bookings[0];
    expect(savedBooking.id).toBe(bookingId);
    expect(savedBooking.ticketPriceAtBookingPaise).toBe(75025);
    expect(savedBooking.totalPricePaise).toBe(150050);
    expect(savedBooking.ticketPriceAtBooking).toBe(750.25);
    expect(savedBooking.totalPrice).toBe(1500.5);

    const persistedBooking = await Booking.findById(bookingId);
    expect(persistedBooking?.ticketPriceAtBookingPaise).toBe(75025);
    expect(persistedBooking?.totalPricePaise).toBe(150050);
  });

  it('Test B3: blocks admin event deletion with 409 CONFLICT even after booking is cancelled', async () => {
    const { token: userToken } = await registerAndLoginUser('buyer.b3@evently.test');
    const eventId = await createUpcomingEvent({
      eventCode: 'EVT-LIFE-B3',
      ticketPrice: 500,
      seatsAvailable: 5,
    });

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(bookRes.status).toBe(201);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.data.booking.id as string}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);

    const deleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(409);
    expect(deleteRes.body).toEqual({
      success: false,
      error: {
        code: 'CONFLICT',
        message: 'Cannot delete event with existing booking history',
      },
    });

    const persistedEvent = await Event.findById(eventId);
    expect(persistedEvent).not.toBeNull();
    expect(persistedEvent?.seatsAvailable).toBe(5);
  });
});
