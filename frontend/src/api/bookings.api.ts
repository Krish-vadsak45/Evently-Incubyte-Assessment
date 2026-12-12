import {
  BookTicketsResponse,
  CancelBookingResponse,
  ListMyBookingsQuery,
  PaginatedBookingsResponse,
} from '../types/booking.ts';
import { apiClient, QueryParamValue } from './client.ts';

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

export function getMyBookings(
  params: ListMyBookingsQuery = {},
  token: string,
  signal?: AbortSignal,
): Promise<PaginatedBookingsResponse> {
  const query: Record<string, QueryParamValue> = {
    page: params.page,
    limit: params.limit,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
    status: params.status,
  };
  return apiClient.get<PaginatedBookingsResponse>('/bookings/me', {
    query,
    token,
    signal,
  });
}

export function cancelBooking(
  bookingId: string,
  token: string,
): Promise<CancelBookingResponse> {
  return apiClient.post<CancelBookingResponse>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    undefined,
    { token },
  );
}
