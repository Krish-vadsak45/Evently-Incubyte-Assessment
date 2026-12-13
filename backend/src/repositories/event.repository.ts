import { ClientSession, SortOrder as MongooseSortOrder } from 'mongoose';
import { TransactionSession } from '../config/transaction.js';
import { ConflictError } from '../errors/AppError.js';
import { Event, EventCategory, EventDocument } from '../models/Event.js';
import { fromPaise } from '../utils/money.js';
import { isMongoDuplicateKeyError } from '../utils/mongoErrors.js';
import { EventSortField, SortOrder } from '../validators/event.validator.js';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  ticketPricePaise: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventPersistenceInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export type UpdateEventPersistenceInput = Partial<CreateEventPersistenceInput>;

export interface EventQueryFilter {
  minDateTimeExclusive?: Date;
  minDateTimeInclusive?: Date;
  maxDateTimeInclusive?: Date;
  minPricePaise?: number;
  maxPricePaise?: number;
  category?: EventCategory;
  namePattern?: string;
  venuePattern?: string;
  keywordPattern?: string;
}

export interface EventQueryOptions {
  page: number;
  limit: number;
  sortBy: EventSortField;
  sortOrder: SortOrder;
}

export interface IEventRepository {
  create(input: CreateEventPersistenceInput): Promise<EventRecord>;
  findById(id: string, session?: TransactionSession): Promise<EventRecord | null>;
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  findMany(
    filter: EventQueryFilter,
    options: EventQueryOptions,
  ): Promise<{ items: EventRecord[]; totalItems: number }>;
  updateById(id: string, input: UpdateEventPersistenceInput): Promise<EventRecord | null>;
  deleteById(id: string, session?: TransactionSession): Promise<boolean>;
  reserveSeats(
    eventId: string,
    tickets: number,
    minDateTimeExclusive: Date,
    session?: TransactionSession,
  ): Promise<EventRecord | null>;
  restoreSeats(
    eventId: string,
    tickets: number,
    minDateTimeExclusive: Date,
    session?: TransactionSession,
  ): Promise<EventRecord | null>;
  addSeats(
    eventId: string,
    seats: number,
    session?: TransactionSession,
  ): Promise<EventRecord | null>;
}

const SORT_FIELD_MAP: Record<EventSortField, string> = {
  dateTime: 'dateTime',
  ticketPrice: 'ticketPricePaise',
  name: 'name',
  createdAt: 'createdAt',
};

function toEventRecord(doc: EventDocument): EventRecord {
  return {
    id: doc._id.toString(),
    eventCode: doc.eventCode,
    name: doc.name,
    description: doc.description,
    venue: doc.venue,
    category: doc.category,
    dateTime: doc.dateTime,
    ticketPrice: fromPaise(doc.ticketPricePaise),
    ticketPricePaise: doc.ticketPricePaise,
    seatsAvailable: doc.seatsAvailable,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function buildMongoFilter(filter: EventQueryFilter): Record<string, unknown> {
  const conditions: Record<string, unknown>[] = [];

  const dateBounds: Record<string, Date> = {};
  if (filter.minDateTimeExclusive) {
    dateBounds.$gt = filter.minDateTimeExclusive;
  }
  if (filter.minDateTimeInclusive) {
    dateBounds.$gte = filter.minDateTimeInclusive;
  }
  if (filter.maxDateTimeInclusive) {
    dateBounds.$lte = filter.maxDateTimeInclusive;
  }
  if (Object.keys(dateBounds).length > 0) {
    conditions.push({ dateTime: dateBounds });
  }

  const priceBounds: Record<string, number> = {};
  if (filter.minPricePaise !== undefined) {
    priceBounds.$gte = filter.minPricePaise;
  }
  if (filter.maxPricePaise !== undefined) {
    priceBounds.$lte = filter.maxPricePaise;
  }
  if (Object.keys(priceBounds).length > 0) {
    conditions.push({ ticketPricePaise: priceBounds });
  }

  if (filter.category) {
    conditions.push({ category: filter.category });
  }

  if (filter.namePattern) {
    conditions.push({ name: { $regex: new RegExp(filter.namePattern, 'i') } });
  }

  if (filter.venuePattern) {
    conditions.push({ venue: { $regex: new RegExp(filter.venuePattern, 'i') } });
  }

  if (filter.keywordPattern) {
    const keywordRegex = new RegExp(filter.keywordPattern, 'i');
    conditions.push({
      $or: [{ name: { $regex: keywordRegex } }, { venue: { $regex: keywordRegex } }],
    });
  }

  if (conditions.length === 0) {
    return {};
  }
  if (conditions.length === 1) {
    return conditions[0]!;
  }
  return { $and: conditions };
}

export class MongooseEventRepository implements IEventRepository {
  async create(input: CreateEventPersistenceInput): Promise<EventRecord> {
    try {
      const created = await Event.create(input);
      return toEventRecord(created);
    } catch (err) {
      if (isMongoDuplicateKeyError(err)) {
        throw new ConflictError('An event with this eventCode already exists');
      }
      throw err;
    }
  }

  async findById(id: string, session?: TransactionSession): Promise<EventRecord | null> {
    const query = Event.findById(id);
    if (session) {
      query.session(session as ClientSession);
    }
    const doc = await query;
    return doc ? toEventRecord(doc) : null;
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const doc = await Event.findOne({ eventCode: eventCode.trim().toUpperCase() });
    return doc ? toEventRecord(doc) : null;
  }

  async findMany(
    filter: EventQueryFilter,
    options: EventQueryOptions,
  ): Promise<{ items: EventRecord[]; totalItems: number }> {
    const mongoFilter = buildMongoFilter(filter);
    const sortField = SORT_FIELD_MAP[options.sortBy];
    const sortDir: MongooseSortOrder = options.sortOrder === 'desc' ? -1 : 1;
    const skip = (options.page - 1) * options.limit;

    const [docs, totalItems] = await Promise.all([
      Event.find(mongoFilter)
        .sort({ [sortField]: sortDir, _id: sortDir })
        .skip(skip)
        .limit(options.limit),
      Event.countDocuments(mongoFilter),
    ]);

    return {
      items: docs.map(toEventRecord),
      totalItems,
    };
  }

  async updateById(id: string, input: UpdateEventPersistenceInput): Promise<EventRecord | null> {
    try {
      const updated = await Event.findByIdAndUpdate(
        id,
        { $set: input },
        { returnDocument: 'after', runValidators: true },
      );
      return updated ? toEventRecord(updated) : null;
    } catch (err) {
      if (isMongoDuplicateKeyError(err)) {
        throw new ConflictError('An event with this eventCode already exists');
      }
      throw err;
    }
  }

  async deleteById(id: string, session?: TransactionSession): Promise<boolean> {
    const deleted = await Event.findByIdAndDelete(id, session ? { session: session as ClientSession } : {});
    return deleted !== null;
  }

  async reserveSeats(
    eventId: string,
    tickets: number,
    minDateTimeExclusive: Date,
    session?: TransactionSession,
  ): Promise<EventRecord | null> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      return null;
    }

    const updated = await Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: minDateTimeExclusive },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      {
        returnDocument: 'after',
        ...(session ? { session: session as ClientSession } : {}),
      },
    );

    return updated ? toEventRecord(updated) : null;
  }

  async restoreSeats(
    eventId: string,
    tickets: number,
    minDateTimeExclusive: Date,
    session?: TransactionSession,
  ): Promise<EventRecord | null> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      return null;
    }

    const updated = await Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: minDateTimeExclusive },
      },
      { $inc: { seatsAvailable: tickets } },
      {
        returnDocument: 'after',
        ...(session ? { session: session as ClientSession } : {}),
      },
    );

    return updated ? toEventRecord(updated) : null;
  }

  async addSeats(
    eventId: string,
    seats: number,
    session?: TransactionSession,
  ): Promise<EventRecord | null> {
    const updated = await Event.findOneAndUpdate(
      { _id: eventId, seatsAvailable: { $lte: Number.MAX_SAFE_INTEGER - seats } },
      { $inc: { seatsAvailable: seats } },
      {
        returnDocument: 'after',
        ...(session ? { session: session as ClientSession } : {}),
      },
    );

    return updated ? toEventRecord(updated) : null;
  }
}
