import jwt, { SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/AppError.js';
import { USER_ROLES, UserRole } from '../models/User.js';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

/**
 * Signs an HS256 JWT carrying user identity and role claims.
 */
export function signAccessToken(
  payload: { sub: string; role: UserRole },
  secret: string,
  expiresIn: string,
): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: expiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, secret, options);
}

/**
 * Verifies a JWT signature, expiration, and required claims.
 */
export function verifyAccessToken(token: string, secret: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.sub !== 'string' ||
      decoded.sub.length === 0 ||
      typeof decoded.role !== 'string' ||
      !USER_ROLES.includes(decoded.role as UserRole)
    ) {
      throw new UnauthorizedError('Invalid authentication token');
    }

    return {
      sub: decoded.sub,
      role: decoded.role as UserRole,
      iat: decoded.iat,
      exp: decoded.exp,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      throw err;
    }
    throw new UnauthorizedError('Invalid or expired authentication token');
  }
}
