import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addSeats,
  createEvent,
  deleteEvent,
  getEvents,
  searchAdminEvents,
  updateEvent,
} from '../api/events.api.ts';
import {
  CreateEventRequest,
  EventSearchQuery,
  UpdateEventRequest,
} from '../types/event.ts';
import { useAuth } from './useAuth.ts';
import { eventKeys } from './useEvents.ts';

function normalizeAdminEventQuery(params: EventSearchQuery): EventSearchQuery {
  return {
    q: params.q?.trim() || undefined,
    category: params.category || undefined,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    startDate: params.startDate || undefined,
    endDate: params.endDate || undefined,
    includePast: params.includePast ?? true,
    page: params.page ?? 1,
    limit: params.limit ?? 10,
    sortBy: params.sortBy ?? 'dateTime',
    sortOrder: params.sortOrder ?? 'asc',
  };
}

export const adminEventKeys = {
  list: (params: EventSearchQuery) =>
    [...eventKeys.lists(), 'admin', normalizeAdminEventQuery(params)] as const,
  metricsTotal: () => [...eventKeys.lists(), 'admin-metrics-total'] as const,
  metricsUpcoming: () => [...eventKeys.lists(), 'admin-metrics-upcoming'] as const,
};

export function useAdminEventsQuery(params: EventSearchQuery) {
  const { token, isAdmin } = useAuth();
  const normalized = normalizeAdminEventQuery(params);

  return useQuery({
    queryKey: adminEventKeys.list(normalized),
    queryFn: ({ signal }) => searchAdminEvents(normalized, token!, signal),
    enabled: Boolean(token && isAdmin),
    placeholderData: keepPreviousData,
  });
}

export function useAdminEventMetricsQuery() {
  const { token, isAdmin } = useAuth();
  const enabled = Boolean(token && isAdmin);

  const totalQuery = useQuery({
    queryKey: adminEventKeys.metricsTotal(),
    queryFn: ({ signal }) =>
      searchAdminEvents({ includePast: true, page: 1, limit: 1 }, token!, signal),
    enabled,
  });

  const upcomingQuery = useQuery({
    queryKey: adminEventKeys.metricsUpcoming(),
    queryFn: ({ signal }) => getEvents({ page: 1, limit: 1 }, signal),
    enabled,
  });

  const isLoading = totalQuery.isLoading || upcomingQuery.isLoading;
  const isFetching = totalQuery.isFetching || upcomingQuery.isFetching;
  const isError = totalQuery.isError || upcomingQuery.isError;
  const totalEvents = totalQuery.data?.pagination.totalItems;
  const upcomingEvents = upcomingQuery.data?.pagination.totalItems;
  const pastEvents =
    !isError && totalEvents !== undefined && upcomingEvents !== undefined
      ? Math.max(totalEvents - upcomingEvents, 0)
      : undefined;

  return {
    totalEvents,
    upcomingEvents,
    pastEvents,
    isLoading,
    isFetching,
    isError,
    totalError: totalQuery.isError,
    upcomingError: upcomingQuery.isError,
    refetch: () => Promise.all([totalQuery.refetch(), upcomingQuery.refetch()]),
  };
}

export function useDeleteEventMutation() {
  const queryClient = useQueryClient();
  const { token } = useAuth();

  return useMutation({
    mutationFn: async (eventId: string) => {
      if (!token) {
        throw new Error('Admin authentication required');
      }
      return deleteEvent(eventId, token);
    },
    onSuccess: async (_data, eventId) => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.lists() });
      queryClient.removeQueries({ queryKey: eventKeys.detail(eventId) });
    },
  });
}

export function useAddSeatsMutation() {
  const queryClient = useQueryClient();
  const { token } = useAuth();

  return useMutation({
    mutationFn: async ({ eventId, seats }: { eventId: string; seats: number }) => {
      if (!token) {
        throw new Error('Admin authentication required');
      }
      return addSeats(eventId, seats, token);
    },
    onSuccess: async (_updatedEvent, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: eventKeys.detail(variables.eventId) }),
      ]);
    },
  });
}

export function useCreateEventMutation() {
  const queryClient = useQueryClient();
  const { token } = useAuth();

  return useMutation({
    mutationFn: async (input: CreateEventRequest) => {
      if (!token) {
        throw new Error('Admin authentication required');
      }
      return createEvent(input, token);
    },
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: eventKeys.detail(created.id) }),
      ]);
    },
  });
}

export function useUpdateEventMutation(eventId: string) {
  const queryClient = useQueryClient();
  const { token } = useAuth();

  return useMutation({
    mutationFn: async (input: UpdateEventRequest) => {
      if (!token) {
        throw new Error('Admin authentication required');
      }
      return updateEvent(eventId, input, token);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId) }),
      ]);
    },
  });
}
