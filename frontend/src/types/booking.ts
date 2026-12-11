import { PaginationMeta } from './api.ts';
import { EventCategory, SortOrder } from './event.ts';

export type BookingStatus = 'confirmed' | 'cancelled';
export type BookingSortField = 'bookingDate' | 'createdAt' | 'totalPrice';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: number;
  ticketPriceAtBookingPaise: number;
  totalPrice: number;
  totalPricePaise: number;
  bookingDate: string;
  status: BookingStatus;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingWithEvent extends Booking {
  event: BookingEventSummary | null;
}

export interface BookTicketsRequest {
  tickets: number;
}

export interface BookTicketsResponse {
  booking: Booking;
  event: BookingEventSummary;
}

export type CancelBookingResponse = BookTicketsResponse;

export interface ListMyBookingsQuery {
  page?: number;
  limit?: number;
  sortBy?: BookingSortField;
  sortOrder?: SortOrder;
  status?: BookingStatus;
}

export interface PaginatedBookingsResponse {
  bookings: BookingWithEvent[];
  pagination: PaginationMeta;
}
