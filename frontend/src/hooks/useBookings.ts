import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookTickets, cancelBooking, getMyBookings } from '../api/bookings.api.ts';
import { ListMyBookingsQuery } from '../types/booking.ts';
import { useAuth } from './useAuth.ts';
import { eventKeys } from './useEvents.ts';

function normalizeBookingsQuery(params: ListMyBookingsQuery): ListMyBookingsQuery {
  return {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
    sortBy: params.sortBy ?? 'bookingDate',
    sortOrder: params.sortOrder ?? 'desc',
    status: params.status || undefined,
  };
}

export const bookingKeys = {
  all: ['bookings'] as const,
  mePrefix: (userId: string) => [...bookingKeys.all, 'me', userId] as const,
  meList: (userId: string, params: ListMyBookingsQuery) =>
    [...bookingKeys.mePrefix(userId), normalizeBookingsQuery(params)] as const,
};

export function useMyBookingsQuery(params: ListMyBookingsQuery = {}) {
  const { token, user } = useAuth();
  const normalized = normalizeBookingsQuery(params);
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: bookingKeys.meList(userId || 'anonymous', normalized),
    queryFn: ({ signal }) => getMyBookings(normalized, token!, signal),
    enabled: Boolean(token && userId),
    placeholderData: keepPreviousData,
  });
}

export function useBookTicketsMutation(eventId: string) {
  const queryClient = useQueryClient();
  const { token, user } = useAuth();

  return useMutation({
    mutationFn: async (tickets: number) => {
      if (!token || !user) {
        throw new Error('Authentication required to book tickets');
      }
      return bookTickets(eventId, tickets, token);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId) }),
        ...(user
          ? [queryClient.invalidateQueries({ queryKey: bookingKeys.mePrefix(user.id) })]
          : []),
      ]);
    },
  });
}

export function useCancelBookingMutation() {
  const queryClient = useQueryClient();
  const { token, user } = useAuth();

  return useMutation({
    mutationFn: async (bookingId: string) => {
      if (!token || !user) {
        throw new Error('Authentication required to cancel booking');
      }
      return cancelBooking(bookingId, token);
    },
    onSuccess: async (data) => {
      await Promise.all([
        ...(user
          ? [queryClient.invalidateQueries({ queryKey: bookingKeys.mePrefix(user.id) })]
          : []),
        queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: eventKeys.detail(data.event.id) }),
      ]);
    },
  });
}
