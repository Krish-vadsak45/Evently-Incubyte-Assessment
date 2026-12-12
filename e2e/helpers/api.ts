import { E2E_CONFIG } from './constants.js';

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface AuthResponseDto {
  token: string;
  user: AuthUserDto;
}

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: 'concert' | 'conference' | 'sports' | 'theatre' | 'workshop' | 'other';
  dateTime: string;
  ticketPrice: number;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: number;
  ticketPriceAtBookingPaise: number;
  totalPrice: number;
  totalPricePaise: number;
  status: 'confirmed' | 'cancelled';
  bookingDate: string;
  cancelledAt: string | null;
}

async function assertOk(res: Response, context: string): Promise<void> {
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`${context} failed with HTTP ${res.status}: ${body}`);
  }
}

export async function resetDatabase(): Promise<void> {
  const res = await fetch(`${E2E_CONFIG.controlOrigin}/reset`, { method: 'POST' });
  await assertOk(res, 'resetDatabase');
}

export async function seedPastEvent(
  overrides: Partial<{
    eventCode: string;
    name: string;
    description: string;
    venue: string;
    category: EventDto['category'];
    dateTime: string;
    ticketPricePaise: number;
    seatsAvailable: number;
  }> = {},
): Promise<EventDto> {
  const res = await fetch(`${E2E_CONFIG.controlOrigin}/seed-past-event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(overrides),
  });
  await assertOk(res, 'seedPastEvent');
  const data = (await res.json()) as { event: EventDto & { _id?: string } };
  return {
    ...data.event,
    id: data.event.id ?? String(data.event._id),
  };
}

export async function setEventDate(eventId: string, dateTimeIso: string): Promise<void> {
  const res = await fetch(`${E2E_CONFIG.controlOrigin}/set-event-date`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventId, dateTime: dateTimeIso }),
  });
  await assertOk(res, 'setEventDate');
}

export async function loginViaApi(email: string, password: string): Promise<AuthResponseDto> {
  const res = await fetch(`${E2E_CONFIG.backendApiUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  await assertOk(res, 'loginViaApi');
  const json = (await res.json()) as { success: true; data: AuthResponseDto };
  return json.data;
}

export async function registerViaApi(
  name: string,
  email: string,
  password: string,
): Promise<AuthResponseDto> {
  const res = await fetch(`${E2E_CONFIG.backendApiUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  await assertOk(res, 'registerViaApi');
  const json = (await res.json()) as { success: true; data: AuthResponseDto };
  return json.data;
}

export interface CreateEventApiInput {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventDto['category'];
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export async function createEventViaApi(
  adminToken: string,
  input: CreateEventApiInput,
): Promise<EventDto> {
  const res = await fetch(`${E2E_CONFIG.backendApiUrl}/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(input),
  });
  await assertOk(res, 'createEventViaApi');
  const json = (await res.json()) as { success: true; data: { event: EventDto } };
  return json.data.event;
}

export async function updateEventPriceViaApi(
  adminToken: string,
  eventId: string,
  ticketPrice: number,
): Promise<EventDto> {
  const res = await fetch(`${E2E_CONFIG.backendApiUrl}/events/${eventId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ ticketPrice }),
  });
  await assertOk(res, 'updateEventPriceViaApi');
  const json = (await res.json()) as { success: true; data: { event: EventDto } };
  return json.data.event;
}

export async function bookTicketsViaApi(
  userToken: string,
  eventId: string,
  tickets: number,
): Promise<{ booking: BookingDto; event: EventDto }> {
  const res = await fetch(`${E2E_CONFIG.backendApiUrl}/events/${eventId}/book`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({ tickets }),
  });
  await assertOk(res, 'bookTicketsViaApi');
  const json = (await res.json()) as {
    success: true;
    data: { booking: BookingDto; event: EventDto };
  };
  return json.data;
}

export async function cancelBookingViaApi(userToken: string, bookingId: string): Promise<void> {
  const res = await fetch(`${E2E_CONFIG.backendApiUrl}/bookings/${bookingId}/cancel`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${userToken}`,
    },
  });
  await assertOk(res, 'cancelBookingViaApi');
}
