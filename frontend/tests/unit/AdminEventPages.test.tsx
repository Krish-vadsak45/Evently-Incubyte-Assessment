import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/api/client.js';
import * as eventsApi from '../../src/api/events.api.js';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import { AdminCreateEventPage } from '../../src/pages/AdminCreateEventPage.js';
import { chooseSelectOption } from '../helpers/select.js';
import { AdminEditEventPage } from '../../src/pages/AdminEditEventPage.js';
import { Event } from '../../src/types/event.js';

const sampleEvent: Event = {
  id: 'evt-1',
  eventCode: 'EVT-EDIT-1',
  name: 'Existing Summit',
  description: 'A detailed description for the existing summit.',
  venue: 'Bengaluru Hall',
  category: 'conference',
  dateTime: '2027-11-20T14:30:00.000Z',
  ticketPrice: 499.5,
  ticketPricePaise: 49950,
  seatsAvailable: 30,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function mockAdminAuth() {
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
}

function renderWithRouter(initialEntry: string) {
  mockAdminAuth();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/admin" element={<div>Admin Dashboard Route</div>} />
          <Route path="/admin/events/new" element={<AdminCreateEventPage />} />
          <Route path="/admin/events/:id/edit" element={<AdminEditEventPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AdminCreateEventPage & AdminEditEventPage (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates an event, navigates to /admin on success, and preserves values on 409 conflict', async () => {
    const user = userEvent.setup();
    const createSpy = vi
      .spyOn(eventsApi, 'createEvent')
      .mockRejectedValueOnce(
        new ApiError('An event with this eventCode already exists', 409, 'CONFLICT'),
      )
      .mockResolvedValueOnce(sampleEvent);

    renderWithRouter('/admin/events/new');

    fireEvent.change(screen.getByLabelText(/event code/i), { target: { value: 'EVT-NEW-1' } });
    fireEvent.change(screen.getByLabelText(/event name/i), { target: { value: 'New Summit' } });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: 'Detailed summit description.' },
    });
    fireEvent.change(screen.getByLabelText(/venue/i), { target: { value: 'Mumbai Hall' } });
    await chooseSelectOption(user, /category/i, /conference/i);
    fireEvent.change(screen.getByLabelText(/date and time/i), {
      target: { value: '2028-06-01T12:00' },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), { target: { value: '500' } });
    fireEvent.change(screen.getByLabelText(/available seats/i), { target: { value: '40' } });

    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/i);
    expect(screen.getByLabelText(/event name/i)).toHaveValue('New Summit');

    await user.click(screen.getByRole('button', { name: /create event/i }));
    await waitFor(() => expect(screen.getByText('Admin Dashboard Route')).toBeInTheDocument());
    expect(createSpy).toHaveBeenCalledTimes(2);
  });

  it('handles edit loading, 404 retry, 409 past-date conflict, and successful update navigation', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventsApi, 'getEventById')
      .mockRejectedValueOnce(new ApiError('Event not found', 404, 'NOT_FOUND'))
      .mockResolvedValueOnce(sampleEvent);

    const updateSpy = vi
      .spyOn(eventsApi, 'updateEvent')
      .mockRejectedValueOnce(
        new ApiError(
          'Cannot move event dateTime to the past when confirmed bookings exist',
          409,
          'CONFLICT',
        ),
      )
      .mockResolvedValueOnce({ ...sampleEvent, name: 'Updated Summit' });

    renderWithRouter('/admin/events/evt-1/edit');

    expect(await screen.findByRole('alert')).toHaveTextContent(/event not found/i);
    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByLabelText(/event name/i)).toHaveValue('Existing Summit');

    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'Updated Summit' },
    });
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/confirmed bookings exist/i);
    expect(screen.getByLabelText(/event name/i)).toHaveValue('Updated Summit');

    await user.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(screen.getByText('Admin Dashboard Route')).toBeInTheDocument());
    expect(updateSpy).toHaveBeenCalledWith('evt-1', { name: 'Updated Summit' }, 'admin-jwt');
  });
});
