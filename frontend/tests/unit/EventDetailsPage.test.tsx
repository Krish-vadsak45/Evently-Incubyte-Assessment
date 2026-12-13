import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../../src/api/bookings.api.js';
import { ApiError } from '../../src/api/client.js';
import * as eventsApi from '../../src/api/events.api.js';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import { EventDetailsPage } from '../../src/pages/EventDetailsPage.js';
import { Event } from '../../src/types/event.js';

const sampleEvent: Event = {
  id: 'evt-1',
  eventCode: 'EVT-TECH-1',
  name: 'Cloud Architecture Summit',
  description: 'Deep dive into distributed systems and resilient cloud design.',
  venue: 'Bengaluru Tech Park',
  category: 'conference',
  dateTime: '2027-11-12T09:30:00.000Z',
  ticketPrice: 1499,
  ticketPricePaise: 149900,
  seatsAvailable: 25,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderPage(initialEntry = '/events/evt-1') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/events" element={<div>Events List Page</div>} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('EventDetailsPage (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows loading state then renders event metadata and integrates BookingForm', async () => {
    const user = userEvent.setup();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: {
        id: 'u-1',
        name: 'User',
        email: 'u@evently.test',
        role: 'user',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      token: 'jwt-1',
      isAuthenticated: true,
      isAdmin: false,
      isLoading: false,
      loginSession: vi.fn(),
      logout: vi.fn(),
    });

    let resolveEvent!: (val: Event) => void;
    const pendingEvent = new Promise<Event>((resolve) => {
      resolveEvent = resolve;
    });
    const getByIdSpy = vi.spyOn(eventsApi, 'getEventById').mockReturnValue(pendingEvent);
    vi.spyOn(bookingsApi, 'bookTickets').mockResolvedValue({
      booking: {
        id: 'bk-1',
        userId: 'u-1',
        eventId: 'evt-1',
        tickets: 1,
        ticketPriceAtBooking: 1499,
        ticketPriceAtBookingPaise: 149900,
        totalPrice: 1499,
        totalPricePaise: 149900,
        bookingDate: '2027-01-01T00:00:00.000Z',
        status: 'confirmed',
        cancelledAt: null,
        createdAt: '2027-01-01T00:00:00.000Z',
        updatedAt: '2027-01-01T00:00:00.000Z',
      },
      event: {
        id: 'evt-1',
        eventCode: 'EVT-TECH-1',
        name: sampleEvent.name,
        venue: sampleEvent.venue,
        category: sampleEvent.category,
        dateTime: sampleEvent.dateTime,
        ticketPrice: 1499,
        ticketPricePaise: 149900,
        seatsAvailable: 24,
      },
    });

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);

    resolveEvent(sampleEvent);

    expect(
      await screen.findByRole('heading', { name: 'Cloud Architecture Summit' }),
    ).toBeInTheDocument();
    expect(getByIdSpy).toHaveBeenCalledWith('evt-1', expect.any(AbortSignal));
    expect(screen.getByText(sampleEvent.description)).toBeInTheDocument();
    expect(screen.getAllByText('Bengaluru Tech Park').length).toBeGreaterThan(0);
    expect(screen.getByText('₹1,499.00')).toBeInTheDocument();
    expect(screen.getByText(/25 seats left/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/events');

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
  });

  it('renders 404 not-found state and retryable error state', async () => {
    const user = userEvent.setup();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      isLoading: false,
      loginSession: vi.fn(),
      logout: vi.fn(),
    });

    const spy = vi
      .spyOn(eventsApi, 'getEventById')
      .mockRejectedValueOnce(new ApiError('Event not found', 404, 'NOT_FOUND'))
      .mockResolvedValueOnce(sampleEvent);

    renderPage('/events/missing-id');

    expect(await screen.findByRole('alert')).toHaveTextContent(/event not found/i);
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(
      await screen.findByRole('heading', { name: 'Cloud Architecture Summit' }),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
