const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function parseDateInput(value: string | Date): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a rupee-denominated INR amount (e.g. ticketPrice = 499.5).
 */
export function formatINR(amountInRupees: number): string {
  if (!Number.isFinite(amountInRupees)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(amountInRupees);
}

/**
 * Formats an integer-paise amount as INR currency (e.g. ticketPricePaise = 49950 -> ₹499.50).
 */
export function formatINRFromPaise(amountInPaise: number): string {
  if (!Number.isFinite(amountInPaise)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(amountInPaise / 100);
}

export function formatEventDate(value: string | Date): string {
  const date = parseDateInput(value);
  if (!date) {
    return 'Invalid date';
  }
  return dateFormatter.format(date);
}

export function formatEventDateTime(value: string | Date): string {
  const date = parseDateInput(value);
  if (!date) {
    return 'Invalid date';
  }
  return dateTimeFormatter.format(date);
}
