import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/api/client.js';
import * as eventsApi from '../../src/api/events.api.js';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import { AdminDashboardPage } from '../../src/pages/AdminDashboardPage.js';
import { chooseSelectOption } from '../helpers/select.js';
import { Event, PaginatedEventsResponse } from '../../src/types/event.js';

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-1',
    eventCode: 'EVT-ADMIN-1',
    name: 'Admin Summit 2027',
    description: 'Upcoming admin summit.',
    venue: 'Mumbai Expo',
    category: 'conference',
    dateTime: '2027-10-15T10:00:00.000Z',
    ticketPrice: 1200,
    ticketPricePaise: 120000,
    seatsAvailable: 40,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makePaginated(
  events: Event[],
  totalItems = events.length,
  page = 1,
  totalPages = 1,
): PaginatedEventsResponse {
  return {
    events,
    pagination: {
      page,
      limit: 10,
      totalItems,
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

function renderDashboard(initialEntry = '/admin') {
  vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
    user: {
      id: 'admin-1',
      name: 'Admin',
      email: 'admin@evently.test',
      role: 'admin',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    token: 'admin-jwt',
    isAuthenticated: true,
    isAdmin: true,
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
            path="/admin"
            element={
              <>
                <BackHelper />
                <AdminDashboardPage />
              </>
            }
          />
          <Route path="/events/:id" element={<div>Public Event Details</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AdminDashboardPage (Unit)', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    }) as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    }) as unknown as (returnValue?: string) => void;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('displays Total, Upcoming, and derived Past metrics, and lists events with status badges', async () => {
    const upcomingEvent = makeEvent({ id: 'evt-up', name: 'Upcoming Conf', seatsAvailable: 20 });
    const soldOutEvent = makeEvent({ id: 'evt-sold', name: 'Sold Out Show', seatsAvailable: 0 });
    const pastEvent = makeEvent({
      id: 'evt-past',
      name: 'Past Workshop',
      dateTime: '2024-01-01T10:00:00.000Z',
      seatsAvailable: 5,
    });

    vi.spyOn(eventsApi, 'getEvents').mockResolvedValue(makePaginated([upcomingEvent], 7));
    vi.spyOn(eventsApi, 'searchAdminEvents').mockImplementation(async (params) => {
      if (params.limit === 1) {
        return makePaginated([upcomingEvent], 10);
      }
      return makePaginated([upcomingEvent, soldOutEvent, pastEvent], 3);
    });

    renderDashboard();

    expect(await screen.findByText('10')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();

    expect(screen.getAllByText('Upcoming Conf').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Sold Out Show').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Past Workshop').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Upcoming').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Sold out').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Past').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /create event/i })).toHaveAttribute(
      'href',
      '/admin/events/new',
    );
    await userEvent.setup().click(screen.getAllByRole('button', { name: /actions for/i })[0]!);
    expect(await screen.findByRole('menuitem', { name: /edit event/i })).toHaveAttribute(
      'href',
      '/admin/events/evt-up/edit',
    );
  });

  it('does not show unreliable derived Past metric when a metric query fails', async () => {
    vi.spyOn(eventsApi, 'getEvents').mockRejectedValue(new Error('Metrics failed'));
    vi.spyOn(eventsApi, 'searchAdminEvents').mockResolvedValue(makePaginated([], 0));

    renderDashboard();

    expect(await screen.findAllByText(/unavailable/i)).toHaveLength(2);
  });

  it('supports debounced search, category, includePast toggle, pagination, and Back navigation', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventsApi, 'getEvents').mockResolvedValue(makePaginated([], 2));
    const adminSearchSpy = vi
      .spyOn(eventsApi, 'searchAdminEvents')
      .mockImplementation(async (params) => {
        if (params.limit === 1) {
          return makePaginated([], 5);
        }
        return makePaginated([makeEvent({ name: `Page ${params.page ?? 1} Event` })], 20, params.page ?? 1, 2);
      });

    renderDashboard('/admin');
    expect(await screen.findAllByText('Page 1 Event')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findAllByText('Page 2 Event')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Go Back' }));
    expect(await screen.findAllByText('Page 1 Event')).not.toHaveLength(0);

    await chooseSelectOption(user, /category/i, /concert/i);
    await waitFor(() =>
      expect(adminSearchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'concert', includePast: true, page: 1 }),
        'admin-jwt',
        expect.any(AbortSignal),
      ),
    );

    const includePastCheckbox = screen.getByLabelText(/include past events/i);
    await user.click(includePastCheckbox);
    await waitFor(() =>
      expect(adminSearchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ includePast: false, page: 1 }),
        'admin-jwt',
        expect.any(AbortSignal),
      ),
    );

    vi.useFakeTimers();
    fireEvent.change(screen.getByLabelText(/search events/i), { target: { value: 'jazz' } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });
    expect(adminSearchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'jazz', page: 1 }),
      'admin-jwt',
      expect.any(AbortSignal),
    );
  });

  it('handles delete confirmation, 409 conflict preservation, and successful deletion', async () => {
    const user = userEvent.setup();
    const evt = makeEvent({ id: 'evt-del', eventCode: 'EVT-DEL', name: 'Delete Target' });
    vi.spyOn(eventsApi, 'getEvents').mockResolvedValue(makePaginated([], 1));
    vi.spyOn(eventsApi, 'searchAdminEvents').mockResolvedValue(makePaginated([evt], 1));

    const deleteSpy = vi
      .spyOn(eventsApi, 'deleteEvent')
      .mockRejectedValueOnce(
        new ApiError('Cannot delete event with existing booking history', 409, 'CONFLICT'),
      )
      .mockResolvedValueOnce({ deletedId: 'evt-del' });

    renderDashboard();
    expect(await screen.findAllByText('Delete Target')).not.toHaveLength(0);

    await user.click(screen.getAllByRole('button', { name: /actions for delete target/i })[0]!);
    await user.click(await screen.findByRole('menuitem', { name: /delete event/i }));
    expect(screen.getByRole('heading', { name: 'Delete event?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep Event' }));
    expect(deleteSpy).not.toHaveBeenCalled();

    await user.click(screen.getAllByRole('button', { name: /actions for delete target/i })[0]!);
    await user.click(await screen.findByRole('menuitem', { name: /delete event/i }));
    await user.click(screen.getByRole('button', { name: 'Confirm Delete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/existing booking history/i);
    expect(screen.getAllByText('Delete Target').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: 'Confirm Delete' }));
    expect(await screen.findByText(/deleted successfully/i)).toBeInTheDocument();
  });

  it('handles add-seats workflow for past and upcoming events', async () => {
    const user = userEvent.setup();
    const pastEvent = makeEvent({
      id: 'evt-past',
      eventCode: 'EVT-PAST',
      name: 'Past Event',
      dateTime: '2024-01-01T10:00:00.000Z',
      seatsAvailable: 5,
    });
    vi.spyOn(eventsApi, 'getEvents').mockResolvedValue(makePaginated([], 0));
    vi.spyOn(eventsApi, 'searchAdminEvents').mockResolvedValue(makePaginated([pastEvent], 1));
    const addSeatsSpy = vi
      .spyOn(eventsApi, 'addSeats')
      .mockResolvedValue({ ...pastEvent, seatsAvailable: 25 });

    renderDashboard();
    expect(await screen.findAllByText('Past Event')).not.toHaveLength(0);

    await user.click(screen.getAllByRole('button', { name: /actions for past event/i })[0]!);
    fireEvent.click(await screen.findByRole('menuitem', { name: /add seats/i }));
    const input = screen.getByLabelText(/additional seats/i);
    fireEvent.change(input, { target: { value: '20' } });
    await user.click(screen.getByRole('dialog').querySelector('button[type="submit"]')!);

    expect(addSeatsSpy).toHaveBeenCalledWith('evt-past', 20, 'admin-jwt');
    expect(await screen.findByText(/added 20 seats/i)).toBeInTheDocument();
  });
});
