import {
  Event,
  EventListQuery,
  EventResponse,
  EventSearchQuery,
  PaginatedEventsResponse,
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
