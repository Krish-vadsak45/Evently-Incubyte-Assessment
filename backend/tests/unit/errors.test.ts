import { describe, expect, it } from 'vitest';
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../src/errors/AppError.js';

describe('AppError hierarchy', () => {
  it('constructs a base AppError with status, code, message, and details', () => {
    const err = new AppError('Validation failed', 422, 'VALIDATION_ERROR', { field: 'email' });

    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
    expect(err.message).toBe('Validation failed');
    expect(err.statusCode).toBe(422);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.details).toEqual({ field: 'email' });
    expect(err.isOperational).toBe(true);
  });

  it('provides semantic HTTP subclasses with expected status codes', () => {
    expect(new BadRequestError('Invalid input').statusCode).toBe(400);
    expect(new UnauthorizedError('Invalid credentials').statusCode).toBe(401);
    expect(new ForbiddenError('Admin access required').statusCode).toBe(403);
    expect(new NotFoundError('Event not found').statusCode).toBe(404);
    expect(new ConflictError('Duplicate event code').statusCode).toBe(409);
  });
});
