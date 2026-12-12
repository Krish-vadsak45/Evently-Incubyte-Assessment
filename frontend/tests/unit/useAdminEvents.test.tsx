import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/api/client.js';
import * as eventsApi from '../../src/api/events.api.js';
import {
  useAddSeatsMutation,
  useAdminEventsQuery,
  useDeleteEventMutation,
} from '../../src/hooks/useAdminEvents.js';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import { eventKeys } from '../../src/hooks/useEvents.js';
import { Event, PaginatedEventsResponse } from '../../src/types/event.js';

function mockAuthRole(role: 'guest' | 'user' | 'admin') {
  vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
    user:
      role === 'guest'
        ? null
        : {
            id: `${role}-1`,
            name: role,
            email: `${role}@evently.test`,
            role,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
    token: role === 'guest' ? null : `${role}-jwt`,
    isAuthenticated: role !== 'guest',
    isAdmin: role === 'admin',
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

describe('useAdminEvents hooks (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('disables useAdminEventsQuery for unauthenticated and non-admin users', () => {
    const searchSpy = vi.spyOn(eventsApi, 'searchAdminEvents');
    const qc1 = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    mockAuthRole('guest');
    const guestHook = renderHook(() => useAdminEventsQuery({}), {
      wrapper: createWrapper(qc1),
    });
    expect(guestHook.result.current.fetchStatus).toBe('idle');

    vi.restoreAllMocks();
    const searchSpy2 = vi.spyOn(eventsApi, 'searchAdminEvents');
    mockAuthRole('user');
    const userHook = renderHook(() => useAdminEventsQuery({}), {
      wrapper: createWrapper(qc1),
    });
    expect(userHook.result.current.fetchStatus).toBe('idle');

    expect(searchSpy).not.toHaveBeenCalled();
    expect(searchSpy2).not.toHaveBeenCalled();
  });

  it('enables useAdminEventsQuery for admin, includes includePast in key, and forwards AbortSignal', async () => {
    mockAuthRole('admin');
    const sample: PaginatedEventsResponse = {
      events: [],
      pagination: {
        page: 1,
        limit: 10,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
    const searchSpy = vi.spyOn(eventsApi, 'searchAdminEvents').mockResolvedValue(sample);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(
      () => useAdminEventsQuery({ q: 'rock', includePast: true, page: 1 }),
      { wrapper: createWrapper(queryClient) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(searchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'rock', includePast: true, page: 1 }),
      'admin-jwt',
      expect.any(AbortSignal),
    );
  });

  it('useDeleteEventMutation invalidates lists and removes detail on success, but preserves on 409', async () => {
    mockAuthRole('admin');
    const deleteSpy = vi
      .spyOn(eventsApi, 'deleteEvent')
      .mockResolvedValueOnce({ deletedId: 'evt-1' })
      .mockRejectedValueOnce(
        new ApiError('Cannot delete event with existing booking history', 409, 'CONFLICT'),
      );

    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const removeSpy = vi.spyOn(queryClient, 'removeQueries');

    const { result } = renderHook(() => useDeleteEventMutation(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync('evt-1');
    });

    expect(deleteSpy).toHaveBeenCalledWith('evt-1', 'admin-jwt');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: eventKeys.lists() });
    expect(removeSpy).toHaveBeenCalledWith({ queryKey: eventKeys.detail('evt-1') });

    invalidateSpy.mockClear();
    await expect(result.current.mutateAsync('evt-2')).rejects.toBeInstanceOf(ApiError);
    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it('useAddSeatsMutation invalidates lists and detail on success, and does not mutate cache on failure', async () => {
    mockAuthRole('admin');
    const updatedEvent: Event = {
      id: 'evt-1',
      eventCode: 'EVT-1',
      name: 'Summit',
      description: 'Tech summit event.',
      venue: 'Bengaluru',
      category: 'conference',
      dateTime: '2027-10-01T10:00:00.000Z',
      ticketPrice: 500,
      ticketPricePaise: 50000,
      seatsAvailable: 75,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };

    const addSeatsSpy = vi
      .spyOn(eventsApi, 'addSeats')
      .mockResolvedValueOnce(updatedEvent)
      .mockRejectedValueOnce(new ApiError('Event not found', 404, 'NOT_FOUND'));

    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const { result } = renderHook(() => useAddSeatsMutation(), {
      wrapper: createWrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({ eventId: 'evt-1', seats: 25 });
    });

    expect(addSeatsSpy).toHaveBeenCalledWith('evt-1', 25, 'admin-jwt');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: eventKeys.lists() });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: eventKeys.detail('evt-1') });

    invalidateSpy.mockClear();
    await expect(
      result.current.mutateAsync({ eventId: 'evt-missing', seats: 10 }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(invalidateSpy).not.toHaveBeenCalled();
  });
});
