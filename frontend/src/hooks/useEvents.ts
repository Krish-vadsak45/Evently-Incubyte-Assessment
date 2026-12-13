import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  getEventById,
  getEvents,
  hasActiveDiscoveryFilters,
  searchEvents,
} from '../api/events.api.ts';
import { EventSearchQuery } from '../types/event.ts';

function normalizeEventQuery(params: EventSearchQuery): EventSearchQuery {
  return {
    q: params.q?.trim() || undefined,
    category: params.category || undefined,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    startDate: params.startDate || undefined,
    endDate: params.endDate || undefined,
    page: params.page ?? 1,
    limit: params.limit ?? 9,
    sortBy: params.sortBy ?? 'dateTime',
    sortOrder: params.sortOrder ?? 'asc',
  };
}

export const eventKeys = {
  all: ['events'] as const,
  lists: () => [...eventKeys.all, 'list'] as const,
  list: (params: EventSearchQuery) => [...eventKeys.lists(), normalizeEventQuery(params)] as const,
  details: () => [...eventKeys.all, 'detail'] as const,
  detail: (id: string) => [...eventKeys.details(), id] as const,
};

export function useEventsQuery(params: EventSearchQuery, enabled = true) {
  const normalized = normalizeEventQuery(params);

  return useQuery({
    queryKey: eventKeys.list(normalized),
    enabled,
    queryFn: ({ signal }) =>
      hasActiveDiscoveryFilters(normalized)
        ? searchEvents(normalized, signal)
        : getEvents(
            {
              page: normalized.page,
              limit: normalized.limit,
              sortBy: normalized.sortBy,
              sortOrder: normalized.sortOrder,
            },
            signal,
          ),
    placeholderData: keepPreviousData,
  });
}

export function useEventQuery(eventId: string | undefined) {
  const id = eventId?.trim() ?? '';

  return useQuery({
    queryKey: eventKeys.detail(id),
    queryFn: ({ signal }) => getEventById(id, signal),
    enabled: id.length > 0,
  });
}
