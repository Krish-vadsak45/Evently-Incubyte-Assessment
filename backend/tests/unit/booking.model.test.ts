import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { BOOKING_STATUSES, Booking } from '../../src/models/Booking.js';

describe('Booking Model (Schema & Serialization)', () => {
  const validPayload = {
    userId: new mongoose.Types.ObjectId(),
    eventId: new mongoose.Types.ObjectId(),
    tickets: 3,
    ticketPriceAtBookingPaise: 1999,
    totalPricePaise: 5997,
  };

  it('validates a valid booking with default confirmed status and bookingDate', async () => {
    const booking = new Booking(validPayload);
    await expect(booking.validate()).resolves.toBeUndefined();

    expect(booking.status).toBe('confirmed');
    expect(booking.cancelledAt).toBeNull();
    expect(booking.bookingDate).toBeInstanceOf(Date);
    expect(BOOKING_STATUSES).toEqual(['confirmed', 'cancelled']);
  });

  it('rejects missing required fields and unsupported statuses', async () => {
    const empty = new Booking({});
    await expect(empty.validate()).rejects.toBeInstanceOf(mongoose.Error.ValidationError);

    const invalidStatus = new Booking({ ...validPayload, status: 'pending' });
    await expect(invalidStatus.validate()).rejects.toThrow(/status/i);
  });

  it('rejects invalid ticket counts and invalid paise amounts', async () => {
    const zeroTickets = new Booking({ ...validPayload, tickets: 0 });
    await expect(zeroTickets.validate()).rejects.toThrow(/tickets/i);

    const fractionalTickets = new Booking({ ...validPayload, tickets: 1.5 });
    await expect(fractionalTickets.validate()).rejects.toThrow(/integer/i);

    const negativeSnapshot = new Booking({ ...validPayload, ticketPriceAtBookingPaise: -1 });
    await expect(negativeSnapshot.validate()).rejects.toThrow(/ticketPriceAtBookingPaise/i);

    const fractionalTotal = new Booking({ ...validPayload, totalPricePaise: 59.97 });
    await expect(fractionalTotal.validate()).rejects.toThrow(/integer/i);
  });

  it('serializes INR prices from integer paise and hides __v in toJSON', () => {
    const booking = new Booking(validPayload);
    const json = booking.toJSON() as unknown as Record<string, unknown>;

    expect(json.ticketPriceAtBooking).toBe(19.99);
    expect(json.totalPrice).toBe(59.97);
    expect(json.__v).toBeUndefined();
  });

  it('defines only the required non-redundant schema indexes', () => {
    const indexSpecs = Booking.schema.indexes().map(([fields]) => fields);
    expect(indexSpecs).toContainEqual({ userId: 1, bookingDate: -1, _id: -1 });
    expect(indexSpecs).toContainEqual({ userId: 1, createdAt: -1, _id: -1 });
    expect(indexSpecs).toContainEqual({ userId: 1, totalPricePaise: -1, _id: -1 });
    expect(indexSpecs).toContainEqual({ eventId: 1, status: 1 });
    expect(indexSpecs).not.toContainEqual({ _id: 1, userId: 1, status: 1 });
  });
});
