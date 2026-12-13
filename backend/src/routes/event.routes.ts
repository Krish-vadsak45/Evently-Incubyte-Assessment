import { RequestHandler, Router } from 'express';
import { EnvConfig } from '../config/env.js';
import { MongooseTransactionRunner } from '../config/transaction.js';
import { EventController } from '../controllers/event.controller.js';
import { authorize, createAuthenticateMiddleware } from '../middleware/auth.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validateRequest.js';
import { MongooseBookingRepository } from '../repositories/booking.repository.js';
import { MongooseEventRepository } from '../repositories/event.repository.js';
import { MongooseUserRepository } from '../repositories/user.repository.js';
import { EventService } from '../services/event.service.js';
import {
  SearchEventsQuery,
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator.js';

/**
 * Enforces admin authentication + authorization only when includePast=true is requested;
 * default public event discovery proceeds without requiring authentication.
 */
function requireAdminIfIncludePast(
  authenticate: RequestHandler,
  requireAdmin: RequestHandler,
): RequestHandler {
  return (req, res, next) => {
    const query = req.validatedQuery as SearchEventsQuery;
    if (!query.includePast) {
      next();
      return;
    }

    authenticate(req, res, (authErr?: unknown) => {
      if (authErr) {
        next(authErr);
        return;
      }
      requireAdmin(req, res, next);
    });
  };
}

export function createEventRouter(env: EnvConfig): Router {
  const router = Router();
  const userRepository = new MongooseUserRepository();
  const eventRepository = new MongooseEventRepository();
  const bookingRepository = new MongooseBookingRepository();
  const eventService = new EventService(eventRepository, bookingRepository, () => new Date(), new MongooseTransactionRunner());
  const eventController = new EventController(eventService);

  const authenticate = createAuthenticateMiddleware(env, userRepository);
  const requireAdmin = authorize('admin');

  router.get('/', validateQuery(listEventsQuerySchema), eventController.listUpcoming);
  router.get(
    '/search',
    validateQuery(searchEventsQuerySchema),
    requireAdminIfIncludePast(authenticate, requireAdmin),
    eventController.search,
  );
  router.get('/:id', validateParams(eventIdParamSchema), eventController.getById);

  router.post(
    '/',
    authenticate,
    requireAdmin,
    validateBody(createEventSchema),
    eventController.create,
  );
  router.put(
    '/:id',
    authenticate,
    requireAdmin,
    validateParams(eventIdParamSchema),
    validateBody(updateEventSchema),
    eventController.update,
  );
  router.delete(
    '/:id',
    authenticate,
    requireAdmin,
    validateParams(eventIdParamSchema),
    eventController.remove,
  );
  router.post(
    '/:id/add-seats',
    authenticate,
    requireAdmin,
    validateParams(eventIdParamSchema),
    validateBody(addSeatsSchema),
    eventController.addSeats,
  );

  return router;
}
