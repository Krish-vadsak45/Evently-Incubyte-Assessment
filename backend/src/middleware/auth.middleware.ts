import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { EnvConfig } from '../config/env.js';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';
import { UserRole } from '../models/User.js';
import { IUserRepository } from '../repositories/user.repository.js';
import { verifyAccessToken } from '../utils/jwt.js';

function extractBearerToken(authorizationHeader: string | undefined): string {
  if (!authorizationHeader) {
    throw new UnauthorizedError('Missing authorization header');
  }

  const parts = authorizationHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    throw new UnauthorizedError('Invalid authorization header format');
  }

  return parts[1];
}

/**
 * Verifies Bearer JWT, confirms the user still exists in MongoDB,
 * and attaches the authoritative database identity & role to req.user.
 */
export function createAuthenticateMiddleware(env: EnvConfig, userRepository: IUserRepository) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      const payload = verifyAccessToken(token, env.jwtSecret);

      if (!Types.ObjectId.isValid(payload.sub)) {
        throw new UnauthorizedError('Invalid authentication token');
      }

      const user = await userRepository.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedError('Authenticated user no longer exists');
      }

      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Role-based authorization middleware. Requires req.user to be populated.
 */
export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions for this resource'));
      return;
    }

    next();
  };
}
