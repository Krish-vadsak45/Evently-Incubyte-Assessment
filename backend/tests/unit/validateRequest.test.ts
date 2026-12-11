import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { BadRequestError } from '../../src/errors/AppError.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../src/middleware/validateRequest.js';

describe('validateRequest middleware', () => {
  const res = {} as Response;

  it('validates params into req.validatedParams and forwards BadRequestError on failure', () => {
    const schema = z.object({ id: z.string().length(24) });
    const middleware = validateParams(schema);

    const validReq = { params: { id: '507f1f77bcf86cd799439011' } } as unknown as Request;
    const okNext = vi.fn() as unknown as NextFunction;
    middleware(validReq, res, okNext);
    expect(okNext).toHaveBeenCalledWith();
    expect(validReq.validatedParams).toEqual({ id: '507f1f77bcf86cd799439011' });

    const invalidReq = { params: { id: 'bad' } } as unknown as Request;
    const errNext = vi.fn() as unknown as NextFunction;
    middleware(invalidReq, res, errNext);
    expect(vi.mocked(errNext).mock.calls[0]?.[0]).toBeInstanceOf(BadRequestError);
  });

  it('validates query into req.validatedQuery without mutating read-only req.query', () => {
    const schema = z.object({ page: z.coerce.number().int().min(1).default(1) });
    const middleware = validateQuery(schema);

    const reqWithReadOnlyQuery = {} as Request;
    Object.defineProperty(reqWithReadOnlyQuery, 'query', {
      get: () => ({ page: '3' }),
      enumerable: true,
    });

    const okNext = vi.fn() as unknown as NextFunction;
    middleware(reqWithReadOnlyQuery, res, okNext);
    expect(okNext).toHaveBeenCalledWith();
    expect(reqWithReadOnlyQuery.validatedQuery).toEqual({ page: 3 });

    const badReq = { query: { page: '-5' } } as unknown as Request;
    const errNext = vi.fn() as unknown as NextFunction;
    middleware(badReq, res, errNext);
    expect(vi.mocked(errNext).mock.calls[0]?.[0]).toBeInstanceOf(BadRequestError);
  });

  it('keeps validateBody functioning cleanly', () => {
    const schema = z.object({ name: z.string().trim().min(2) });
    const middleware = validateBody(schema);

    const req = { body: { name: '  Event  ' } } as unknown as Request;
    const next = vi.fn() as unknown as NextFunction;
    middleware(req, res, next);
    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ name: 'Event' });
  });
});
