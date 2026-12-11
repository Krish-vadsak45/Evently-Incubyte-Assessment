import { describe, expect, it } from 'vitest';
import {
  formatEventDate,
  formatEventDateTime,
  formatINR,
  formatINRFromPaise,
} from '../../src/utils/formatters.js';

describe('Formatters Utility (Unit)', () => {
  it('formats standard INR amounts and paise values accurately', () => {
    expect(formatINR(499.5)).toBe('₹499.50');
    expect(formatINRFromPaise(49950)).toBe('₹499.50');
  });

  it('formats zero INR amount', () => {
    expect(formatINR(0)).toBe('₹0.00');
    expect(formatINRFromPaise(0)).toBe('₹0.00');
  });

  it('formats large INR amounts using Indian digit grouping', () => {
    expect(formatINR(1234567.89)).toBe('₹12,34,567.89');
  });

  it('formats valid dates consistently', () => {
    const formatted = formatEventDate('2027-08-20T14:30:00.000Z');
    expect(formatted).not.toBe('Invalid date');
    expect(formatted).toContain('2027');
  });

  it('formats valid date-times consistently', () => {
    const formatted = formatEventDateTime(new Date('2027-08-20T14:30:00.000Z'));
    expect(formatted).not.toBe('Invalid date');
    expect(formatted).toContain('2027');
  });

  it('returns a stable fallback for invalid dates', () => {
    expect(formatEventDate('not-a-date')).toBe('Invalid date');
    expect(formatEventDateTime('')).toBe('Invalid date');
    expect(formatEventDate(new Date('invalid'))).toBe('Invalid date');
  });
});
