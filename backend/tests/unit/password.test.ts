import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../../src/utils/password.js';

describe('Password Hashing Utilities', () => {
  it('hashes a plain-text password using bcrypt without storing plain text', async () => {
    const plain = 'StrongPass!123';
    const hash = await hashPassword(plain, 4);

    expect(hash).not.toBe(plain);
    expect(hash).toMatch(/^v2\$\$2[aby]\$04\$/);
  });

  it('verifies matching passwords and rejects incorrect passwords', async () => {
    const hash = await hashPassword('CorrectHorseBattery99', 4);

    await expect(verifyPassword('CorrectHorseBattery99', hash)).resolves.toBe(true);
    await expect(verifyPassword('WrongPassword99', hash)).resolves.toBe(false);
  });

  it('hashes and verifies long multibyte passwords without bcrypt truncation', async () => {
    const password = '🙂'.repeat(30);
    const hash = await hashPassword(password, 4);
    expect(await verifyPassword(password, hash)).toBe(true);
    expect(await verifyPassword(`${password}x`, hash)).toBe(false);
  });
});
