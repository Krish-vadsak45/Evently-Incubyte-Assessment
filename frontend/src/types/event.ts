import { PaginationMeta } from './api.ts';

export type EventCategory =
  | 'concert'
  | 'conference'
  | 'sports'
  | 'theatre'
  | 'workshop'
  | 'other';

export type EventSortField = 'dateTime' | 'ticketPrice' | 'name' | 'createdAt';
export type SortOrder = 'asc' | 'desc';

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  ticketPricePaise: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventListQuery {
  page?: number;
  limit?: number;
  sortBy?: EventSortField;
  sortOrder?: SortOrder;
}

export interface EventSearchQuery extends EventListQuery {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export interface PaginatedEventsResponse {
  events: Event[];
  pagination: PaginationMeta;
}

export interface EventResponse {
  event: Event;
}

export interface CreateEventRequest {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventRequest = Partial<CreateEventRequest>;

export interface AddSeatsRequest {
  seats: number;
}
