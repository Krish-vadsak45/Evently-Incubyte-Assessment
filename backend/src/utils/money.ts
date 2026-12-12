import { BadRequestError } from '../errors/AppError.js';

const PAISE_PER_INR = 100;
const PRECISION_EPSILON = 1e-6;

/**
 * Converts a non-negative INR amount (max 2 decimal places) to exact integer paise.
 */
export function toPaise(inrAmount: number): number {
  if (!Number.isFinite(inrAmount) || inrAmount < 0) {
    throw new BadRequestError('Monetary amount must be a finite non-negative number');
  }

  const scaled = inrAmount * PAISE_PER_INR;
  const rounded = Math.round(scaled);
  if (Math.abs(scaled - rounded) > PRECISION_EPSILON) {
    throw new BadRequestError('Monetary amount must have at most 2 decimal places');
  }
  if (!Number.isSafeInteger(rounded)) {
    throw new BadRequestError('Monetary amount exceeds maximum safe integer paise');
  }

  return rounded;
}

/**
 * Converts non-negative integer paise to INR major units.
 */
export function fromPaise(paise: number): number {
  if (!Number.isInteger(paise) || paise < 0) {
    throw new BadRequestError('Paise value must be a non-negative integer');
  }
  return paise / PAISE_PER_INR;
}

/**
 * Computes exact booking total in integer paise without floating-point drift.
 */
export function calculateBookingTotalPaise(unitPricePaise: number, tickets: number): number {
  if (!Number.isSafeInteger(unitPricePaise) || unitPricePaise < 0) {
    throw new BadRequestError('Unit price in paise must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(tickets) || tickets < 1) {
    throw new BadRequestError('Ticket quantity must be a positive safe integer');
  }

  const total = unitPricePaise * tickets;
  if (!Number.isSafeInteger(total)) {
    throw new BadRequestError('Booking total exceeds maximum safe integer paise');
  }

  return total;
}
