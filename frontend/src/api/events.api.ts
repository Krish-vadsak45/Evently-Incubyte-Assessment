import {
  CreateEventRequest,
  Event,
  EventListQuery,
  EventResponse,
  EventSearchQuery,
  PaginatedEventsResponse,
  UpdateEventRequest,
} from '../types/event.ts';
import { apiClient, QueryParamValue } from './client.ts';

export function hasActiveDiscoveryFilters(params: EventSearchQuery): boolean {
  return Boolean(
    params.q?.trim() ||
      params.category ||
      params.minPrice !== undefined ||
      params.maxPrice !== undefined ||
      params.startDate ||
      params.endDate,
  );
}

export function getEvents(
  params: EventListQuery = {},
  signal?: AbortSignal,
): Promise<PaginatedEventsResponse> {
  const query: Record<string, QueryParamValue> = {
    page: params.page,
    limit: params.limit,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  };
  return apiClient.get<PaginatedEventsResponse>('/events', { query, signal });
}

export function searchEvents(
  params: EventSearchQuery = {},
  signal?: AbortSignal,
): Promise<PaginatedEventsResponse> {
  const query: Record<string, QueryParamValue> = {
    q: params.q?.trim() || undefined,
    category: params.category,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    startDate: params.startDate,
    endDate: params.endDate,
    page: params.page,
    limit: params.limit,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  };
  return apiClient.get<PaginatedEventsResponse>('/events/search', { query, signal });
}

export function discoverEvents(
  params: EventSearchQuery = {},
  signal?: AbortSignal,
): Promise<PaginatedEventsResponse> {
  if (hasActiveDiscoveryFilters(params)) {
    return searchEvents(params, signal);
  }
  return getEvents(
    {
      page: params.page,
      limit: params.limit,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
    },
    signal,
  );
}

export async function getEventById(id: string, signal?: AbortSignal): Promise<Event> {
  const res = await apiClient.get<EventResponse>(`/events/${encodeURIComponent(id)}`, { signal });
  return res.event;
}

export function searchAdminEvents(
  params: EventSearchQuery,
  token: string,
  signal?: AbortSignal,
): Promise<PaginatedEventsResponse> {
  const includePast = params.includePast ?? true;
  const query: Record<string, QueryParamValue> = {
    q: params.q?.trim() || undefined,
    category: params.category,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    startDate: params.startDate,
    endDate: params.endDate,
    includePast: includePast ? 'true' : 'false',
    page: params.page,
    limit: params.limit,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  };
  return apiClient.get<PaginatedEventsResponse>('/events/search', {
    query,
    token,
    signal,
  });
}

export function deleteEvent(
  eventId: string,
  token: string,
): Promise<{ deletedId: string }> {
  return apiClient.delete<{ deletedId: string }>(`/events/${encodeURIComponent(eventId)}`, {
    token,
  });
}

export async function addSeats(
  eventId: string,
  seats: number,
  token: string,
): Promise<Event> {
  const res = await apiClient.post<EventResponse>(
    `/events/${encodeURIComponent(eventId)}/add-seats`,
    { seats },
    { token },
  );
  return res.event;
}

export async function createEvent(
  input: CreateEventRequest,
  token: string,
): Promise<Event> {
  const res = await apiClient.post<EventResponse>('/events', input, { token });
  return res.event;
}

export async function updateEvent(
  eventId: string,
  input: UpdateEventRequest,
  token: string,
): Promise<Event> {
  const res = await apiClient.put<EventResponse>(
    `/events/${encodeURIComponent(eventId)}`,
    input,
    { token },
  );
  return res.event;
}
