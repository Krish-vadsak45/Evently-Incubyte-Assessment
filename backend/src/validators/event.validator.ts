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
  if (typeof val === 'string' && val.trim().length > 0) {
    return new Date(val);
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

const validDateSchema = z.preprocess(
  parseStrictDate,
  z.date({ error: 'Invalid ISO date/time value' }).refine(
    (d) => !Number.isNaN(d.getTime()),
    'Invalid date/time value',
  ),
);

const optionalQueryDateSchema = z.preprocess(
  (val) => (val === undefined || val === '' ? undefined : parseStrictDate(val)),
  z
    .date({ error: 'Invalid date value' })
    .refine((d) => !Number.isNaN(d.getTime()), 'Invalid date value')
    .optional(),
);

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
  dateTime: validDateSchema,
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
  page: z.coerce.number().int('page must be an integer').min(1, 'page must be >= 1').default(1),
  limit: z.coerce
    .number()
    .int('limit must be an integer')
    .min(1, 'limit must be >= 1')
    .max(100, 'limit must be <= 100')
    .default(10),
  sortBy: z.enum(EVENT_SORT_FIELDS).default('dateTime'),
  sortOrder: z.enum(SORT_ORDERS).default('asc'),
};

export const listEventsQuerySchema = z.object(paginationAndSortShape);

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
    startDate: optionalQueryDateSchema,
    endDate: optionalQueryDateSchema,
    minPrice: optionalQueryPriceSchema,
    maxPrice: optionalQueryPriceSchema,
    includePast: includePastSchema,
  })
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
