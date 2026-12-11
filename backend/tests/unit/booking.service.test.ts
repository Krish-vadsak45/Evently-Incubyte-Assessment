import { describe, expect, it, vi } from 'vitest';
import { ITransactionRunner, TransactionSession } from '../../src/config/transaction.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../src/errors/AppError.js';
import {
  BookingRecord,
  BookingWithEventRecord,
  IBookingRepository,
} from '../../src/repositories/booking.repository.js';
import { EventRecord, IEventRepository } from '../../src/repositories/event.repository.js';
import { BookingService } from '../../src/services/booking.service.js';

describe('BookingService (Unit)', () => {
  const fixedNow = new Date('2027-01-10T10:00:00.000Z');
  const futureDate = new Date('2027-06-15T14:30:00.000Z');
  const pastDate = new Date('2026-12-01T10:00:00.000Z');
  const fakeSession = { id: 'tx-session-1' } as TransactionSession;

  function makeEventRecord(overrides: Partial<EventRecord> = {}): EventRecord {
    return {
      id: '507f1f77bcf86cd799439011',
      eventCode: 'EVT-2027-001',
      name: 'Bengaluru Jazz Night',
      description: 'Live jazz quartet evening.',
      venue: 'Chowdiah Memorial Hall',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 19.99,
      ticketPricePaise: 1999,
      seatsAvailable: 10,
      createdAt: fixedNow,
      updatedAt: fixedNow,
      ...overrides,
    };
  }

  function makeBookingRecord(overrides: Partial<BookingRecord> = {}): BookingRecord {
    return {
      id: '507f1f77bcf86cd799439022',
      userId: '507f1f77bcf86cd799439033',
      eventId: '507f1f77bcf86cd799439011',
      tickets: 3,
      ticketPriceAtBooking: 19.99,
      ticketPriceAtBookingPaise: 1999,
      totalPrice: 59.97,
      totalPricePaise: 5997,
      bookingDate: fixedNow,
      status: 'confirmed',
      cancelledAt: null,
      createdAt: fixedNow,
      updatedAt: fixedNow,
      ...overrides,
    };
  }

  function createMocks() {
    const eventRepo: IEventRepository = {
      create: vi.fn(),
      findById: vi.fn(),
      findByEventCode: vi.fn(),
      findMany: vi.fn(),
      updateById: vi.fn(),
      deleteById: vi.fn(),
      reserveSeats: vi.fn(),
      restoreSeats: vi.fn(),
    };
    const bookingRepo: IBookingRepository = {
      existsForEvent: vi.fn(),
      hasConfirmedBookingsForEvent: vi.fn(),
      findById: vi.fn(),
      createBooking: vi.fn(),
      cancelConfirmedBooking: vi.fn(),
      findByUserId: vi.fn(),
    };
    const txRunner: ITransactionRunner = {
      runInTransaction: vi.fn(async (work) => work(fakeSession)),
    };
    const service = new BookingService(eventRepo, bookingRepo, txRunner, () => fixedNow);
    return { eventRepo, bookingRepo, txRunner, service };
  }

  describe('bookTickets', () => {
    it('reserves seats inside transaction, computes paise total without drift, and snapshots price', async () => {
      const { eventRepo, bookingRepo, txRunner, service } = createMocks();
      const reservedEvent = makeEventRecord({ seatsAvailable: 7, ticketPrice: 19.99, ticketPricePaise: 1999 });
      const createdBooking = makeBookingRecord();

      vi.mocked(eventRepo.reserveSeats).mockResolvedValue(reservedEvent);
      vi.mocked(bookingRepo.createBooking).mockResolvedValue(createdBooking);

      const result = await service.bookTickets(
        '507f1f77bcf86cd799439033',
        reservedEvent.id,
        3,
      );

      expect(txRunner.runInTransaction).toHaveBeenCalledTimes(1);
      expect(eventRepo.reserveSeats).toHaveBeenCalledWith(
        reservedEvent.id,
        3,
        fixedNow,
        fakeSession,
      );
      expect(bookingRepo.createBooking).toHaveBeenCalledWith(
        {
          userId: '507f1f77bcf86cd799439033',
          eventId: reservedEvent.id,
          tickets: 3,
          ticketPriceAtBookingPaise: 1999,
          totalPricePaise: 5997,
          bookingDate: fixedNow,
          status: 'confirmed',
        },
        fakeSession,
      );
      expect(result.booking.totalPrice).toBe(59.97);
      expect(result.booking.ticketPriceAtBookingPaise).toBe(1999);
      expect(result.event.seatsAvailable).toBe(7);
    });

    it('throws NotFoundError when event does not exist', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(eventRepo.reserveSeats).mockResolvedValue(null);
      vi.mocked(eventRepo.findById).mockResolvedValue(null);

      await expect(
        service.bookTickets('507f1f77bcf86cd799439033', '507f1f77bcf86cd799439011', 2),
      ).rejects.toBeInstanceOf(NotFoundError);
      expect(eventRepo.findById).toHaveBeenCalledWith('507f1f77bcf86cd799439011', fakeSession);
      expect(bookingRepo.createBooking).not.toHaveBeenCalled();
    });

    it('throws BadRequestError when attempting to book a past event', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(eventRepo.reserveSeats).mockResolvedValue(null);
      vi.mocked(eventRepo.findById).mockResolvedValue(
        makeEventRecord({ dateTime: pastDate, seatsAvailable: 50 }),
      );

      await expect(
        service.bookTickets('507f1f77bcf86cd799439033', '507f1f77bcf86cd799439011', 2),
      ).rejects.toBeInstanceOf(BadRequestError);
      expect(bookingRepo.createBooking).not.toHaveBeenCalled();
    });

    it('throws ConflictError when seats are insufficient', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(eventRepo.reserveSeats).mockResolvedValue(null);
      vi.mocked(eventRepo.findById).mockResolvedValue(
        makeEventRecord({ dateTime: futureDate, seatsAvailable: 1 }),
      );

      await expect(
        service.bookTickets('507f1f77bcf86cd799439033', '507f1f77bcf86cd799439011', 2),
      ).rejects.toBeInstanceOf(ConflictError);
      expect(bookingRepo.createBooking).not.toHaveBeenCalled();
    });

    it('propagates transaction errors if booking creation fails after seat reservation', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(eventRepo.reserveSeats).mockResolvedValue(makeEventRecord({ seatsAvailable: 8 }));
      vi.mocked(bookingRepo.createBooking).mockRejectedValue(new Error('DB write failure'));

      await expect(
        service.bookTickets('507f1f77bcf86cd799439033', '507f1f77bcf86cd799439011', 2),
      ).rejects.toThrow('DB write failure');
    });
  });

  describe('getUserBookings', () => {
    it('returns user-scoped paginated booking history with optional status filter', async () => {
      const { bookingRepo, service } = createMocks();
      const recordWithEvent: BookingWithEventRecord = {
        ...makeBookingRecord(),
        event: {
          id: '507f1f77bcf86cd799439011',
          eventCode: 'EVT-2027-001',
          name: 'Bengaluru Jazz Night',
          venue: 'Chowdiah Memorial Hall',
          category: 'concert',
          dateTime: futureDate,
          ticketPrice: 19.99,
          ticketPricePaise: 1999,
          seatsAvailable: 7,
        },
      };

      vi.mocked(bookingRepo.findByUserId).mockResolvedValue({
        items: [recordWithEvent],
        totalItems: 12,
      });

      const result = await service.getUserBookings('507f1f77bcf86cd799439033', {
        page: 2,
        limit: 5,
        sortBy: 'bookingDate',
        sortOrder: 'desc',
        status: 'confirmed',
      });

      expect(bookingRepo.findByUserId).toHaveBeenCalledWith('507f1f77bcf86cd799439033', {
        page: 2,
        limit: 5,
        sortBy: 'bookingDate',
        sortOrder: 'desc',
        status: 'confirmed',
      });
      expect(result.bookings).toEqual([recordWithEvent]);
      expect(result.pagination).toEqual({
        page: 2,
        limit: 5,
        totalItems: 12,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: true,
      });
    });
  });
});
