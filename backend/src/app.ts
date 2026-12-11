import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { EnvConfig } from './config/env.js';
import { ForbiddenError } from './errors/AppError.js';
import { createErrorHandler } from './middleware/errorHandler.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createBookingRouter, createEventBookingRouter } from './routes/booking.routes.js';
import { createEventRouter } from './routes/event.routes.js';
import { healthRouter } from './routes/health.routes.js';

/**
 * Builds the configured Express application without opening a network port
 * or connecting to the database, enabling isolated Supertest testing.
 */
export function createApp(env: EnvConfig): Express {
  const app = express();

  if (env.trustProxy) {
    app.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.clientOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new ForbiddenError('Origin not allowed by CORS'));
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json({ limit: '16kb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/auth', createAuthRouter(env));
  app.use('/api/events', createEventBookingRouter(env));
  app.use('/api/events', createEventRouter(env));
  app.use('/api/bookings', createBookingRouter(env));

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  app.use(createErrorHandler(env));

  return app;
}
