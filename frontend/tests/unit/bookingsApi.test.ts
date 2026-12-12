import { afterEach, describe, expect, it, vi } from 'vitest';
import { bookTickets } from '../../src/api/bookings.api.js';
import { ApiError, apiClient } from '../../src/api/client.js';
import { BookTicketsResponse } from '../../src/types/booking.js';

describe('bookings.api (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls POST /events/:id/book with { tickets }, Bearer token, and AbortSignal without userId or price', async () => {
    const response: BookTicketsResponse = {
      booking: {
        id: 'bk-1',
        userId: 'u-1',
        eventId: 'evt-1',
        tickets: 3,
        ticketPriceAtBooking: 500,
        ticketPriceAtBookingPaise: 50000,
        totalPrice: 1500,
        totalPricePaise: 150000,
        bookingDate: '2027-01-01T10:00:00.000Z',
        status: 'confirmed',
        cancelledAt: null,
        createdAt: '2027-01-01T10:00:00.000Z',
        updatedAt: '2027-01-01T10:00:00.000Z',
      },
      event: {
        id: 'evt-1',
        eventCode: 'EVT-1',
        name: 'Concert',
        venue: 'Mumbai',
        category: 'concert',
        dateTime: '2027-08-20T14:00:00.000Z',
        ticketPrice: 500,
        ticketPricePaise: 50000,
        seatsAvailable: 7,
      },
    };

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue(response);
    const controller = new AbortController();

    const result = await bookTickets('evt-1', 3, 'jwt-token', controller.signal);

    expect(result).toEqual(response);
    expect(postSpy).toHaveBeenCalledWith(
      '/events/evt-1/book',
      { tickets: 3 },
      { token: 'jwt-token', signal: controller.signal },
    );
  });

  it('propagates ApiError from apiClient', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      new ApiError('Insufficient seats available', 409, 'CONFLICT'),
    );

    await expect(bookTickets('evt-1', 5, 'jwt-token')).rejects.toMatchObject({
      status: 409,
      code: 'CONFLICT',
      message: 'Insufficient seats available',
    });
  });
});
