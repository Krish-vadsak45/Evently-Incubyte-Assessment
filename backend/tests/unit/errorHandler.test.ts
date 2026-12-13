import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { AppError, BadRequestError, ForbiddenError } from '../../src/errors/AppError.js';
import { createErrorHandler } from '../../src/middleware/errorHandler.js';

describe('errorHandler middleware (Unit)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'error-handler-unit-test-secret-at-least-32-chars',
  });

  const prodEnv = parseEnv({
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb://localhost:27017/evently-test',
    JWT_SECRET: 'error-handler-unit-test-secret-at-least-32-chars',
  });

  function createMockRes() {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    return {
      res: { status } as unknown as Response,
      status,
      json,
    };
  }

  it('maps Mongoose CastError to 400 BAD_REQUEST', () => {
    const handler = createErrorHandler(testEnv);
    const { res, status, json } = createMockRes();
    const castErr = new mongoose.Error.CastError('ObjectId', 'bad-id', '_id');

    handler(castErr, {} as Request, res, vi.fn() as unknown as NextFunction);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Invalid identifier format',
      },
    });
  });

  it('maps Mongoose duplicate key 11000 to 409 CONFLICT and ValidationError to 400', () => {
    const handler = createErrorHandler(testEnv);

    const dup = createMockRes();
    handler({ code: 11000 }, {} as Request, dup.res, vi.fn() as unknown as NextFunction);
    expect(dup.status).toHaveBeenCalledWith(409);

    const val = createMockRes();
    handler(
      new mongoose.Error.ValidationError(),
      {} as Request,
      val.res,
      vi.fn() as unknown as NextFunction,
    );
    expect(val.status).toHaveBeenCalledWith(400);
  });

  it('maps AppError and ForbiddenError with exact statusCode, code, and message', () => {
    const handler = createErrorHandler(testEnv);

    const custom = createMockRes();
    handler(
      new AppError('Custom conflict', 409, 'CUSTOM_CONFLICT'),
      {} as Request,
      custom.res,
      vi.fn() as unknown as NextFunction,
    );
    expect(custom.status).toHaveBeenCalledWith(409);
    expect(custom.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'CUSTOM_CONFLICT',
        message: 'Custom conflict',
      },
    });

    const forbidden = createMockRes();
    handler(
      new ForbiddenError('Origin not allowed by CORS'),
      {} as Request,
      forbidden.res,
      vi.fn() as unknown as NextFunction,
    );
    expect(forbidden.status).toHaveBeenCalledWith(403);
    expect(forbidden.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'Origin not allowed by CORS',
      },
    });
  });

  it('preserves optional validation details on BadRequestError', () => {
    const handler = createErrorHandler(testEnv);
    const { res, status, json } = createMockRes();
    const details = [{ path: 'seats', message: 'Must be positive' }];

    handler(
      new BadRequestError('Validation failed', details),
      {} as Request,
      res,
      vi.fn() as unknown as NextFunction,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Validation failed',
        details,
      },
    });
  });

  it('maps malformed JSON SyntaxError with status 400 to 400 BAD_REQUEST', () => {
    const handler = createErrorHandler(testEnv);
    const { res, status, json } = createMockRes();
    const syntaxErr = Object.assign(new SyntaxError('Unexpected token'), { status: 400 });

    handler(syntaxErr, {} as Request, res, vi.fn() as unknown as NextFunction);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Malformed JSON request body',
      },
    });
  });

  it('maps oversized JSON payload errors to 413 without leaking parser details', () => {
    const handler = createErrorHandler(testEnv);
    const { res, status, json } = createMockRes();
    handler(Object.assign(new Error('body too large'), { status: 413, type: 'entity.too.large' }), {} as Request, res, vi.fn() as unknown as NextFunction);
    expect(status).toHaveBeenCalledWith(413);
    expect(json).toHaveBeenCalledWith({ success: false, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds the 16 KB limit' } });
  });

  it('maps generic Error to 500 INTERNAL_SERVER_ERROR without leaking internal message in production', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handler = createErrorHandler(prodEnv);
    const { res, status, json } = createMockRes();

    handler(
      new Error('mongodb://internal-secret-connection-failed'),
      {} as Request,
      res,
      vi.fn() as unknown as NextFunction,
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
    expect(JSON.stringify(json.mock.calls[0]?.[0])).not.toContain('internal-secret-connection-failed');
    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
