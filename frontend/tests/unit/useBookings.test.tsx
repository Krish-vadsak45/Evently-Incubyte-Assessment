import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../../src/api/bookings.api.js';
import { ApiError } from '../../src/api/client.js';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import {
  bookingKeys,
  useCancelBookingMutation,
  useMyBookingsQuery,
} from '../../src/hooks/useBookings.js';
import { eventKeys } from '../../src/hooks/useEvents.js';
import { CancelBookingResponse, PaginatedBookingsResponse } from '../../src/types/booking.js';

function mockAuth(authenticated: boolean, userId = 'user-1') {
  vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
    user: authenticated
      ? {
          id: userId,
          name: 'User',
          email: 'user@evently.test',
          role: 'user',
          createdAt: '2026-01-01T00:00:00.000Z',
        }
      : null,
    token: authenticated ? 'jwt-token' : null,
    isAuthenticated: authenticated,
    isAdmin: false,
    isLoading: false,
    loginSession: vi.fn(),
    logout: vi.fn(),
  });
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe('useBookings hooks (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('disables useMyBookingsQuery when unauthenticated', () => {
    mockAuth(false);
    const getSpy = vi.spyOn(bookingsApi, 'getMyBookings');
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useMyBookingsQuery({ page: 1 }), {
      wrapper: createWrapper(queryClient),
    });

    expect(result.current.fetchStatus).toBe('idle');
    expect(getSpy).not.toHaveBeenCalled();
  });

  it('scopes useMyBookingsQuery key to user ID + normalized params and forwards AbortSignal', async () => {
    mockAuth(true, 'user-99');
    const sample: PaginatedBookingsResponse = {
      bookings: [],
      pagination: {
        page: 2,
        limit: 10,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
    const getSpy = vi.spyOn(bookingsApi, 'getMyBookings').mockResolvedValue(sample);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(
      () => useMyBookingsQuery({ page: 2, status: 'confirmed' }),
      { wrapper: createWrapper(queryClient) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getSpy).toHaveBeenCalledWith(
      {
        page: 2,
        limit: 10,
        sortBy: 'bookingDate',
        sortOrder: 'desc',
        status: 'confirmed',
      },
      'jwt-token',
      expect.any(AbortSignal),
    );

    const cached = queryClient.getQueryData(
      bookingKeys.meList('user-99', {
        page: 2,
        limit: 10,
        sortBy: 'bookingDate',
        sortOrder: 'desc',
        status: 'confirmed',
      }),
    );
    expect(cached).toEqual(sample);
  });

  it('useCancelBookingMutation invalidates user bookings, event lists, and affected event detail on success', async () => {
    mockAuth(true, 'user-1');
    const cancelRes: CancelBookingResponse = {
      booking: {
        id: 'bk-1',
        userId: 'user-1',
        eventId: 'evt-77',
        tickets: 2,
        ticketPriceAtBooking: 500,
        ticketPriceAtBookingPaise: 50000,
        totalPrice: 1000,
        totalPricePaise: 100000,
        bookingDate: '2027-01-01T10:00:00.000Z',
        status: 'cancelled',
        cancelledAt: '2027-01-02T10:00:00.000Z',
        createdAt: '2027-01-01T10:00:00.000Z',
        updatedAt: '2027-01-02T10:00:00.000Z',
      },
      event: {
        id: 'evt-77',
        eventCode: 'EVT-77',
        name: 'Rock Night',
        venue: 'Delhi',
        category: 'concert',
        dateTime: '2027-08-20T18:00:00.000Z',
        ticketPrice: 500,
        ticketPricePaise: 50000,
        seatsAvailable: 20,
      },
    };
    const cancelSpy = vi.spyOn(bookingsApi, 'cancelBooking').mockResolvedValue(cancelRes);
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const { result } = renderHook(() => useCancelBookingMutation(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync('bk-1');
    });

    expect(cancelSpy).toHaveBeenCalledWith('bk-1', 'jwt-token');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: bookingKeys.mePrefix('user-1') });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: eventKeys.lists() });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: eventKeys.detail('evt-77') });
  });

  it('useCancelBookingMutation does not invalidate queries on failure', async () => {
    mockAuth(true, 'user-1');
    vi.spyOn(bookingsApi, 'cancelBooking').mockRejectedValue(
      new ApiError('Booking is already cancelled', 409, 'CONFLICT'),
    );
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const { result } = renderHook(() => useCancelBookingMutation(), {
      wrapper: createWrapper(queryClient),
    });

    await expect(result.current.mutateAsync('bk-1')).rejects.toBeInstanceOf(ApiError);
    expect(invalidateSpy).not.toHaveBeenCalled();
  });
});
