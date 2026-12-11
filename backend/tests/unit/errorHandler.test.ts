import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { parseEnv } from '../../src/config/env.js';
import { createErrorHandler } from '../../src/middleware/errorHandler.js';

describe('errorHandler middleware (Unit)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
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
});
