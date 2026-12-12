import { describe, expect, it, vi } from 'vitest';
import { ITransactionRunner, TransactionSession } from '../../src/config/transaction.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../src/errors/AppError.js';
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
      addSeats: vi.fn(),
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
    it('throws BadRequestError (400) before persisting booking when totalPricePaise overflows MAX_SAFE_INTEGER', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      const overflowUnitPaise = Math.floor(Number.MAX_SAFE_INTEGER / 2) + 1;
      const reservedEvent = makeEventRecord({
        seatsAvailable: 8,
        ticketPrice: overflowUnitPaise / 100,
        ticketPricePaise: overflowUnitPaise,
      });

      vi.mocked(eventRepo.reserveSeats).mockResolvedValue(reservedEvent);

      await expect(
        service.bookTickets('507f1f77bcf86cd799439033', reservedEvent.id, 2),
      ).rejects.toBeInstanceOf(BadRequestError);

      expect(bookingRepo.createBooking).not.toHaveBeenCalled();
    });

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

  describe('cancelBooking', () => {
    const ownerId = '507f1f77bcf86cd799439033';
    const otherUserId = '507f1f77bcf86cd799439099';
    const bookingId = '507f1f77bcf86cd799439022';
    const eventId = '507f1f77bcf86cd799439011';

    it('cancels confirmed booking, sets cancelledAt, and restores exact tickets using same session', async () => {
      const { eventRepo, bookingRepo, txRunner, service } = createMocks();
      const cancelledRecord = makeBookingRecord({
        tickets: 4,
        status: 'cancelled',
        cancelledAt: fixedNow,
      });
      const restoredEvent = makeEventRecord({ seatsAvailable: 14 });

      vi.mocked(bookingRepo.cancelConfirmedBooking).mockResolvedValue(cancelledRecord);
      vi.mocked(eventRepo.restoreSeats).mockResolvedValue(restoredEvent);

      const result = await service.cancelBooking(bookingId, ownerId);

      expect(txRunner.runInTransaction).toHaveBeenCalledTimes(1);
      expect(bookingRepo.cancelConfirmedBooking).toHaveBeenCalledWith(
        bookingId,
        ownerId,
        fixedNow,
        fakeSession,
      );
      expect(eventRepo.restoreSeats).toHaveBeenCalledWith(
        cancelledRecord.eventId,
        4,
        fixedNow,
        fakeSession,
      );
      expect(result.booking.status).toBe('cancelled');
      expect(result.booking.cancelledAt).toEqual(fixedNow);
      expect(result.event.seatsAvailable).toBe(14);
    });

    it('throws NotFoundError (404) when booking does not exist', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(bookingRepo.cancelConfirmedBooking).mockResolvedValue(null);
      vi.mocked(bookingRepo.findById).mockResolvedValue(null);

      await expect(service.cancelBooking(bookingId, ownerId)).rejects.toBeInstanceOf(NotFoundError);
      expect(bookingRepo.findById).toHaveBeenCalledWith(bookingId, fakeSession);
      expect(eventRepo.restoreSeats).not.toHaveBeenCalled();
    });

    it('throws ForbiddenError (403) when booking belongs to a different user', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(bookingRepo.cancelConfirmedBooking).mockResolvedValue(null);
      vi.mocked(bookingRepo.findById).mockResolvedValue(
        makeBookingRecord({ userId: otherUserId, status: 'confirmed' }),
      );

      await expect(service.cancelBooking(bookingId, ownerId)).rejects.toBeInstanceOf(
        ForbiddenError,
      );
      expect(eventRepo.restoreSeats).not.toHaveBeenCalled();
    });

    it('throws ConflictError (409) when booking is already cancelled or lost concurrent transition', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(bookingRepo.cancelConfirmedBooking).mockResolvedValue(null);
      vi.mocked(bookingRepo.findById).mockResolvedValue(
        makeBookingRecord({ userId: ownerId, status: 'cancelled', cancelledAt: fixedNow }),
      );

      await expect(service.cancelBooking(bookingId, ownerId)).rejects.toBeInstanceOf(ConflictError);
      expect(eventRepo.restoreSeats).not.toHaveBeenCalled();
    });

    it('throws BadRequestError (400) when event has already started or reached start boundary', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      const cancelledRecord = makeBookingRecord({ status: 'cancelled', cancelledAt: fixedNow });
      vi.mocked(bookingRepo.cancelConfirmedBooking).mockResolvedValue(cancelledRecord);
      vi.mocked(eventRepo.restoreSeats).mockResolvedValue(null);

      // Past event
      vi.mocked(eventRepo.findById).mockResolvedValueOnce(
        makeEventRecord({ id: eventId, dateTime: pastDate }),
      );
      await expect(service.cancelBooking(bookingId, ownerId)).rejects.toBeInstanceOf(
        BadRequestError,
      );
      expect(eventRepo.findById).toHaveBeenCalledWith(eventId, fakeSession);

      // Exact start-time boundary (event.dateTime === now)
      vi.mocked(eventRepo.findById).mockResolvedValueOnce(
        makeEventRecord({ id: eventId, dateTime: fixedNow }),
      );
      await expect(service.cancelBooking(bookingId, ownerId)).rejects.toBeInstanceOf(
        BadRequestError,
      );
    });

    it('throws NotFoundError (404) when associated event is missing during seat restoration', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(bookingRepo.cancelConfirmedBooking).mockResolvedValue(
        makeBookingRecord({ status: 'cancelled', cancelledAt: fixedNow }),
      );
      vi.mocked(eventRepo.restoreSeats).mockResolvedValue(null);
      vi.mocked(eventRepo.findById).mockResolvedValue(null);

      await expect(service.cancelBooking(bookingId, ownerId)).rejects.toBeInstanceOf(NotFoundError);
    });

    it('propagates restoration failure and unexpected DB errors so transaction rolls back', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      vi.mocked(bookingRepo.cancelConfirmedBooking).mockResolvedValue(
        makeBookingRecord({ status: 'cancelled', cancelledAt: fixedNow }),
      );
      vi.mocked(eventRepo.restoreSeats).mockRejectedValue(new Error('Seat restore DB error'));

      await expect(service.cancelBooking(bookingId, ownerId)).rejects.toThrow(
        'Seat restore DB error',
      );

      vi.mocked(bookingRepo.cancelConfirmedBooking).mockRejectedValue(
        new Error('Unexpected connection drop'),
      );
      await expect(service.cancelBooking(bookingId, ownerId)).rejects.toThrow(
        'Unexpected connection drop',
      );
    });

    it('refreshes cancellation timestamp when the transaction callback is retried', async () => {
      const retryTime1 = new Date('2027-01-10T10:00:00.000Z');
      const retryTime2 = new Date('2027-01-10T10:00:01.000Z');
      const nowProvider = vi
        .fn<() => Date>()
        .mockReturnValueOnce(retryTime1)
        .mockReturnValueOnce(retryTime2);

      const { eventRepo, bookingRepo } = createMocks();
      let attempts = 0;
      const retryingTxRunner: ITransactionRunner = {
        runInTransaction: vi.fn(async (work) => {
          attempts += 1;
          try {
            return await work(fakeSession);
          } catch {
            attempts += 1;
            return work(fakeSession);
          }
        }),
      };

      vi.mocked(bookingRepo.cancelConfirmedBooking)
        .mockRejectedValueOnce(new Error('TransientWriteConflict'))
        .mockResolvedValueOnce(
          makeBookingRecord({ tickets: 2, status: 'cancelled', cancelledAt: retryTime2 }),
        );
      vi.mocked(eventRepo.restoreSeats).mockResolvedValue(makeEventRecord({ seatsAvailable: 12 }));

      const retryingService = new BookingService(
        eventRepo,
        bookingRepo,
        retryingTxRunner,
        nowProvider,
      );

      const result = await retryingService.cancelBooking(bookingId, ownerId);

      expect(attempts).toBe(2);
      expect(bookingRepo.cancelConfirmedBooking).toHaveBeenNthCalledWith(
        1,
        bookingId,
        ownerId,
        retryTime1,
        fakeSession,
      );
      expect(bookingRepo.cancelConfirmedBooking).toHaveBeenNthCalledWith(
        2,
        bookingId,
        ownerId,
        retryTime2,
        fakeSession,
      );
      expect(eventRepo.restoreSeats).toHaveBeenCalledWith(eventId, 2, retryTime2, fakeSession);
      expect(result.booking.cancelledAt).toEqual(retryTime2);
    });
  });
});
