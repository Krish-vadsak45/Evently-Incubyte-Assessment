import { Types } from 'mongoose';
import { z } from 'zod';
import { BOOKING_STATUSES, BookingStatus } from '../models/Booking.js';

export const BOOKING_SORT_FIELDS = ['bookingDate', 'createdAt', 'totalPrice'] as const;
export const BOOKING_SORT_ORDERS = ['asc', 'desc'] as const;

export type BookingSortField = (typeof BOOKING_SORT_FIELDS)[number];
export type BookingSortOrder = (typeof BOOKING_SORT_ORDERS)[number];

export const bookingIdParamSchema = z.object({
  id: z.string().trim().refine((val) => Types.ObjectId.isValid(val), 'Invalid booking ID format'),
});

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'tickets must be a number' })
    .finite('tickets must be a finite number')
    .int('tickets must be a whole integer')
    .min(1, 'tickets must be at least 1')
    .refine(Number.isSafeInteger, 'tickets must be a safe integer'),
});

const optionalBookingStatusSchema = z.preprocess(
  (val) => (typeof val === 'string' && val.trim().length === 0 ? undefined : val),
  z
    .string()
    .trim()
    .toLowerCase()
    .refine(
      (val): val is BookingStatus => BOOKING_STATUSES.includes(val as BookingStatus),
      'status must be either confirmed or cancelled',
    )
    .optional(),
);

export const listMyBookingsQuerySchema = z.object({
  page: z.coerce.number().int('page must be an integer').min(1, 'page must be >= 1').refine(Number.isSafeInteger, 'page must be a safe integer').default(1),
  limit: z.coerce
    .number()
    .int('limit must be an integer')
    .min(1, 'limit must be >= 1')
    .max(100, 'limit must be <= 100')
    .default(10),
  sortBy: z.enum(BOOKING_SORT_FIELDS).default('bookingDate'),
  sortOrder: z.enum(BOOKING_SORT_ORDERS).default('desc'),
  status: optionalBookingStatusSchema,
}).refine((data) => (data.page - 1) * data.limit <= 1_000_000, {
  message: 'Requested page is too far into the result set', path: ['page'],
});

export type BookingIdParam = z.infer<typeof bookingIdParamSchema>;
export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type ListMyBookingsQuery = z.infer<typeof listMyBookingsQuerySchema>;
