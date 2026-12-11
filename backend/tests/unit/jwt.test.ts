import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { UnauthorizedError } from '../../src/errors/AppError.js';
import { signAccessToken, verifyAccessToken } from '../../src/utils/jwt.js';

const TEST_SECRET = 'phase-2-jwt-unit-test-secret-at-least-32-chars';

describe('JWT Utilities', () => {
  it('signs and verifies an access token carrying sub and role claims', () => {
    const token = signAccessToken(
      { sub: '507f1f77bcf86cd799439011', role: 'user' },
      TEST_SECRET,
      '1h',
    );

    expect(token.split('.')).toHaveLength(3);

    const decoded = verifyAccessToken(token, TEST_SECRET);
    expect(decoded.sub).toBe('507f1f77bcf86cd799439011');
    expect(decoded.role).toBe('user');
  });

  it('throws UnauthorizedError for malformed or wrong-secret tokens', () => {
    const token = signAccessToken(
      { sub: '507f1f77bcf86cd799439011', role: 'admin' },
      TEST_SECRET,
      '1h',
    );

    expect(() => verifyAccessToken('not.a.valid.jwt', TEST_SECRET)).toThrow(UnauthorizedError);
    expect(() => verifyAccessToken(token, 'wrong-secret-key-at-least-32-characters-long')).toThrow(
      UnauthorizedError,
    );
  });

  it('throws UnauthorizedError for expired tokens', () => {
    const expiredToken = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'user' },
      TEST_SECRET,
      { expiresIn: -10 },
    );

    expect(() => verifyAccessToken(expiredToken, TEST_SECRET)).toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError when token payload lacks required claims', () => {
    const missingRoleToken = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, TEST_SECRET, {
      expiresIn: '1h',
    });

    expect(() => verifyAccessToken(missingRoleToken, TEST_SECRET)).toThrow(UnauthorizedError);
  });
});
