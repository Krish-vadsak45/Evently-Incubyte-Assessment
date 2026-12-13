import { Types } from 'mongoose';
import { z } from 'zod';
import { EVENT_CATEGORIES, EventCategory } from '../models/Event.js';
import { toPaise } from '../utils/money.js';

export const EVENT_SORT_FIELDS = ['dateTime', 'ticketPrice', 'name', 'createdAt'] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export type EventSortField = (typeof EVENT_SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

const EVENT_CODE_REGEX = /^[A-Z0-9_-]+$/i;

function isValidInrAmount(value: number): boolean {
  try {
    toPaise(value);
    return true;
  } catch {
    return false;
  }
}

function parseOptionalNumber(val: unknown): unknown {
  if (val === undefined || val === null || val === '') {
    return undefined;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.length === 0) {
      return undefined;
    }
    return Number(trimmed);
  }
  return val;
}

function parseStrictDate(val: unknown): unknown {
  if (val instanceof Date) {
    return val;
  }
  if (typeof val === 'string') {
    const value = val.trim();
    if (!value) return value;
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const dateTime = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.exec(value);
    const match = dateOnly ?? dateTime;
    if (!match) return new Date(Number.NaN);
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const calendarDate = new Date(0);
    calendarDate.setUTCFullYear(year, month - 1, day);
    if (month < 1 || month > 12 || day < 1 || calendarDate.getUTCMonth() !== month - 1 || calendarDate.getUTCDate() !== day) {
      return new Date(Number.NaN);
    }
    return new Date(value);
  }
  return val;
}

const inrPriceSchema = z
  .number({ error: 'Price must be a valid number' })
  .finite('Price must be finite')
  .min(0, 'Price must be non-negative')
  .refine(isValidInrAmount, 'Price must have at most 2 decimal places');

const optionalQueryPriceSchema = z.preprocess(parseOptionalNumber, inrPriceSchema.optional());

const categorySchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine(
    (val): val is EventCategory => EVENT_CATEGORIES.includes(val as EventCategory),
    'Category must be one of concert, conference, sports, theatre, workshop, or other',
  );

const validDateTimeSchema = z.preprocess(
  (val) => typeof val === 'string' && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(val.trim())
    ? new Date(Number.NaN)
    : parseStrictDate(val),
  z.date({ error: 'Invalid ISO date/time value' }).refine(
    (d) => !Number.isNaN(d.getTime()),
    'Invalid date/time value',
  ),
);

function optionalQueryDateSchema(endOfDay = false) {
  return z.preprocess(
    (val) => {
      if (val === undefined || (typeof val === 'string' && val.trim() === '')) return undefined;
      const isDateOnly = typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
      const parsed = parseStrictDate(val);
      if (endOfDay && isDateOnly && parsed instanceof Date && !Number.isNaN(parsed.getTime())) {
        parsed.setUTCHours(23, 59, 59, 999);
      }
      return parsed;
    },
    z.date({ error: 'Invalid date value' }).refine((date) => !Number.isNaN(date.getTime()), 'Invalid date value').optional(),
  );
}

export const eventIdParamSchema = z.object({
  id: z.string().trim().refine((val) => Types.ObjectId.isValid(val), 'Invalid event ID format'),
});

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, 'Event code must be at least 3 characters')
    .max(32, 'Event code must not exceed 32 characters')
    .regex(EVENT_CODE_REGEX, 'Event code may contain only letters, numbers, hyphens, and underscores'),
  name: z
    .string()
    .trim()
    .min(3, 'Event name must be at least 3 characters')
    .max(150, 'Event name must not exceed 150 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Event description must be at least 10 characters')
    .max(3000, 'Event description must not exceed 3000 characters'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(150, 'Venue must not exceed 150 characters'),
  category: categorySchema,
  dateTime: validDateTimeSchema,
  ticketPrice: inrPriceSchema,
  seatsAvailable: z
    .number({ error: 'seatsAvailable must be a number' })
    .finite('seatsAvailable must be a finite number')
    .int('seatsAvailable must be a whole integer')
    .min(0, 'seatsAvailable cannot be negative')
    .refine(Number.isSafeInteger, 'seatsAvailable must be a safe integer'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'At least one field must be provided for update');

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'seats must be a number' })
    .finite('seats must be a finite number')
    .int('seats must be a whole integer')
    .min(1, 'seats must be at least 1')
    .refine(Number.isSafeInteger, 'seats must be a safe integer'),
});

const paginationAndSortShape = {
  page: z.coerce.number().int('page must be an integer').min(1, 'page must be >= 1').refine(Number.isSafeInteger, 'page must be a safe integer').default(1),
  limit: z.coerce
    .number()
    .int('limit must be an integer')
    .min(1, 'limit must be >= 1')
    .max(100, 'limit must be <= 100')
    .default(10),
  sortBy: z.enum(EVENT_SORT_FIELDS).default('dateTime'),
  sortOrder: z.enum(SORT_ORDERS).default('asc'),
};

const isReasonableOffset = (data: { page: number; limit: number }) => (data.page - 1) * data.limit <= 1_000_000;
export const listEventsQuerySchema = z.object(paginationAndSortShape).refine(isReasonableOffset, {
  message: 'Requested page is too far into the result set', path: ['page'],
});

const optionalTrimmedText = z.preprocess(
  (val) => (typeof val === 'string' && val.trim().length === 0 ? undefined : val),
  z.string().trim().max(150).optional(),
);

const includePastSchema = z
  .enum(['true', 'false'])
  .default('false')
  .transform((val) => val === 'true');

export const searchEventsQuerySchema = z
  .object({
    ...paginationAndSortShape,
    q: optionalTrimmedText,
    name: optionalTrimmedText,
    venue: optionalTrimmedText,
    category: z.preprocess(
      (val) => (typeof val === 'string' && val.trim().length === 0 ? undefined : val),
      categorySchema.optional(),
    ),
    startDate: optionalQueryDateSchema(),
    endDate: optionalQueryDateSchema(true),
    minPrice: optionalQueryPriceSchema,
    maxPrice: optionalQueryPriceSchema,
    includePast: includePastSchema,
  })
  .refine(
    isReasonableOffset,
    { message: 'Requested page is too far into the result set', path: ['page'] },
  )
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: 'minPrice cannot exceed maxPrice', path: ['minPrice'] },
  )
  .refine(
    (data) =>
      data.startDate === undefined ||
      data.endDate === undefined ||
      data.startDate.getTime() <= data.endDate.getTime(),
    { message: 'startDate cannot be after endDate', path: ['startDate'] },
  );

export type EventIdParam = z.infer<typeof eventIdParamSchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
