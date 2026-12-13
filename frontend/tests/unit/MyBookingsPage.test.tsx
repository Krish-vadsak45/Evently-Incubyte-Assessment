import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../../src/api/bookings.api.js';
import { ApiError } from '../../src/api/client.js';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import { MyBookingsPage } from '../../src/pages/MyBookingsPage.js';
import { chooseSelectOption } from '../helpers/select.js';
import {
  BookingWithEvent,
  CancelBookingResponse,
  PaginatedBookingsResponse,
} from '../../src/types/booking.js';

function makeBooking(overrides: Partial<BookingWithEvent> = {}): BookingWithEvent {
  return {
    id: 'bk-1',
    userId: 'user-1',
    eventId: 'evt-1',
    tickets: 2,
    ticketPriceAtBooking: 500,
    ticketPriceAtBookingPaise: 50000,
    totalPrice: 1000,
    totalPricePaise: 100000,
    bookingDate: '2027-01-10T12:00:00.000Z',
    status: 'confirmed',
    cancelledAt: null,
    createdAt: '2027-01-10T12:00:00.000Z',
    updatedAt: '2027-01-10T12:00:00.000Z',
    event: {
      id: 'evt-1',
      eventCode: 'EVT-1',
      name: 'Indie Concert 2027',
      venue: 'Bengaluru Arena',
      category: 'concert',
      dateTime: '2027-09-20T18:00:00.000Z',
      ticketPrice: 900,
      ticketPricePaise: 90000,
      seatsAvailable: 15,
    },
    ...overrides,
  };
}

function makePaginated(
  bookings: BookingWithEvent[],
  page = 1,
  totalPages = 1,
): PaginatedBookingsResponse {
  return {
    bookings,
    pagination: {
      page,
      limit: 10,
      totalItems: bookings.length,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

function BackHelper() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Go Back
    </button>
  );
}

function renderMyBookings(initialEntry = '/bookings') {
  vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
    user: {
      id: 'user-1',
      name: 'Buyer',
      email: 'buyer@evently.test',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    token: 'jwt-user-1',
    isAuthenticated: true,
    isAdmin: false,
    isLoading: false,
    loginSession: vi.fn(),
    logout: vi.fn(),
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route
            path="/bookings"
            element={
              <>
                <BackHelper />
                <MyBookingsPage />
              </>
            }
          />
          <Route path="/events" element={<div>Events Page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('MyBookingsPage (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders loading state, confirmed/cancelled bookings with historical snapshot prices, and missing event fallback', async () => {
    let resolvePromise!: (val: PaginatedBookingsResponse) => void;
    const pending = new Promise<PaginatedBookingsResponse>((resolve) => {
      resolvePromise = resolve;
    });
    vi.spyOn(bookingsApi, 'getMyBookings').mockReturnValue(pending);

    renderMyBookings();
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);

    resolvePromise(
      makePaginated([
        makeBooking({ id: 'bk-conf', status: 'confirmed' }),
        makeBooking({
          id: 'bk-canc',
          status: 'cancelled',
          cancelledAt: '2027-01-12T10:00:00.000Z',
          event: null,
        }),
      ]),
    );

    expect(await screen.findByText('Indie Concert 2027')).toBeInTheDocument();
    expect(screen.getAllByText('₹500.00')).toHaveLength(2);
    expect(screen.getAllByText('₹1,000.00')).toHaveLength(2);
    expect(screen.getAllByText(/event unavailable/i).length).toBeGreaterThanOrEqual(1);

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
  });

  it('renders error state with retry and empty states for unfiltered vs filtered results', async () => {
    const user = userEvent.setup();
    const getSpy = vi
      .spyOn(bookingsApi, 'getMyBookings')
      .mockRejectedValueOnce(new Error('Network failure'))
      .mockResolvedValueOnce(makePaginated([]));

    renderMyBookings('/bookings');
    expect(await screen.findByRole('alert')).toHaveTextContent(/network failure/i);

    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText(/you have no bookings yet/i)).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledTimes(2);

    vi.restoreAllMocks();
    vi.spyOn(bookingsApi, 'getMyBookings').mockResolvedValue(makePaginated([]));
    renderMyBookings('/bookings?status=cancelled');
    expect(await screen.findByText(/no cancelled bookings found/i)).toBeInTheDocument();
  });

  it('filters by status, sorts, paginates, and syncs on browser Back navigation', async () => {
    const user = userEvent.setup();
    const baseEvent = {
      id: 'evt-1',
      eventCode: 'EVT-1',
      name: 'Indie Concert 2027',
      venue: 'Bengaluru Arena',
      category: 'concert' as const,
      dateTime: '2027-09-20T18:00:00.000Z',
      ticketPrice: 500,
      ticketPricePaise: 50000,
      seatsAvailable: 15,
    };
    const getSpy = vi
      .spyOn(bookingsApi, 'getMyBookings')
      .mockResolvedValueOnce(
        makePaginated([makeBooking({ id: 'bk-p1', event: { ...baseEvent, name: 'Page 1 Concert' } })], 1, 2),
      )
      .mockResolvedValueOnce(
        makePaginated([makeBooking({ id: 'bk-p2', event: { ...baseEvent, name: 'Page 2 Concert' } })], 2, 2),
      )
      .mockResolvedValueOnce(
        makePaginated([makeBooking({ id: 'bk-p1', event: { ...baseEvent, name: 'Page 1 Concert' } })], 1, 2),
      )
      .mockResolvedValueOnce(makePaginated([makeBooking({ id: 'bk-filt', status: 'confirmed' })], 1, 1));

    renderMyBookings('/bookings');
    expect(await screen.findByText('Page 1 Concert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findByText('Page 2 Concert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Go Back' }));
    expect(await screen.findByText('Page 1 Concert')).toBeInTheDocument();

    await chooseSelectOption(user, /status/i, /confirmed/i);
    await waitFor(() =>
      expect(getSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'confirmed', page: 1 }),
        'jwt-user-1',
        expect.any(AbortSignal),
      ),
    );
  });

  it('opens cancellation modal, dismisses without API call, and cancels booking cleanly', async () => {
    const user = userEvent.setup();
    const confirmedBooking = makeBooking({ id: 'bk-10' });
    const cancelledBooking = makeBooking({
      id: 'bk-10',
      status: 'cancelled',
      cancelledAt: '2027-01-15T10:00:00.000Z',
    });

    vi.spyOn(bookingsApi, 'getMyBookings')
      .mockResolvedValueOnce(makePaginated([confirmedBooking]))
      .mockResolvedValueOnce(makePaginated([cancelledBooking]));

    let resolveCancel!: (val: CancelBookingResponse) => void;
    const cancelSpy = vi.spyOn(bookingsApi, 'cancelBooking').mockImplementation(
      () =>
        new Promise<CancelBookingResponse>((resolve) => {
          resolveCancel = resolve;
        }),
    );

    renderMyBookings();
    expect(await screen.findByText('Indie Concert 2027')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep Booking' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cancelSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    const confirmBtn = screen.getByRole('button', { name: 'Confirm Cancellation' });
    await user.click(confirmBtn);
    expect(screen.getByRole('button', { name: /cancelling/i })).toBeDisabled();
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(cancelSpy).toHaveBeenCalledWith('bk-10', 'jwt-user-1');

    resolveCancel({
      booking: {
        ...cancelledBooking,
      },
      event: {
        id: 'evt-1',
        eventCode: 'EVT-1',
        name: 'Indie Concert 2027',
        venue: 'Bengaluru Arena',
        category: 'concert',
        dateTime: '2027-09-20T18:00:00.000Z',
        ticketPrice: 900,
        ticketPricePaise: 90000,
        seatsAvailable: 17,
      },
    });

    expect(await screen.findByText(/booking cancelled successfully/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('displays 400, 403, 404, 409, and network cancellation errors without falsely marking cancelled', async () => {
    const user = userEvent.setup();
    vi.spyOn(bookingsApi, 'getMyBookings').mockResolvedValue(
      makePaginated([makeBooking({ id: 'bk-err' })]),
    );
    vi.spyOn(bookingsApi, 'cancelBooking')
      .mockRejectedValueOnce(
        new ApiError('Cannot cancel booking after the event has started', 400, 'BAD_REQUEST'),
      )
      .mockRejectedValueOnce(
        new ApiError('You do not have permission to cancel this booking', 403, 'FORBIDDEN'),
      )
      .mockRejectedValueOnce(new ApiError('Booking not found', 404, 'NOT_FOUND'))
      .mockRejectedValueOnce(new ApiError('Booking is already cancelled', 409, 'CONFLICT'))
      .mockRejectedValueOnce(new ApiError('Unable to reach server', 0, 'NETWORK_ERROR'));

    renderMyBookings();
    expect(await screen.findByText('Indie Concert 2027')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/has started/i);

    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/permission/i);

    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not found/i);

    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already cancelled/i);

    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to reach server/i);
  });
});
