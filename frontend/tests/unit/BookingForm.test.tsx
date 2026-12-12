import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../../src/api/bookings.api.js';
import { ApiError } from '../../src/api/client.js';
import { BookingForm } from '../../src/features/bookings/BookingForm.js';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import { bookingKeys } from '../../src/hooks/useBookings.js';
import { eventKeys } from '../../src/hooks/useEvents.js';
import { BookTicketsResponse } from '../../src/types/booking.js';
import { Event } from '../../src/types/event.js';

const futureEvent: Event = {
  id: 'evt-1',
  eventCode: 'EVT-101',
  name: 'Jazz Festival 2027',
  description: 'An evening of live jazz.',
  venue: 'Pune Amphitheatre',
  category: 'concert',
  dateTime: '2027-10-15T18:00:00.000Z',
  ticketPrice: 600,
  ticketPricePaise: 60000,
  seatsAvailable: 5,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function LoginProbe() {
  const location = useLocation();
  const state = location.state as { from?: { pathname: string } } | null;
  return <div>Login Route (from: {state?.from?.pathname ?? 'none'})</div>;
}

function mockAuth(authenticated: boolean) {
  vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
    user: authenticated
      ? {
          id: 'user-1',
          name: 'Buyer',
          email: 'buyer@evently.test',
          role: 'user',
          createdAt: '2026-01-01T00:00:00.000Z',
        }
      : null,
    token: authenticated ? 'valid-jwt-token' : null,
    isAuthenticated: authenticated,
    isAdmin: false,
    isLoading: false,
    loginSession: vi.fn(),
    logout: vi.fn(),
  });
}

function renderBookingForm(event: Event = futureEvent, queryClient?: QueryClient) {
  const client =
    queryClient ??
    new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

  return {
    queryClient: client,
    ...render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[`/events/${event.id}`]}>
          <Routes>
            <Route path="/events/:id" element={<BookingForm event={event} />} />
            <Route path="/login" element={<LoginProbe />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  };
}

describe('BookingForm (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prompts unauthenticated users to sign in and preserves destination state to /login', async () => {
    const user = userEvent.setup();
    mockAuth(false);

    renderBookingForm();

    expect(screen.getByText(/sign in to book tickets/i)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /sign in/i }));
    expect(screen.getByText('Login Route (from: /events/evt-1)')).toBeInTheDocument();
  });

  it('disables booking for sold-out and past events', () => {
    mockAuth(true);

    const { unmount } = renderBookingForm({ ...futureEvent, seatsAvailable: 0 });
    expect(screen.getByText(/sold out/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /confirm booking/i })).not.toBeInTheDocument();
    unmount();

    renderBookingForm({ ...futureEvent, dateTime: '2024-01-01T10:00:00.000Z' });
    expect(screen.getByText(/already started or ended/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /confirm booking/i })).not.toBeInTheDocument();
  });

  it('validates integer quantity bounds (min 1, max seatsAvailable) and prevents invalid submission', async () => {
    const user = userEvent.setup();
    mockAuth(true);
    const bookSpy = vi.spyOn(bookingsApi, 'bookTickets');

    renderBookingForm();

    const input = screen.getByLabelText(/number of tickets/i);
    fireEvent.change(input, { target: { value: '0' } });
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 1/i);
    expect(bookSpy).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: '6' } });
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/only 5 seats available/i);
    expect(bookSpy).not.toHaveBeenCalled();
  });

  it('submits valid booking, prevents duplicate clicks while pending, renders server paise receipt, and invalidates caches', async () => {
    const user = userEvent.setup();
    mockAuth(true);

    let resolveBooking!: (val: BookTicketsResponse) => void;
    const pending = new Promise<BookTicketsResponse>((resolve) => {
      resolveBooking = resolve;
    });
    const bookSpy = vi.spyOn(bookingsApi, 'bookTickets').mockReturnValue(pending);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    renderBookingForm(futureEvent, queryClient);

    const input = screen.getByLabelText(/number of tickets/i);
    fireEvent.change(input, { target: { value: '2' } });

    const submitBtn = screen.getByRole('button', { name: /confirm booking/i });
    await user.click(submitBtn);
    expect(submitBtn).toBeDisabled();
    await user.click(submitBtn);
    expect(bookSpy).toHaveBeenCalledTimes(1);
    expect(bookSpy).toHaveBeenCalledWith('evt-1', 2, 'valid-jwt-token');

    resolveBooking({
      booking: {
        id: 'bk-99',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        ticketPriceAtBooking: 550,
        ticketPriceAtBookingPaise: 55000,
        totalPrice: 1100,
        totalPricePaise: 110000,
        bookingDate: '2027-01-01T10:00:00.000Z',
        status: 'confirmed',
        cancelledAt: null,
        createdAt: '2027-01-01T10:00:00.000Z',
        updatedAt: '2027-01-01T10:00:00.000Z',
      },
      event: {
        id: 'evt-1',
        eventCode: 'EVT-101',
        name: 'Jazz Festival 2027',
        venue: 'Pune Amphitheatre',
        category: 'concert',
        dateTime: '2027-10-15T18:00:00.000Z',
        ticketPrice: 550,
        ticketPricePaise: 55000,
        seatsAvailable: 3,
      },
    });

    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
    expect(screen.getByText('bk-99')).toBeInTheDocument();
    expect(screen.getByText('₹550.00')).toBeInTheDocument();
    expect(screen.getByText('₹1,100.00')).toBeInTheDocument();
    expect(screen.getByText(/3 seats remaining/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: eventKeys.lists() });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: eventKeys.detail('evt-1') });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: bookingKeys.mePrefix('user-1') });
    });
  });

  it('displays 409 insufficient seats, 401 unauthorized, and network errors clearly', async () => {
    const user = userEvent.setup();
    mockAuth(true);

    vi.spyOn(bookingsApi, 'bookTickets')
      .mockRejectedValueOnce(new ApiError('Insufficient seats available', 409, 'CONFLICT'))
      .mockRejectedValueOnce(new ApiError('Authentication required', 401, 'UNAUTHORIZED'))
      .mockRejectedValueOnce(new ApiError('Unable to reach server', 0, 'NETWORK_ERROR'));

    renderBookingForm();

    const submitBtn = screen.getByRole('button', { name: /confirm booking/i });
    await user.click(submitBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /availability may have changed/i,
    );

    await user.click(submitBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(/session expired|sign in/i);

    await user.click(submitBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to reach server/i);
  });
});
