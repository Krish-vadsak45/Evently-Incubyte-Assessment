import { Router } from 'express';
import { getDatabaseStatus, isDatabaseConnected } from '../config/database.js';

export const healthRouter = Router();

/**
 * Lightweight readiness probe checking Express and MongoDB connectivity.
 * Never exposes secrets, URIs, or internal runtime configuration.
 */
healthRouter.get('/', (_req, res) => {
  const connected = isDatabaseConnected();
  const database = getDatabaseStatus();

  if (!connected) {
    res.status(503).json({
      success: false,
      data: {
        status: 'degraded',
        database,
      },
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database connection is unavailable',
      },
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      database,
    },
  });
});
