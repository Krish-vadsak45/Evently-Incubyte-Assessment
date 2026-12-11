import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { EVENT_CATEGORIES, Event } from '../../src/models/Event.js';

describe('Event Model (Schema & Validation)', () => {
  const validPayload = {
    eventCode: ' evt-2027-indie ',
    name: '  Indie Music Night  ',
    description: 'An evening of live acoustic and indie rock performances.',
    venue: '  Phoenix Marketcity Arena, Bengaluru  ',
    category: 'Concert',
    dateTime: new Date('2027-06-15T14:30:00.000Z'),
    ticketPricePaise: 149950,
    seatsAvailable: 250,
  };

  it('validates a valid event and normalizes eventCode and category', async () => {
    const event = new Event(validPayload);
    await expect(event.validate()).resolves.toBeUndefined();

    expect(event.eventCode).toBe('EVT-2027-INDIE');
    expect(event.name).toBe('Indie Music Night');
    expect(event.venue).toBe('Phoenix Marketcity Arena, Bengaluru');
    expect(event.category).toBe('concert');
    expect(EVENT_CATEGORIES).toContain('conference');
  });

  it('rejects missing required fields and unsupported categories', async () => {
    const empty = new Event({});
    await expect(empty.validate()).rejects.toBeInstanceOf(mongoose.Error.ValidationError);

    const badCategory = new Event({ ...validPayload, category: 'hackathon' });
    await expect(badCategory.validate()).rejects.toThrow(/category/i);
  });

  it('rejects negative or non-integer ticketPricePaise and seatsAvailable', async () => {
    const negativePrice = new Event({ ...validPayload, ticketPricePaise: -1 });
    await expect(negativePrice.validate()).rejects.toThrow(/ticketPricePaise/i);

    const fractionalPaise = new Event({ ...validPayload, ticketPricePaise: 99.5 });
    await expect(fractionalPaise.validate()).rejects.toThrow(/integer/i);

    const negativeSeats = new Event({ ...validPayload, seatsAvailable: -5 });
    await expect(negativeSeats.validate()).rejects.toThrow(/seatsAvailable/i);

    const fractionalSeats = new Event({ ...validPayload, seatsAvailable: 10.5 });
    await expect(fractionalSeats.validate()).rejects.toThrow(/integer/i);
  });

  it('serializes INR ticketPrice from paise and hides __v in toJSON', () => {
    const event = new Event(validPayload);
    const json = event.toJSON() as unknown as Record<string, unknown>;

    expect(json.ticketPrice).toBe(1499.5);
    expect(json.ticketPricePaise).toBe(149950);
    expect(json.__v).toBeUndefined();
  });
});
