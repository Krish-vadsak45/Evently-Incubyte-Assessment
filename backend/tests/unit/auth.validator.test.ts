import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../../src/validators/auth.validator.js';

describe('Auth Zod Validators', () => {
  it('validates and normalizes valid registration input and strips client-supplied role', () => {
    const parsed = registerSchema.parse({
      name: '  Kavya Nair  ',
      email: '  Kavya.Nair@Example.COM ',
      password: 'SecurePassword123',
      role: 'admin',
    });

    expect(parsed).toEqual({
      name: 'Kavya Nair',
      email: 'kavya.nair@example.com',
      password: 'SecurePassword123',
    });
    expect('role' in parsed).toBe(false);
  });

  it('rejects invalid registration payloads (short name, invalid email, short password)', () => {
    expect(() =>
      registerSchema.parse({
        name: 'A',
        email: 'bad-email',
        password: '123',
      }),
    ).toThrow();
  });

  it('validates and normalizes login credentials', () => {
    const parsed = loginSchema.parse({
      email: '  User@Example.COM ',
      password: 'MyPassword123',
    });

    expect(parsed).toEqual({
      email: 'user@example.com',
      password: 'MyPassword123',
    });
  });

  it('rejects missing password or invalid email in login payload', () => {
    expect(() =>
      loginSchema.parse({
        email: 'invalid',
        password: '',
      }),
    ).toThrow();
  });

  it('accepts valid long multibyte passwords without imposing bcrypt byte limits', () => {
    const multibytePassword = String.fromCodePoint(0x1f642).repeat(30);
    expect(Buffer.byteLength(multibytePassword, 'utf8')).toBeGreaterThan(72);
    expect(registerSchema.parse({ name: 'Example User', email: 'user@example.com', password: multibytePassword }).password).toBe(multibytePassword);
    expect(loginSchema.parse({ email: 'user@example.com', password: multibytePassword }).password).toBe(multibytePassword);
  });
});
