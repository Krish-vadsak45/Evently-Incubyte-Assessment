import { ITransactionRunner } from '../config/transaction.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors/AppError.js';
import {
  BookingEventSummary,
  BookingRecord,
  BookingWithEventRecord,
  IBookingRepository,
} from '../repositories/booking.repository.js';
import { EventRecord, IEventRepository } from '../repositories/event.repository.js';
import { calculateBookingTotalPaise } from '../utils/money.js';
import { ListMyBookingsQuery } from '../validators/booking.validator.js';
import { PaginationMeta } from './event.service.js';

export interface BookTicketsResult {
  booking: BookingRecord;
  event: BookingEventSummary;
}

export type CancelBookingResult = BookTicketsResult;

export interface PaginatedBookingsResult {
  bookings: BookingWithEventRecord[];
  pagination: PaginationMeta;
}

function toBookingEventSummary(event: EventRecord): BookingEventSummary {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    ticketPrice: event.ticketPrice,
    ticketPricePaise: event.ticketPricePaise,
    seatsAvailable: event.seatsAvailable,
  };
}

export class BookingService {
  constructor(
    private readonly eventRepository: IEventRepository,
    private readonly bookingRepository: IBookingRepository,
    private readonly transactionRunner: ITransactionRunner,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookTicketsResult> {
    return this.transactionRunner.runInTransaction(async (session) => {
      const now = this.nowProvider();
      const reservedEvent = await this.eventRepository.reserveSeats(
        eventId,
        tickets,
        now,
        session,
      );

      if (!reservedEvent) {
        const existing = await this.eventRepository.findById(eventId, session);
        if (!existing) {
          throw new NotFoundError('Event not found');
        }
        if (existing.dateTime.getTime() <= now.getTime()) {
          throw new BadRequestError('Cannot book tickets for a past event');
        }
        throw new ConflictError('Insufficient seats available');
      }

      const ticketPriceAtBookingPaise = reservedEvent.ticketPricePaise;
      const totalPricePaise = calculateBookingTotalPaise(ticketPriceAtBookingPaise, tickets);

      const booking = await this.bookingRepository.createBooking(
        {
          userId,
          eventId: reservedEvent.id,
          tickets,
          ticketPriceAtBookingPaise,
          totalPricePaise,
          bookingDate: now,
          status: 'confirmed',
        },
        session,
      );

      return {
        booking,
        event: toBookingEventSummary(reservedEvent),
      };
    });
  }

  async cancelBooking(bookingId: string, userId: string): Promise<CancelBookingResult> {
    return this.transactionRunner.runInTransaction(async (session) => {
      const now = this.nowProvider();
      const cancelledBooking = await this.bookingRepository.cancelConfirmedBooking(
        bookingId,
        userId,
        now,
        session,
      );

      if (!cancelledBooking) {
        const existing = await this.bookingRepository.findById(bookingId, session);
        if (!existing) {
          throw new NotFoundError('Booking not found');
        }
        if (existing.userId !== userId) {
          throw new ForbiddenError('You do not have permission to cancel this booking');
        }
        throw new ConflictError('Booking is already cancelled');
      }

      const restoredEvent = await this.eventRepository.restoreSeats(
        cancelledBooking.eventId,
        cancelledBooking.tickets,
        now,
        session,
      );

      if (!restoredEvent) {
        const existingEvent = await this.eventRepository.findById(
          cancelledBooking.eventId,
          session,
        );
        if (!existingEvent) {
          throw new NotFoundError('Event not found');
        }
        throw new BadRequestError('Cannot cancel booking after the event has started');
      }

      return {
        booking: cancelledBooking,
        event: toBookingEventSummary(restoredEvent),
      };
    });
  }

  async getUserBookings(
    userId: string,
    query: ListMyBookingsQuery,
  ): Promise<PaginatedBookingsResult> {
    const { items, totalItems } = await this.bookingRepository.findByUserId(userId, {
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      status: query.status,
    });

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / query.limit);

    return {
      bookings: items,
      pagination: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPrevPage: query.page > 1,
      },
    };
  }
}
