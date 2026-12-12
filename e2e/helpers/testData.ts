import { CreateEventApiInput } from './api.js';

let counter = 0;

function nextSuffix(): string {
  counter += 1;
  return `${Date.now()}-${counter}`;
}

export function futureIso(daysAhead = 7): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

export function futureDateTimeLocal(daysAhead = 10): string {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function buildUniqueUser(prefix = 'e2e-user'): {
  name: string;
  email: string;
  password: string;
} {
  const suffix = nextSuffix();
  return {
    name: `User ${suffix}`,
    email: `${prefix}-${suffix}@evently.test`,
    password: 'UserPassword123!',
  };
}

export function buildEventPayload(
  overrides: Partial<CreateEventApiInput> = {},
): CreateEventApiInput {
  const suffix = nextSuffix();
  return {
    eventCode: `EVT-${counter}-${Date.now().toString().slice(-6)}`,
    name: `Playwright Event ${suffix}`,
    description: 'End-to-end verified event with full transactional booking support.',
    venue: 'Bengaluru Convention Center',
    category: 'conference',
    dateTime: futureIso(14),
    ticketPrice: 750,
    seatsAvailable: 40,
    ...overrides,
  };
}
