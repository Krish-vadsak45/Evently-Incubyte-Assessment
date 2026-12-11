import { Booking } from '../models/Booking.js';

export interface IBookingRepository {
  existsForEvent(eventId: string): Promise<boolean>;
  hasConfirmedBookingsForEvent(eventId: string): Promise<boolean>;
}

export class MongooseBookingRepository implements IBookingRepository {
  async existsForEvent(eventId: string): Promise<boolean> {
    const found = await Booking.exists({ eventId });
    return found !== null;
  }

  async hasConfirmedBookingsForEvent(eventId: string): Promise<boolean> {
    const found = await Booking.exists({ eventId, status: 'confirmed' });
    return found !== null;
  }
}
