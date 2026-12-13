import { describe, expect, it } from 'vitest';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../../src/validators/event.validator.js';

describe('Event Zod Validators', () => {
  const validEventBody = {
    eventCode: ' evt-2027-rock ',
    name: '  Bengaluru Rock Fest  ',
    description: 'Full-day outdoor rock and indie music festival.',
    venue: '  Palace Grounds, Bengaluru  ',
    category: 'Concert',
    dateTime: '2027-07-15T13:30:00.000Z',
    ticketPrice: 1499.5,
    seatsAvailable: 500,
  };

  describe('eventIdParamSchema', () => {
    it('accepts valid 24-hex ObjectId and rejects malformed IDs', () => {
      expect(eventIdParamSchema.parse({ id: '507f1f77bcf86cd799439011' })).toEqual({
        id: '507f1f77bcf86cd799439011',
      });
      expect(() => eventIdParamSchema.parse({ id: 'not-an-object-id' })).toThrow();
    });
  });

  describe('createEventSchema', () => {
    it('normalizes eventCode, category, strings, and parses UTC dateTime', () => {
      const parsed = createEventSchema.parse(validEventBody);

      expect(parsed.eventCode).toBe('EVT-2027-ROCK');
      expect(parsed.name).toBe('Bengaluru Rock Fest');
      expect(parsed.venue).toBe('Palace Grounds, Bengaluru');
      expect(parsed.category).toBe('concert');
      expect(parsed.dateTime).toBeInstanceOf(Date);
      expect(parsed.dateTime.toISOString()).toBe('2027-07-15T13:30:00.000Z');
      expect(parsed.ticketPrice).toBe(1499.5);
      expect(parsed.seatsAvailable).toBe(500);
    });

    it('rejects invalid eventCode, category, dateTime, >2-decimal price, and fractional seats', () => {
      expect(() => createEventSchema.parse({ ...validEventBody, eventCode: 'BAD CODE' })).toThrow();
      expect(() => createEventSchema.parse({ ...validEventBody, category: 'expo' })).toThrow();
      expect(() =>
        createEventSchema.parse({ ...validEventBody, dateTime: 'not-a-date' }),
      ).toThrow();
      expect(() => createEventSchema.parse({ ...validEventBody, dateTime: '2027-02-30T12:00:00.000Z' })).toThrow();
      expect(() => createEventSchema.parse({ ...validEventBody, dateTime: '2027-07-15T13:30' })).toThrow();
      expect(() => createEventSchema.parse({ ...validEventBody, ticketPrice: 99.999 })).toThrow();
      expect(() => createEventSchema.parse({ ...validEventBody, ticketPrice: -10 })).toThrow();
      expect(() => createEventSchema.parse({ ...validEventBody, seatsAvailable: 2.5 })).toThrow();
      expect(() => createEventSchema.parse({ ...validEventBody, seatsAvailable: -1 })).toThrow();
      expect(() =>
        createEventSchema.parse({ ...validEventBody, ticketPrice: 90071992547410 }),
      ).toThrow();
      expect(() =>
        createEventSchema.parse({ ...validEventBody, seatsAvailable: Number.MAX_SAFE_INTEGER + 1 }),
      ).toThrow();
    });
  });

  describe('updateEventSchema', () => {
    it('accepts valid partial updates and rejects empty payloads', () => {
      const parsed = updateEventSchema.parse({
        name: '  Updated Rock Fest  ',
        ticketPrice: 1750,
      });

      expect(parsed).toEqual({
        name: 'Updated Rock Fest',
        ticketPrice: 1750,
      });
      expect(() => updateEventSchema.parse({})).toThrow();
    });
  });

  describe('listEventsQuerySchema', () => {
    it('applies pagination and sorting defaults', () => {
      expect(listEventsQuerySchema.parse({})).toEqual({
        page: 1,
        limit: 10,
        sortBy: 'dateTime',
        sortOrder: 'asc',
      });
    });

    it('rejects out-of-bounds pagination or unsupported sort fields', () => {
      expect(() => listEventsQuerySchema.parse({ page: '0' })).toThrow();
      expect(() => listEventsQuerySchema.parse({ limit: '101' })).toThrow();
      expect(() => listEventsQuerySchema.parse({ page: 'abc' })).toThrow();
      expect(() => listEventsQuerySchema.parse({ sortBy: 'passwordHash' })).toThrow();
      expect(() => listEventsQuerySchema.parse({ sortOrder: 'random' })).toThrow();
      expect(() => listEventsQuerySchema.parse({ page: '9007199254740992' })).toThrow();
      expect(() => listEventsQuerySchema.parse({ page: '100002', limit: '10' })).toThrow(/too far/i);
    });
  });

  describe('searchEventsQuerySchema', () => {
    it('parses valid combined search filters and defaults includePast to false', () => {
      const parsed = searchEventsQuerySchema.parse({
        q: '  Auditorium ',
        category: 'Conference',
        startDate: '2027-01-01T00:00:00.000Z',
        endDate: '2027-12-31T23:59:59.000Z',
        minPrice: '500',
        maxPrice: '2500.50',
        page: '2',
        limit: '20',
        sortBy: 'ticketPrice',
        sortOrder: 'desc',
      });

      expect(parsed.q).toBe('Auditorium');
      expect(parsed.category).toBe('conference');
      expect(parsed.startDate).toBeInstanceOf(Date);
      expect(parsed.endDate).toBeInstanceOf(Date);
      expect(parsed.endDate?.toISOString()).toBe('2027-12-31T23:59:59.000Z');
      expect(parsed.minPrice).toBe(500);
      expect(parsed.maxPrice).toBe(2500.5);
      expect(parsed.includePast).toBe(false);
      expect(parsed.page).toBe(2);
      expect(parsed.limit).toBe(20);
      expect(parsed.sortBy).toBe('ticketPrice');
      expect(parsed.sortOrder).toBe('desc');
    });

    it('rejects inverted price/date ranges, malformed prices, or invalid includePast', () => {
      expect(() =>
        searchEventsQuerySchema.parse({ minPrice: '1000', maxPrice: '500' }),
      ).toThrow();
      expect(() =>
        searchEventsQuerySchema.parse({
          startDate: '2027-08-01T00:00:00.000Z',
          endDate: '2027-07-01T00:00:00.000Z',
        }),
      ).toThrow();
      expect(() => searchEventsQuerySchema.parse({ minPrice: '12.345' })).toThrow();
      expect(() => searchEventsQuerySchema.parse({ minPrice: 'abc' })).toThrow();
      expect(() => searchEventsQuerySchema.parse({ includePast: 'yes' })).toThrow();
      expect(() => searchEventsQuerySchema.parse({ startDate: '2027-02-30' })).toThrow();
    });

    it('treats a date-only endDate as the end of that calendar day', () => {
      const parsed = searchEventsQuerySchema.parse({ endDate: '2027-12-31' });
      expect(parsed.endDate?.toISOString()).toBe('2027-12-31T23:59:59.999Z');
    });
  });

  describe('addSeatsSchema', () => {
    it('accepts positive safe integers and strips untrusted extra properties', () => {
      const parsed = addSeatsSchema.parse({
        seats: 50,
        role: 'admin',
        userId: '507f1f77bcf86cd799439011',
        ticketPrice: 0,
        seatsAvailable: 9999,
      });

      expect(parsed).toEqual({ seats: 50 });
      expect('role' in parsed).toBe(false);
      expect('userId' in parsed).toBe(false);
      expect('ticketPrice' in parsed).toBe(false);
      expect('seatsAvailable' in parsed).toBe(false);
    });

    it('rejects zero, negative, fractional, string, null, missing, non-finite, and unsafe integers', () => {
      expect(() => addSeatsSchema.parse({ seats: 0 })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: -10 })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: 12.5 })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: '50' })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: null })).toThrow();
      expect(() => addSeatsSchema.parse({})).toThrow();
      expect(() => addSeatsSchema.parse({ seats: Number.NaN })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: Number.POSITIVE_INFINITY })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: Number.MAX_SAFE_INTEGER + 1 })).toThrow();
    });
  });
});
