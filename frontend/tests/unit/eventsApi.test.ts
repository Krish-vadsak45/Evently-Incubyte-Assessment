import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiClient } from '../../src/api/client.js';
import {
  addSeats,
  createEvent,
  deleteEvent,
  discoverEvents,
  getEventById,
  getEvents,
  searchAdminEvents,
  searchEvents,
  updateEvent,
} from '../../src/api/events.api.js';
import { Event, PaginatedEventsResponse } from '../../src/types/event.js';

describe('events.api (Unit)', () => {
  const sampleResponse: PaginatedEventsResponse = {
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

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls GET /events with pagination/sort query and forwards AbortSignal', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue(sampleResponse);
    const controller = new AbortController();

    const result = await getEvents(
      { page: 2, limit: 12, sortBy: 'ticketPrice', sortOrder: 'desc' },
      controller.signal,
    );

    expect(result).toEqual(sampleResponse);
    expect(getSpy).toHaveBeenCalledWith('/events', {
      query: { page: 2, limit: 12, sortBy: 'ticketPrice', sortOrder: 'desc' },
      signal: controller.signal,
    });
  });

  it('calls GET /events/search with active filters, excludes includePast, and forwards AbortSignal', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue(sampleResponse);
    const controller = new AbortController();

    await searchEvents(
      {
        q: 'jazz',
        category: 'concert',
        minPrice: 500,
        maxPrice: 2500,
        startDate: '2027-06-01',
        endDate: '2027-06-30',
        page: 1,
        limit: 10,
        sortBy: 'dateTime',
        sortOrder: 'asc',
      },
      controller.signal,
    );

    expect(getSpy).toHaveBeenCalledTimes(1);
    const [path, opts] = getSpy.mock.calls[0]!;
    expect(path).toBe('/events/search');
    expect(opts?.signal).toBe(controller.signal);
    expect(opts?.query).toEqual({
      q: 'jazz',
      category: 'concert',
      minPrice: 500,
      maxPrice: 2500,
      startDate: '2027-06-01',
      endDate: '2027-06-30',
      page: 1,
      limit: 10,
      sortBy: 'dateTime',
      sortOrder: 'asc',
    });
    expect(opts?.query).not.toHaveProperty('includePast');
  });

  it('discoverEvents routes to /events when no filters are active and /events/search when any filter is active', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue(sampleResponse);

    await discoverEvents({ page: 1, limit: 9, sortBy: 'dateTime', sortOrder: 'asc' });
    expect(getSpy).toHaveBeenNthCalledWith(1, '/events', {
      query: { page: 1, limit: 9, sortBy: 'dateTime', sortOrder: 'asc' },
      signal: undefined,
    });

    await discoverEvents({ q: 'summit', page: 1, limit: 9, sortBy: 'dateTime', sortOrder: 'asc' });
    expect(getSpy).toHaveBeenNthCalledWith(2, '/events/search', {
      query: {
        q: 'summit',
        category: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        startDate: undefined,
        endDate: undefined,
        page: 1,
        limit: 9,
        sortBy: 'dateTime',
        sortOrder: 'asc',
      },
      signal: undefined,
    });
  });

  it('getEventById calls GET /events/:id, forwards AbortSignal, and unwraps event', async () => {
    const sampleEvent: Event = {
      id: 'evt-42',
      eventCode: 'EVT-42',
      name: 'Workshop',
      description: 'Hands-on session.',
      venue: 'Chennai',
      category: 'workshop',
      dateTime: '2027-09-01T10:00:00.000Z',
      ticketPrice: 300,
      ticketPricePaise: 30000,
      seatsAvailable: 12,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({ event: sampleEvent });
    const controller = new AbortController();

    const result = await getEventById('evt-42', controller.signal);

    expect(result).toEqual(sampleEvent);
    expect(getSpy).toHaveBeenCalledWith('/events/evt-42', { signal: controller.signal });
  });

  it('searchAdminEvents calls GET /events/search with includePast=true by default, Bearer token, and AbortSignal', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue(sampleResponse);
    const controller = new AbortController();
    const callerParams = { q: 'conf', page: 1, limit: 10 };

    await searchAdminEvents(callerParams, 'admin-jwt', controller.signal);

    expect(callerParams).toEqual({ q: 'conf', page: 1, limit: 10 });
    expect(getSpy).toHaveBeenCalledWith('/events/search', {
      query: {
        q: 'conf',
        category: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        startDate: undefined,
        endDate: undefined,
        includePast: 'true',
        page: 1,
        limit: 10,
        sortBy: undefined,
        sortOrder: undefined,
      },
      token: 'admin-jwt',
      signal: controller.signal,
    });
  });

  it('deleteEvent calls DELETE /events/:id with no body and Bearer token', async () => {
    const delSpy = vi.spyOn(apiClient, 'delete').mockResolvedValue({ deletedId: 'evt-1' });

    const res = await deleteEvent('evt-1', 'admin-jwt');

    expect(res).toEqual({ deletedId: 'evt-1' });
    expect(delSpy).toHaveBeenCalledWith('/events/evt-1', { token: 'admin-jwt' });
  });

  it('addSeats calls POST /events/:id/add-seats with { seats }, Bearer token, and unwraps event', async () => {
    const updated: Event = {
      id: 'evt-1',
      eventCode: 'EVT-1',
      name: 'Workshop',
      description: 'Hands-on session.',
      venue: 'Chennai',
      category: 'workshop',
      dateTime: '2027-09-01T10:00:00.000Z',
      ticketPrice: 300,
      ticketPricePaise: 30000,
      seatsAvailable: 60,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ event: updated });

    const res = await addSeats('evt-1', 20, 'admin-jwt');

    expect(res).toEqual(updated);
    expect(postSpy).toHaveBeenCalledWith(
      '/events/evt-1/add-seats',
      { seats: 20 },
      { token: 'admin-jwt' },
    );

    postSpy.mockRejectedValueOnce(new ApiError('Event not found', 404, 'NOT_FOUND'));
    await expect(addSeats('missing', 10, 'admin-jwt')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  it('createEvent calls POST /events with payload and Bearer token and unwraps event', async () => {
    const created: Event = {
      id: 'evt-new',
      eventCode: 'EVT-NEW',
      name: 'New Event',
      description: 'New event description.',
      venue: 'Delhi',
      category: 'conference',
      dateTime: '2028-01-01T10:00:00.000Z',
      ticketPrice: 500,
      ticketPricePaise: 50000,
      seatsAvailable: 100,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ event: created });

    const input = {
      eventCode: 'EVT-NEW',
      name: 'New Event',
      description: 'New event description.',
      venue: 'Delhi',
      category: 'conference' as const,
      dateTime: '2028-01-01T10:00:00.000Z',
      ticketPrice: 500,
      seatsAvailable: 100,
    };
    const res = await createEvent(input, 'admin-jwt');

    expect(res).toEqual(created);
    expect(postSpy).toHaveBeenCalledWith('/events', input, { token: 'admin-jwt' });
  });

  it('updateEvent calls PUT /events/:id with partial payload and Bearer token', async () => {
    const updated: Event = {
      id: 'evt-1',
      eventCode: 'EVT-1',
      name: 'Updated Name',
      description: 'Event description.',
      venue: 'Delhi',
      category: 'conference',
      dateTime: '2028-01-01T10:00:00.000Z',
      ticketPrice: 750,
      ticketPricePaise: 75000,
      seatsAvailable: 100,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValue({ event: updated });

    const res = await updateEvent('evt-1', { ticketPrice: 750 }, 'admin-jwt');

    expect(res).toEqual(updated);
    expect(putSpy).toHaveBeenCalledWith(
      '/events/evt-1',
      { ticketPrice: 750 },
      { token: 'admin-jwt' },
    );
  });
});
