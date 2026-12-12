import { describe, expect, it } from 'vitest';
import {
  calculateBookingTotalPaise,
  fromPaise,
  toPaise,
} from '../../src/utils/money.js';

describe('INR Monetary Utilities (Integer Paise)', () => {
  it('converts valid INR amounts to exact integer paise', () => {
    expect(toPaise(0)).toBe(0);
    expect(toPaise(499)).toBe(49900);
    expect(toPaise(19.99)).toBe(1999);
    expect(toPaise(10.5)).toBe(1050);
    expect(toPaise(199.95)).toBe(19995);
  });

  it('rejects negative, non-finite, or over-precision INR values', () => {
    expect(() => toPaise(-1)).toThrow();
    expect(() => toPaise(Number.NaN)).toThrow();
    expect(() => toPaise(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => toPaise(12.345)).toThrow();
  });

  it('converts integer paise back to INR major units without floating-point drift', () => {
    expect(fromPaise(0)).toBe(0);
    expect(fromPaise(49900)).toBe(499);
    expect(fromPaise(5997)).toBe(59.97);
  });

  it('rejects negative or non-integer paise in fromPaise', () => {
    expect(() => fromPaise(-10)).toThrow();
    expect(() => fromPaise(10.5)).toThrow();
  });

  it('calculates exact booking totals in integer paise without IEEE-754 drift', () => {
    const unitPaise = toPaise(19.99);
    const totalPaise = calculateBookingTotalPaise(unitPaise, 3);

    expect(totalPaise).toBe(5997);
    expect(fromPaise(totalPaise)).toBe(59.97);
  });

  it('rejects invalid ticket counts or paise in calculateBookingTotalPaise', () => {
    expect(() => calculateBookingTotalPaise(1000, 0)).toThrow();
    expect(() => calculateBookingTotalPaise(1000, 1.5)).toThrow();
    expect(() => calculateBookingTotalPaise(-100, 2)).toThrow();
    expect(() => calculateBookingTotalPaise(10.5, 2)).toThrow();
  });

  it('accepts safe-integer boundaries and rejects paise or total overflow beyond MAX_SAFE_INTEGER', () => {
    expect(toPaise(90071992547409)).toBe(9007199254740900);
    expect(() => toPaise(90071992547410)).toThrow(/safe integer/i);

    expect(calculateBookingTotalPaise(0, Number.MAX_SAFE_INTEGER)).toBe(0);
    expect(calculateBookingTotalPaise(Number.MAX_SAFE_INTEGER, 1)).toBe(Number.MAX_SAFE_INTEGER);

    expect(() =>
      calculateBookingTotalPaise(Math.floor(Number.MAX_SAFE_INTEGER / 2) + 1, 2),
    ).toThrow(/safe integer/i);
    expect(() => calculateBookingTotalPaise(Number.MAX_SAFE_INTEGER + 1, 1)).toThrow(
      /safe integer/i,
    );
    expect(() => calculateBookingTotalPaise(1, Number.MAX_SAFE_INTEGER + 1)).toThrow(
      /safe integer/i,
    );
  });
});
