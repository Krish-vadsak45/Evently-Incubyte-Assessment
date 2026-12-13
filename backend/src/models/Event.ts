import mongoose, { HydratedDocument, Model, Schema } from 'mongoose';
import { fromPaise } from '../utils/money.js';
import { integerFieldValidator } from './schemaValidators.js';

export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'workshop',
  'other',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface IEvent {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPricePaise: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export type EventDocument = HydratedDocument<IEvent>;

const eventSchema = new Schema<IEvent>(
  {
    eventCode: {
      type: String,
      required: [true, 'Event code is required'],
      trim: true,
      uppercase: true,
      minlength: [3, 'Event code must be at least 3 characters'],
      maxlength: [32, 'Event code must not exceed 32 characters'],
    },
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      minlength: [3, 'Event name must be at least 3 characters'],
      maxlength: [150, 'Event name must not exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [10, 'Event description must be at least 10 characters'],
      maxlength: [3000, 'Event description must not exceed 3000 characters'],
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
      minlength: [2, 'Venue must be at least 2 characters'],
      maxlength: [150, 'Venue must not exceed 150 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      lowercase: true,
      enum: {
        values: EVENT_CATEGORIES,
        message: 'Category must be one of concert, conference, sports, theatre, workshop, or other',
      },
    },
    dateTime: {
      type: Date,
      required: [true, 'Event dateTime is required'],
    },
    ticketPricePaise: {
      type: Number,
      required: [true, 'ticketPricePaise is required'],
      min: [0, 'ticketPricePaise must be non-negative'],
      validate: integerFieldValidator,
    },
    seatsAvailable: {
      type: Number,
      required: [true, 'seatsAvailable is required'],
      min: [0, 'seatsAvailable must be non-negative'],
      validate: integerFieldValidator,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const serialized = ret as unknown as Record<string, unknown>;
        if (typeof serialized.ticketPricePaise === 'number') {
          serialized.ticketPrice = fromPaise(serialized.ticketPricePaise);
        }
        delete serialized.__v;
        return serialized;
      },
    },
  },
);

eventSchema.index({ eventCode: 1 }, { unique: true });
eventSchema.index({ dateTime: 1, _id: 1 });
eventSchema.index({ category: 1, dateTime: 1 });
eventSchema.index({ ticketPricePaise: 1, dateTime: 1 });
eventSchema.index({ ticketPricePaise: 1, _id: 1 });
eventSchema.index({ name: 1, _id: 1 });
eventSchema.index({ createdAt: 1, _id: 1 });

export const Event: Model<IEvent> =
  (mongoose.models.Event as Model<IEvent> | undefined) ??
  mongoose.model<IEvent>('Event', eventSchema);
