import { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { BookingService } from '../services/booking.service.js';
import {
  BookingIdParam,
  BookTicketsInput,
  ListMyBookingsQuery,
} from '../validators/booking.validator.js';
import { EventIdParam } from '../validators/event.validator.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user.id;
}

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  bookTickets = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id: eventId } = req.validatedParams as EventIdParam;
    const { tickets } = req.body as BookTicketsInput;
    const result = await this.bookingService.bookTickets(userId, eventId, tickets);

    res.status(201).json({
      success: true,
      data: result,
    });
  };

  getMyBookings = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = req.validatedQuery as ListMyBookingsQuery;
    const result = await this.bookingService.getUserBookings(userId, query);

    res.status(200).json({
      success: true,
      data: result,
    });
  };

  cancelBooking = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id: bookingId } = req.validatedParams as BookingIdParam;
    const result = await this.bookingService.cancelBooking(bookingId, userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  };
}
