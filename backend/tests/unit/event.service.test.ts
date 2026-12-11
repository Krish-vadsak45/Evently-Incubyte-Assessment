import { describe, expect, it, vi } from 'vitest';
import { BadRequestError, ConflictError, NotFoundError } from '../../src/errors/AppError.js';
import { IBookingRepository } from '../../src/repositories/booking.repository.js';
import { EventRecord, IEventRepository } from '../../src/repositories/event.repository.js';
import { EventService } from '../../src/services/event.service.js';

describe('EventService (Unit)', () => {
  const fixedNow = new Date('2027-01-10T10:00:00.000Z');
  const futureDate = new Date('2027-06-15T14:30:00.000Z');
  const pastDate = new Date('2026-12-01T10:00:00.000Z');

  function makeEventRecord(overrides: Partial<EventRecord> = {}): EventRecord {
    return {
      id: '507f1f77bcf86cd799439011',
      eventCode: 'EVT-2027-001',
      name: 'Bengaluru Jazz Night',
      description: 'Live jazz quartet evening at Chowdiah Memorial Hall.',
      venue: 'Chowdiah Memorial Hall',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 1250.5,
      ticketPricePaise: 125050,
      seatsAvailable: 150,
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
    const service = new EventService(eventRepo, bookingRepo, () => fixedNow);
    return { eventRepo, bookingRepo, service };
  }

  describe('createEvent', () => {
    it('converts INR ticketPrice to integer paise and creates upcoming event', async () => {
      const { eventRepo, service } = createMocks();
      const created = makeEventRecord();
      vi.mocked(eventRepo.findByEventCode).mockResolvedValue(null);
      vi.mocked(eventRepo.create).mockResolvedValue(created);

      const result = await service.createEvent({
        eventCode: 'EVT-2027-001',
        name: 'Bengaluru Jazz Night',
        description: 'Live jazz quartet evening at Chowdiah Memorial Hall.',
        venue: 'Chowdiah Memorial Hall',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 1250.5,
        seatsAvailable: 150,
      });

      expect(eventRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'EVT-2027-001',
          ticketPricePaise: 125050,
          seatsAvailable: 150,
        }),
      );
      expect(result.ticketPrice).toBe(1250.5);
    });

    it('rejects creating an event in the past with BadRequestError', async () => {
      const { eventRepo, service } = createMocks();

      await expect(
        service.createEvent({
          eventCode: 'EVT-PAST',
          name: 'Past Show',
          description: 'An event already in the past.',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: pastDate,
          ticketPrice: 500,
          seatsAvailable: 50,
        }),
      ).rejects.toBeInstanceOf(BadRequestError);

      expect(eventRepo.create).not.toHaveBeenCalled();
    });

    it('rejects duplicate eventCode with ConflictError', async () => {
      const { eventRepo, service } = createMocks();
      vi.mocked(eventRepo.findByEventCode).mockResolvedValue(makeEventRecord());

      await expect(
        service.createEvent({
          eventCode: 'EVT-2027-001',
          name: 'Another Show',
          description: 'Duplicate event code test description.',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: futureDate,
          ticketPrice: 500,
          seatsAvailable: 50,
        }),
      ).rejects.toBeInstanceOf(ConflictError);

      expect(eventRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('getEventById', () => {
    it('returns event when found and throws NotFoundError when absent', async () => {
      const { eventRepo, service } = createMocks();
      const record = makeEventRecord();
      vi.mocked(eventRepo.findById).mockResolvedValueOnce(record).mockResolvedValueOnce(null);

      await expect(service.getEventById(record.id)).resolves.toEqual(record);
      await expect(service.getEventById(record.id)).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('listUpcomingEvents & searchEvents', () => {
    it('lists only upcoming events (dateTime > now) with pagination metadata', async () => {
      const { eventRepo, service } = createMocks();
      const items = [makeEventRecord()];
      vi.mocked(eventRepo.findMany).mockResolvedValue({ items, totalItems: 25 });

      const result = await service.listUpcomingEvents({
        page: 2,
        limit: 10,
        sortBy: 'dateTime',
        sortOrder: 'asc',
      });

      expect(eventRepo.findMany).toHaveBeenCalledWith(
        { minDateTimeExclusive: fixedNow },
        { page: 2, limit: 10, sortBy: 'dateTime', sortOrder: 'asc' },
      );
      expect(result.events).toEqual(items);
      expect(result.pagination).toEqual({
        page: 2,
        limit: 10,
        totalItems: 25,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: true,
      });
    });

    it('builds escaped regex filters and paise price bounds for searchEvents', async () => {
      const { eventRepo, service } = createMocks();
      vi.mocked(eventRepo.findMany).mockResolvedValue({ items: [], totalItems: 0 });

      await service.searchEvents({
        q: 'Rock (Live)',
        name: 'Jazz',
        venue: 'Arena [1]',
        category: 'concert',
        startDate: futureDate,
        endDate: new Date('2027-12-31T00:00:00.000Z'),
        minPrice: 100.25,
        maxPrice: 2000,
        includePast: false,
        page: 1,
        limit: 10,
        sortBy: 'ticketPrice',
        sortOrder: 'desc',
      });

      expect(eventRepo.findMany).toHaveBeenCalledWith(
        {
          minDateTimeExclusive: fixedNow,
          minDateTimeInclusive: futureDate,
          maxDateTimeInclusive: new Date('2027-12-31T00:00:00.000Z'),
          minPricePaise: 10025,
          maxPricePaise: 200000,
          category: 'concert',
          namePattern: 'Jazz',
          venuePattern: 'Arena \\[1\\]',
          keywordPattern: 'Rock \\(Live\\)',
        },
        { page: 1, limit: 10, sortBy: 'ticketPrice', sortOrder: 'desc' },
      );
    });

    it('omits minDateTimeExclusive only when includePast is true', async () => {
      const { eventRepo, service } = createMocks();
      vi.mocked(eventRepo.findMany).mockResolvedValue({ items: [], totalItems: 0 });

      await service.searchEvents({
        includePast: true,
        page: 1,
        limit: 10,
        sortBy: 'dateTime',
        sortOrder: 'asc',
      });

      const filterArg = vi.mocked(eventRepo.findMany).mock.calls[0]?.[0];
      expect(filterArg?.minDateTimeExclusive).toBeUndefined();
    });
  });

  describe('updateEvent', () => {
    it('updates event price in paise without touching bookings and rejects duplicate eventCode', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      const existing = makeEventRecord();
      const updated = makeEventRecord({ ticketPrice: 1500, ticketPricePaise: 150000 });
      vi.mocked(eventRepo.findById).mockResolvedValue(existing);
      vi.mocked(eventRepo.updateById).mockResolvedValue(updated);

      const res = await service.updateEvent(existing.id, { ticketPrice: 1500 });
      expect(eventRepo.updateById).toHaveBeenCalledWith(existing.id, {
        ticketPricePaise: 150000,
      });
      expect(res.ticketPrice).toBe(1500);
      expect(bookingRepo.hasConfirmedBookingsForEvent).not.toHaveBeenCalled();

      vi.mocked(eventRepo.findByEventCode).mockResolvedValue(
        makeEventRecord({ id: '507f1f77bcf86cd799439099', eventCode: 'EVT-OTHER' }),
      );
      await expect(
        service.updateEvent(existing.id, { eventCode: 'EVT-OTHER' }),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    it('rejects moving event dateTime to the past when confirmed bookings exist', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      const existing = makeEventRecord();
      vi.mocked(eventRepo.findById).mockResolvedValue(existing);
      vi.mocked(bookingRepo.hasConfirmedBookingsForEvent).mockResolvedValue(true);

      await expect(
        service.updateEvent(existing.id, { dateTime: pastDate }),
      ).rejects.toBeInstanceOf(ConflictError);

      expect(eventRepo.updateById).not.toHaveBeenCalled();
    });
  });

  describe('deleteEvent', () => {
    it('prevents deletion with ConflictError when any booking references the event', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      const existing = makeEventRecord();
      vi.mocked(eventRepo.findById).mockResolvedValue(existing);
      vi.mocked(bookingRepo.existsForEvent).mockResolvedValue(true);

      await expect(service.deleteEvent(existing.id)).rejects.toBeInstanceOf(ConflictError);
      expect(eventRepo.deleteById).not.toHaveBeenCalled();
    });

    it('deletes event when zero bookings exist and throws NotFoundError if event is absent', async () => {
      const { eventRepo, bookingRepo, service } = createMocks();
      const existing = makeEventRecord();
      vi.mocked(eventRepo.findById).mockResolvedValueOnce(existing).mockResolvedValueOnce(null);
      vi.mocked(bookingRepo.existsForEvent).mockResolvedValue(false);
      vi.mocked(eventRepo.deleteById).mockResolvedValue(true);

      await expect(service.deleteEvent(existing.id)).resolves.toBeUndefined();
      expect(eventRepo.deleteById).toHaveBeenCalledWith(existing.id);

      await expect(service.deleteEvent(existing.id)).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('addSeats', () => {
    it('atomically increments seats and returns the updated event for upcoming and past events', async () => {
      const { eventRepo, service } = createMocks();
      const updatedUpcoming = makeEventRecord({ seatsAvailable: 200 });
      const updatedPast = makeEventRecord({ dateTime: pastDate, seatsAvailable: 80 });

      vi.mocked(eventRepo.addSeats)
        .mockResolvedValueOnce(updatedUpcoming)
        .mockResolvedValueOnce(updatedPast);

      const res1 = await service.addSeats(updatedUpcoming.id, 50);
      expect(eventRepo.addSeats).toHaveBeenNthCalledWith(1, updatedUpcoming.id, 50);
      expect(res1.seatsAvailable).toBe(200);

      const res2 = await service.addSeats(updatedPast.id, 30);
      expect(eventRepo.addSeats).toHaveBeenNthCalledWith(2, updatedPast.id, 30);
      expect(res2.seatsAvailable).toBe(80);
    });

    it('throws NotFoundError (404) when event does not exist', async () => {
      const { eventRepo, service } = createMocks();
      vi.mocked(eventRepo.addSeats).mockResolvedValue(null);

      await expect(service.addSeats('507f1f77bcf86cd799439011', 25)).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });
});
