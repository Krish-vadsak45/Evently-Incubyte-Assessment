import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/client.js';
import { discoverEvents, getEventById, getEvents, searchEvents } from '../../src/api/events.api.js';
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
});
