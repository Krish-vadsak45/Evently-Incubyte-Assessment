import { BookTicketsResponse } from '../types/booking.ts';
import { apiClient } from './client.ts';

export function bookTickets(
  eventId: string,
  tickets: number,
  token: string,
  signal?: AbortSignal,
): Promise<BookTicketsResponse> {
  return apiClient.post<BookTicketsResponse>(
    `/events/${encodeURIComponent(eventId)}/book`,
    { tickets },
    { token, signal },
  );
}
