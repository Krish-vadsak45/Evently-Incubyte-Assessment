import { RequestHandler, Router } from 'express';
import { EnvConfig } from '../config/env.js';
import { MongooseTransactionRunner } from '../config/transaction.js';
import { BookingController } from '../controllers/booking.controller.js';
import { createAuthenticateMiddleware } from '../middleware/auth.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validateRequest.js';
import { MongooseBookingRepository } from '../repositories/booking.repository.js';
import { MongooseEventRepository } from '../repositories/event.repository.js';
import { MongooseUserRepository } from '../repositories/user.repository.js';
import { BookingService } from '../services/booking.service.js';
import {
  bookingIdParamSchema,
  bookTicketsSchema,
  listMyBookingsQuerySchema,
} from '../validators/booking.validator.js';
import { eventIdParamSchema } from '../validators/event.validator.js';

function createBookingRouteContext(env: EnvConfig): {
  bookingController: BookingController;
  authenticate: RequestHandler;
} {
  const userRepository = new MongooseUserRepository();
  const eventRepository = new MongooseEventRepository();
  const bookingRepository = new MongooseBookingRepository();
  const transactionRunner = new MongooseTransactionRunner();
  const bookingService = new BookingService(eventRepository, bookingRepository, transactionRunner);
  const bookingController = new BookingController(bookingService);
  const authenticate = createAuthenticateMiddleware(env, userRepository);

  return { bookingController, authenticate };
}

export function createEventBookingRouter(env: EnvConfig): Router {
  const router = Router();
  const { bookingController, authenticate } = createBookingRouteContext(env);

  router.post(
    '/:id/book',
    authenticate,
    validateParams(eventIdParamSchema),
    validateBody(bookTicketsSchema),
    bookingController.bookTickets,
  );

  return router;
}

export function createBookingRouter(env: EnvConfig): Router {
  const router = Router();
  const { bookingController, authenticate } = createBookingRouteContext(env);

  router.get(
    '/me',
    authenticate,
    validateQuery(listMyBookingsQuerySchema),
    bookingController.getMyBookings,
  );

  router.post(
    '/:id/cancel',
    authenticate,
    validateParams(bookingIdParamSchema),
    bookingController.cancelBooking,
  );

  return router;
}
