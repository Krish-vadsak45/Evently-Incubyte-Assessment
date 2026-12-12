import { useMutation, useQueryClient } from '@tanstack/react-query';
import { bookTickets } from '../api/bookings.api.ts';
import { ListMyBookingsQuery } from '../types/booking.ts';
import { useAuth } from './useAuth.ts';
import { eventKeys } from './useEvents.ts';

export const bookingKeys = {
  all: ['bookings'] as const,
  mePrefix: (userId: string) => [...bookingKeys.all, 'me', userId] as const,
  meList: (userId: string, params: ListMyBookingsQuery) =>
    [...bookingKeys.mePrefix(userId), params] as const,
};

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
