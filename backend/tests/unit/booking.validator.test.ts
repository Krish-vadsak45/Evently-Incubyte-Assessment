import { describe, expect, it } from 'vitest';
import {
  bookingIdParamSchema,
  bookTicketsSchema,
  listMyBookingsQuerySchema,
} from '../../src/validators/booking.validator.js';

describe('Booking Zod Validators', () => {
  describe('bookingIdParamSchema', () => {
    it('accepts valid 24-hex MongoDB ObjectIds and rejects malformed IDs', () => {
      expect(bookingIdParamSchema.parse({ id: ' 507f1f77bcf86cd799439011 ' })).toEqual({
        id: '507f1f77bcf86cd799439011',
      });
      expect(() => bookingIdParamSchema.parse({ id: 'not-an-object-id' })).toThrow(/Invalid booking ID/i);
      expect(() => bookingIdParamSchema.parse({ id: '12345' })).toThrow();
      expect(() => bookingIdParamSchema.parse({ id: '' })).toThrow();
    });
  });

  describe('bookTicketsSchema', () => {
    it('accepts valid positive integer ticket quantities and strips untrusted client fields', () => {
      const parsed = bookTicketsSchema.parse({
        tickets: 3,
        userId: '507f1f77bcf86cd799439999',
        status: 'cancelled',
        ticketPrice: 1,
        totalPrice: 1,
      });

      expect(parsed).toEqual({ tickets: 3 });
      expect('userId' in parsed).toBe(false);
      expect('status' in parsed).toBe(false);
      expect('ticketPrice' in parsed).toBe(false);
      expect('totalPrice' in parsed).toBe(false);
    });

    it('rejects zero, negative, decimal, string, null, non-finite, and missing ticket quantities', () => {
      expect(() => bookTicketsSchema.parse({ tickets: 0 })).toThrow();
      expect(() => bookTicketsSchema.parse({ tickets: -2 })).toThrow();
      expect(() => bookTicketsSchema.parse({ tickets: 1.5 })).toThrow();
      expect(() => bookTicketsSchema.parse({ tickets: '2' })).toThrow();
      expect(() => bookTicketsSchema.parse({ tickets: null })).toThrow();
      expect(() => bookTicketsSchema.parse({ tickets: Number.NaN })).toThrow();
      expect(() => bookTicketsSchema.parse({ tickets: Number.POSITIVE_INFINITY })).toThrow();
      expect(() => bookTicketsSchema.parse({})).toThrow();
      expect(() => bookTicketsSchema.parse({ tickets: Number.MAX_SAFE_INTEGER + 1 })).toThrow();
    });
  });

  describe('listMyBookingsQuerySchema', () => {
    it('applies pagination, sorting, and optional status defaults', () => {
      expect(listMyBookingsQuerySchema.parse({})).toEqual({
        page: 1,
        limit: 10,
        sortBy: 'bookingDate',
        sortOrder: 'desc',
        status: undefined,
      });
    });

    it('parses valid pagination, sorting, and booking status filters', () => {
      const parsed = listMyBookingsQuerySchema.parse({
        page: '2',
        limit: '25',
        sortBy: 'totalPrice',
        sortOrder: 'asc',
        status: 'CONFIRMED',
      });

      expect(parsed).toEqual({
        page: 2,
        limit: 25,
        sortBy: 'totalPrice',
        sortOrder: 'asc',
        status: 'confirmed',
      });

      const cancelled = listMyBookingsQuerySchema.parse({ status: 'cancelled' });
      expect(cancelled.status).toBe('cancelled');
    });

    it('rejects out-of-bounds pagination, unsupported sort fields, and invalid status values', () => {
      expect(() => listMyBookingsQuerySchema.parse({ page: '0' })).toThrow();
      expect(() => listMyBookingsQuerySchema.parse({ page: '-1' })).toThrow();
      expect(() => listMyBookingsQuerySchema.parse({ page: 'abc' })).toThrow();
      expect(() => listMyBookingsQuerySchema.parse({ limit: '0' })).toThrow();
      expect(() => listMyBookingsQuerySchema.parse({ limit: '101' })).toThrow();
      expect(() => listMyBookingsQuerySchema.parse({ sortBy: 'userId' })).toThrow();
      expect(() => listMyBookingsQuerySchema.parse({ sortOrder: 'random' })).toThrow();
      expect(() => listMyBookingsQuerySchema.parse({ status: 'pending' })).toThrow();
      expect(() => listMyBookingsQuerySchema.parse({ page: '100002', limit: '10' })).toThrow(/too far/i);
    });
  });
});
