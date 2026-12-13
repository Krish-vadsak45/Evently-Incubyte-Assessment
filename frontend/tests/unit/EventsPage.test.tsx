import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as eventsApi from '../../src/api/events.api.js';
import { EventsPage } from '../../src/pages/EventsPage.js';
import { chooseSelectOption } from '../helpers/select.js';
import { Event, PaginatedEventsResponse } from '../../src/types/event.js';

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-1',
    eventCode: 'EVT-101',
    name: 'Tech Conference 2027',
    description: 'Annual engineering conference.',
    venue: 'Hyderabad Center',
    category: 'conference',
    dateTime: '2027-09-10T10:00:00.000Z',
    ticketPrice: 1200,
    ticketPricePaise: 120000,
    seatsAvailable: 50,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makePaginated(
  events: Event[],
  page = 1,
  totalPages = 1,
): PaginatedEventsResponse {
  return {
    events,
    pagination: {
      page,
      limit: 9,
      totalItems: events.length,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

function BackForwardHelper() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Go Back
    </button>
  );
}

function renderEventsPage(initialEntry = '/events') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route
            path="/events"
            element={
              <>
                <BackForwardHelper />
                <EventsPage />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('EventsPage (Unit)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows loading state then renders initial upcoming events via getEvents', async () => {
    let resolvePromise!: (val: PaginatedEventsResponse) => void;
    const pendingPromise = new Promise<PaginatedEventsResponse>((resolve) => {
      resolvePromise = resolve;
    });

    const getEventsSpy = vi.spyOn(eventsApi, 'getEvents').mockReturnValue(pendingPromise);
    const searchEventsSpy = vi.spyOn(eventsApi, 'searchEvents');

    renderEventsPage();

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);

    resolvePromise(makePaginated([makeEvent()]));

    expect(await screen.findByRole('heading', { name: 'Tech Conference 2027' })).toBeInTheDocument();
    expect(getEventsSpy).toHaveBeenCalledTimes(1);
    expect(searchEventsSpy).not.toHaveBeenCalled();
  });

  it('debounces keyword search by 350ms before calling searchEvents', async () => {
    vi.useFakeTimers();
    vi.spyOn(eventsApi, 'getEvents').mockResolvedValue(makePaginated([makeEvent()]));
    const searchSpy = vi
      .spyOn(eventsApi, 'searchEvents')
      .mockResolvedValue(makePaginated([makeEvent({ id: 'evt-2', name: 'Rock Live' })]));

    renderEventsPage();

    await act(async () => {
      await vi.runOnlyPendingTimersAsync();
    });
    expect(screen.getByRole('heading', { name: 'Tech Conference 2027' })).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/search events/i);
    fireEvent.change(searchInput, { target: { value: 'rock' } });

    expect(searchSpy).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(349);
    });
    expect(searchSpy).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(searchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'rock', page: 1 }),
      expect.any(AbortSignal),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByRole('heading', { name: 'Rock Live' })).toBeInTheDocument();
  });

  it('applies category, price, date filters, sorting, and resets page to 1 when filters change', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventsApi, 'getEvents').mockResolvedValue(
      makePaginated([makeEvent()], 2, 3),
    );
    const searchSpy = vi.spyOn(eventsApi, 'searchEvents').mockResolvedValue(
      makePaginated([makeEvent({ id: 'evt-3', name: 'Filtered Concert' })], 1, 1),
    );

    renderEventsPage('/events?page=2');

    expect(await screen.findByText(/page 2 of 3/i)).toBeInTheDocument();

    await chooseSelectOption(user, /category/i, /concert/i);

    await waitFor(() =>
      expect(searchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'concert', page: 1 }),
        expect.any(AbortSignal),
      ),
    );

    fireEvent.change(screen.getByLabelText(/min price/i), { target: { value: '500' } });
    fireEvent.change(screen.getByLabelText(/max price/i), { target: { value: '1500' } });
    fireEvent.change(screen.getByLabelText(/start date/i), { target: { value: '2027-08-01' } });
    fireEvent.change(screen.getByLabelText(/end date/i), { target: { value: '2027-08-31' } });

    await waitFor(() =>
      expect(searchSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          category: 'concert',
          minPrice: 500,
          maxPrice: 1500,
          startDate: '2027-08-01',
          endDate: '2027-08-31',
          page: 1,
        }),
        expect.any(AbortSignal),
      ),
    );

    await chooseSelectOption(user, /sort by/i, /ticket price/i);
    await chooseSelectOption(user, /order/i, /descending/i);

    await waitFor(() =>
      expect(searchSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          sortBy: 'ticketPrice',
          sortOrder: 'desc',
          page: 1,
        }),
        expect.any(AbortSignal),
      ),
    );
  });

  it('supports pagination and synchronizes controls on browser Back navigation', async () => {
    const user = userEvent.setup();
    const getEventsSpy = vi
      .spyOn(eventsApi, 'getEvents')
      .mockResolvedValueOnce(makePaginated([makeEvent({ name: 'Page 1 Event' })], 1, 2))
      .mockResolvedValueOnce(makePaginated([makeEvent({ name: 'Page 2 Event' })], 2, 2))
      .mockResolvedValueOnce(makePaginated([makeEvent({ name: 'Page 1 Event' })], 1, 2));

    renderEventsPage('/events');

    expect(await screen.findByRole('heading', { name: 'Page 1 Event' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findByRole('heading', { name: 'Page 2 Event' })).toBeInTheDocument();
    expect(getEventsSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
      expect.any(AbortSignal),
    );

    await user.click(screen.getByRole('button', { name: 'Go Back' }));
    expect(await screen.findByRole('heading', { name: 'Page 1 Event' })).toBeInTheDocument();
  });

  it('renders empty state with reset filters and error state with retry', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventsApi, 'getEvents').mockResolvedValue(makePaginated([makeEvent()]));
    vi.spyOn(eventsApi, 'searchEvents').mockResolvedValue(makePaginated([]));

    renderEventsPage('/events?q=nonexistent');

    expect(await screen.findByText(/no upcoming events found/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /reset filters/i })[0]!);

    expect(await screen.findByRole('heading', { name: 'Tech Conference 2027' })).toBeInTheDocument();

    vi.restoreAllMocks();
    const failingSpy = vi
      .spyOn(eventsApi, 'getEvents')
      .mockRejectedValueOnce(new Error('Server unavailable'))
      .mockResolvedValueOnce(makePaginated([makeEvent({ name: 'Recovered Event' })]));

    renderEventsPage('/events');

    expect(await screen.findByRole('alert')).toHaveTextContent(/server unavailable/i);
    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByRole('heading', { name: 'Recovered Event' })).toBeInTheDocument();
    expect(failingSpy).toHaveBeenCalledTimes(2);
  });
});
