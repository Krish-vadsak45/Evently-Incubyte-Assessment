import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';
import { BadRequestError } from '../errors/AppError.js';

function parseWithSchema<T>(schema: ZodType<T>, rawValue: unknown): T {
  const parsed = schema.safeParse(rawValue);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    throw new BadRequestError('Validation failed', details);
  }
  return parsed.data;
}

export function validateBody<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = parseWithSchema(schema, req.body);
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function validateParams<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.validatedParams = parseWithSchema(schema, req.params);
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function validateQuery<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.validatedQuery = parseWithSchema(schema, req.query);
      next();
    } catch (err) {
      next(err);
    }
  };
}
