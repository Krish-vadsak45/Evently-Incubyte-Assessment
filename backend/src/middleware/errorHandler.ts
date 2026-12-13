import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { EnvConfig } from '../config/env.js';
import { AppError } from '../errors/AppError.js';
import { isMongoDuplicateKeyError } from '../utils/mongoErrors.js';

function isMalformedJsonError(err: unknown): boolean {
  return err instanceof SyntaxError && 'status' in err && err.status === 400;
}

export function createErrorHandler(env: EnvConfig) {
  return (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    if (typeof err === 'object' && err !== null) {
      const parserStatus = 'status' in err ? err.status : undefined;
      const parserStatusCode = 'statusCode' in err ? err.statusCode : undefined;
      if (parserStatus === 413 || parserStatusCode === 413) {
        res.status(413).json({
          success: false,
          error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds the 16 KB limit' },
        });
        return;
      }
    }

    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
        },
      });
      return;
    }

    if (isMongoDuplicateKeyError(err)) {
      res.status(409).json({
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'A resource with this unique value already exists',
        },
      });
      return;
    }

    if (err instanceof mongoose.Error.CastError) {
      res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Invalid identifier format',
        },
      });
      return;
    }

    if (err instanceof mongoose.Error.ValidationError) {
      res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Validation failed',
        },
      });
      return;
    }

    if (isMalformedJsonError(err)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Malformed JSON request body',
        },
      });
      return;
    }

    if (env.nodeEnv !== 'production') {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.error('Unhandled error:', errorMessage);
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  };
}
