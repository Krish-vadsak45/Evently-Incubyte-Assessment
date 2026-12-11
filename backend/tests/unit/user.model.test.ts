import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { User } from '../../src/models/User.js';

describe('User Model (Schema & Serialization)', () => {
  it('validates a valid user document and normalizes email to lowercase', async () => {
    const user = new User({
      name: '  Aarav Mehta  ',
      email: '  Aarav.Mehta@Example.COM ',
      passwordHash: '$2b$12$hashedpasswordplaceholder',
    });

    await expect(user.validate()).resolves.toBeUndefined();
    expect(user.name).toBe('Aarav Mehta');
    expect(user.email).toBe('aarav.mehta@example.com');
    expect(user.role).toBe('user');
  });

  it('rejects missing required fields and malformed emails', async () => {
    const missing = new User({});
    await expect(missing.validate()).rejects.toBeInstanceOf(mongoose.Error.ValidationError);

    const invalidEmail = new User({
      name: 'Aarav',
      email: 'not-an-email',
      passwordHash: '$2b$12$hashedpasswordplaceholder',
    });
    await expect(invalidEmail.validate()).rejects.toThrow(/Email format is invalid/i);
  });

  it('rejects unsupported roles outside user and admin', async () => {
    const user = new User({
      name: 'Aarav',
      email: 'aarav@example.com',
      passwordHash: '$2b$12$hashedpasswordplaceholder',
      role: 'superadmin',
    });

    await expect(user.validate()).rejects.toThrow(/Role must be either user or admin/i);
  });

  it('omits passwordHash and __v when serialized with toJSON', () => {
    const user = new User({
      name: 'Aarav',
      email: 'aarav@example.com',
      passwordHash: '$2b$12$supersecrethash',
      role: 'user',
    });

    const json = user.toJSON() as unknown as Record<string, unknown>;
    expect(json.passwordHash).toBeUndefined();
    expect(json.__v).toBeUndefined();
    expect(json.email).toBe('aarav@example.com');
    expect(json.role).toBe('user');
  });
});
