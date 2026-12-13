import { ClientSession, SortOrder as MongooseSortOrder, Types } from 'mongoose';
import { TransactionSession } from '../config/transaction.js';
import { Booking, BookingDocument, BookingStatus } from '../models/Booking.js';
import { EventCategory } from '../models/Event.js';
import { fromPaise } from '../utils/money.js';
import { BookingSortField, BookingSortOrder } from '../validators/booking.validator.js';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: number;
  ticketPriceAtBookingPaise: number;
  totalPrice: number;
  totalPricePaise: number;
  bookingDate: Date;
  status: BookingStatus;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingWithEventRecord extends BookingRecord {
  event: BookingEventSummary | null;
}

export interface CreateBookingPersistenceInput {
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBookingPaise: number;
  totalPricePaise: number;
  bookingDate: Date;
  status: BookingStatus;
}

export interface FindUserBookingsOptions {
  page: number;
  limit: number;
  sortBy: BookingSortField;
  sortOrder: BookingSortOrder;
  status?: BookingStatus;
}

export interface IBookingRepository {
  existsForEvent(eventId: string, session?: TransactionSession): Promise<boolean>;
  hasConfirmedBookingsForEvent(eventId: string): Promise<boolean>;
  findById(id: string, session?: TransactionSession): Promise<BookingRecord | null>;
  createBooking(
    input: CreateBookingPersistenceInput,
    session?: TransactionSession,
  ): Promise<BookingRecord>;
  cancelConfirmedBooking(
    bookingId: string,
    userId: string,
    cancelledAt: Date,
    session?: TransactionSession,
  ): Promise<BookingRecord | null>;
  findByUserId(
    userId: string,
    options: FindUserBookingsOptions,
  ): Promise<{ items: BookingWithEventRecord[]; totalItems: number }>;
}

interface PopulatedEventFields {
  _id: Types.ObjectId;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPricePaise: number;
  seatsAvailable: number;
}

const BOOKING_SORT_FIELD_MAP: Record<BookingSortField, string> = {
  bookingDate: 'bookingDate',
  createdAt: 'createdAt',
  totalPrice: 'totalPricePaise',
};

function toBookingRecord(doc: BookingDocument, eventIdOverride?: string): BookingRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    eventId: eventIdOverride ?? doc.eventId.toString(),
    tickets: doc.tickets,
    ticketPriceAtBooking: fromPaise(doc.ticketPriceAtBookingPaise),
    ticketPriceAtBookingPaise: doc.ticketPriceAtBookingPaise,
    totalPrice: fromPaise(doc.totalPricePaise),
    totalPricePaise: doc.totalPricePaise,
    bookingDate: doc.bookingDate,
    status: doc.status,
    cancelledAt: doc.cancelledAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toEventSummary(event: PopulatedEventFields): BookingEventSummary {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    ticketPrice: fromPaise(event.ticketPricePaise),
    ticketPricePaise: event.ticketPricePaise,
    seatsAvailable: event.seatsAvailable,
  };
}

export class MongooseBookingRepository implements IBookingRepository {
  async existsForEvent(eventId: string, session?: TransactionSession): Promise<boolean> {
    const query = Booking.exists({ eventId });
    if (session) query.session(session as ClientSession);
    const found = await query;
    return found !== null;
  }

  async hasConfirmedBookingsForEvent(eventId: string): Promise<boolean> {
    const found = await Booking.exists({ eventId, status: 'confirmed' });
    return found !== null;
  }

  async findById(id: string, session?: TransactionSession): Promise<BookingRecord | null> {
    const query = Booking.findById(id);
    if (session) {
      query.session(session as ClientSession);
    }
    const doc = await query;
    return doc ? toBookingRecord(doc) : null;
  }

  async createBooking(
    input: CreateBookingPersistenceInput,
    session?: TransactionSession,
  ): Promise<BookingRecord> {
    const [created] = await Booking.create(
      [input],
      session ? { session: session as ClientSession } : undefined,
    );
    if (!created) {
      throw new Error('Failed to persist booking record');
    }
    return toBookingRecord(created);
  }

  async cancelConfirmedBooking(
    bookingId: string,
    userId: string,
    cancelledAt: Date,
    session?: TransactionSession,
  ): Promise<BookingRecord | null> {
    const updated = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        userId,
        status: 'confirmed',
      },
      {
        $set: {
          status: 'cancelled',
          cancelledAt,
        },
      },
      {
        returnDocument: 'after',
        ...(session ? { session: session as ClientSession } : {}),
      },
    );

    return updated ? toBookingRecord(updated) : null;
  }

  async findByUserId(
    userId: string,
    options: FindUserBookingsOptions,
  ): Promise<{ items: BookingWithEventRecord[]; totalItems: number }> {
    const filter = {
      userId,
      ...(options.status ? { status: options.status } : {}),
    };
    const sortField = BOOKING_SORT_FIELD_MAP[options.sortBy];
    const sortDir: MongooseSortOrder = options.sortOrder === 'asc' ? 1 : -1;
    const skip = (options.page - 1) * options.limit;

    const [docs, totalItems] = await Promise.all([
      Booking.find(filter)
        .populate<{ eventId: PopulatedEventFields | null }>(
          'eventId',
          'eventCode name venue category dateTime ticketPricePaise seatsAvailable',
        )
        .sort({ [sortField]: sortDir, _id: sortDir })
        .skip(skip)
        .limit(options.limit),
      Booking.countDocuments(filter),
    ]);

    const items: BookingWithEventRecord[] = docs.map((doc) => {
      const populatedEvent = doc.eventId;
      const eventIdStr = populatedEvent ? populatedEvent._id.toString() : '';
      return {
        ...toBookingRecord(doc as unknown as BookingDocument, eventIdStr),
        event: populatedEvent ? toEventSummary(populatedEvent) : null,
      };
    });

    return { items, totalItems };
  }
}
