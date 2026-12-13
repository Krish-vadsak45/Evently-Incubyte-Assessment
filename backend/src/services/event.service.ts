import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError.js';
import { ITransactionRunner } from '../config/transaction.js';
import { IBookingRepository } from '../repositories/booking.repository.js';
import {
  EventQueryFilter,
  EventRecord,
  IEventRepository,
  UpdateEventPersistenceInput,
} from '../repositories/event.repository.js';
import { toPaise } from '../utils/money.js';
import { escapeRegex } from '../utils/regex.js';
import {
  CreateEventInput,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator.js';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedEventsResult {
  events: EventRecord[];
  pagination: PaginationMeta;
}

export class EventService {
  constructor(
    private readonly eventRepository: IEventRepository,
    private readonly bookingRepository: IBookingRepository,
    private readonly nowProvider: () => Date = () => new Date(),
    private readonly transactionRunner?: ITransactionRunner,
  ) {}

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    const now = this.nowProvider();
    if (input.dateTime.getTime() <= now.getTime()) {
      throw new BadRequestError('Event dateTime must be in the future');
    }

    const normalizedCode = input.eventCode.trim().toUpperCase();
    const existing = await this.eventRepository.findByEventCode(normalizedCode);
    if (existing) {
      throw new ConflictError('An event with this eventCode already exists');
    }

    return this.eventRepository.create({
      eventCode: normalizedCode,
      name: input.name.trim(),
      description: input.description.trim(),
      venue: input.venue.trim(),
      category: input.category,
      dateTime: input.dateTime,
      ticketPricePaise: toPaise(input.ticketPrice),
      seatsAvailable: input.seatsAvailable,
    });
  }

  async getEventById(id: string): Promise<EventRecord> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async listUpcomingEvents(query: ListEventsQuery): Promise<PaginatedEventsResult> {
    const filter: EventQueryFilter = {
      minDateTimeExclusive: this.nowProvider(),
    };

    const { items, totalItems } = await this.eventRepository.findMany(filter, {
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    return this.buildPaginatedResult(items, totalItems, query.page, query.limit);
  }

  async searchEvents(query: SearchEventsQuery): Promise<PaginatedEventsResult> {
    const filter: EventQueryFilter = {};

    if (!query.includePast) {
      filter.minDateTimeExclusive = this.nowProvider();
    }
    if (query.startDate) {
      filter.minDateTimeInclusive = query.startDate;
    }
    if (query.endDate) {
      filter.maxDateTimeInclusive = query.endDate;
    }
    if (query.minPrice !== undefined) {
      filter.minPricePaise = toPaise(query.minPrice);
    }
    if (query.maxPrice !== undefined) {
      filter.maxPricePaise = toPaise(query.maxPrice);
    }
    if (query.category) {
      filter.category = query.category;
    }
    if (query.name) {
      filter.namePattern = escapeRegex(query.name);
    }
    if (query.venue) {
      filter.venuePattern = escapeRegex(query.venue);
    }
    if (query.q) {
      filter.keywordPattern = escapeRegex(query.q);
    }

    const { items, totalItems } = await this.eventRepository.findMany(filter, {
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    return this.buildPaginatedResult(items, totalItems, query.page, query.limit);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = await this.getEventById(id);

    if (input.eventCode !== undefined) {
      const normalizedCode = input.eventCode.trim().toUpperCase();
      if (normalizedCode !== existing.eventCode) {
        const conflicting = await this.eventRepository.findByEventCode(normalizedCode);
        if (conflicting && conflicting.id !== id) {
          throw new ConflictError('An event with this eventCode already exists');
        }
      }
    }

    if (input.dateTime !== undefined && input.dateTime.getTime() <= this.nowProvider().getTime()) {
      const hasConfirmed = await this.bookingRepository.hasConfirmedBookingsForEvent(id);
      if (hasConfirmed) {
        throw new ConflictError(
          'Cannot move event dateTime to the past when confirmed bookings exist',
        );
      }
    }

    const persistenceUpdate = this.buildUpdatePersistenceInput(input);

    const updated = await this.eventRepository.updateById(id, persistenceUpdate);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  async deleteEvent(id: string): Promise<void> {
    const deleteWithinSession = async (session?: unknown) => {
      const existing = session
        ? await this.eventRepository.findById(id, session)
        : await this.eventRepository.findById(id);
      if (!existing) throw new NotFoundError('Event not found');
      const hasBookings = session
        ? await this.bookingRepository.existsForEvent(id, session)
        : await this.bookingRepository.existsForEvent(id);
      if (hasBookings) {
        throw new ConflictError('Cannot delete event with existing booking history');
      }
      const deleted = session
        ? await this.eventRepository.deleteById(id, session)
        : await this.eventRepository.deleteById(id);
      if (!deleted) {
        throw new NotFoundError('Event not found');
      }
    };

    if (this.transactionRunner) {
      await this.transactionRunner.runInTransaction((session) => deleteWithinSession(session));
    } else {
      await deleteWithinSession();
    }
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    if (!Number.isSafeInteger(seats) || seats < 1) {
      throw new BadRequestError('Seats must be a positive safe integer');
    }
    const updated = await this.eventRepository.addSeats(id, seats);
    if (!updated) {
      const existing = await this.eventRepository.findById(id);
      if (!existing) throw new NotFoundError('Event not found');
      throw new ConflictError('Available seat total exceeds the maximum safe integer');
    }
    return updated;
  }

  private buildUpdatePersistenceInput(input: UpdateEventInput): UpdateEventPersistenceInput {
    const update: UpdateEventPersistenceInput = {};
    if (input.eventCode !== undefined) update.eventCode = input.eventCode.trim().toUpperCase();
    if (input.name !== undefined) update.name = input.name.trim();
    if (input.description !== undefined) update.description = input.description.trim();
    if (input.venue !== undefined) update.venue = input.venue.trim();
    if (input.category !== undefined) update.category = input.category;
    if (input.dateTime !== undefined) update.dateTime = input.dateTime;
    if (input.ticketPrice !== undefined) update.ticketPricePaise = toPaise(input.ticketPrice);
    if (input.seatsAvailable !== undefined) update.seatsAvailable = input.seatsAvailable;
    return update;
  }

  private buildPaginatedResult(
    events: EventRecord[],
    totalItems: number,
    page: number,
    limit: number,
  ): PaginatedEventsResult {
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
    return {
      events,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }
}
