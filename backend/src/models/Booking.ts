import mongoose, { HydratedDocument, Model, Schema, Types } from 'mongoose';
import { fromPaise } from '../utils/money.js';
import { integerFieldValidator } from './schemaValidators.js';

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface IBooking {
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  tickets: number;
  ticketPriceAtBookingPaise: number;
  totalPricePaise: number;
  bookingDate: Date;
  status: BookingStatus;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingDocument = HydratedDocument<IBooking>;

const bookingSchema = new Schema<IBooking>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'eventId is required'],
    },
    tickets: {
      type: Number,
      required: [true, 'tickets is required'],
      min: [1, 'tickets must be at least 1'],
      validate: integerFieldValidator,
    },
    ticketPriceAtBookingPaise: {
      type: Number,
      required: [true, 'ticketPriceAtBookingPaise is required'],
      min: [0, 'ticketPriceAtBookingPaise must be non-negative'],
      validate: integerFieldValidator,
    },
    totalPricePaise: {
      type: Number,
      required: [true, 'totalPricePaise is required'],
      min: [0, 'totalPricePaise must be non-negative'],
      validate: integerFieldValidator,
    },
    bookingDate: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: 'status must be either confirmed or cancelled',
      },
      default: 'confirmed',
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const serialized = ret as unknown as Record<string, unknown>;
        if (typeof serialized.ticketPriceAtBookingPaise === 'number') {
          serialized.ticketPriceAtBooking = fromPaise(serialized.ticketPriceAtBookingPaise);
        }
        if (typeof serialized.totalPricePaise === 'number') {
          serialized.totalPrice = fromPaise(serialized.totalPricePaise);
        }
        delete serialized.__v;
        return serialized;
      },
    },
  },
);

bookingSchema.index({ userId: 1, bookingDate: -1, _id: -1 });
bookingSchema.index({ userId: 1, createdAt: -1, _id: -1 });
bookingSchema.index({ userId: 1, totalPricePaise: -1, _id: -1 });
bookingSchema.index({ eventId: 1, status: 1 });

export const Booking: Model<IBooking> =
  (mongoose.models.Booking as Model<IBooking> | undefined) ??
  mongoose.model<IBooking>('Booking', bookingSchema);
