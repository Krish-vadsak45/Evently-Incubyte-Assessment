import bcrypt from 'bcrypt';
import { createHash } from 'node:crypto';

const VERSIONED_HASH_PREFIX = 'v2$';

function prehashPassword(plainPassword: string): string {
  return createHash('sha256').update(plainPassword, 'utf8').digest('base64url');
}

export function isVersionedPasswordHash(passwordHash: string): boolean {
  return passwordHash.startsWith(VERSIONED_HASH_PREFIX);
}

export async function hashPassword(plainPassword: string, rounds: number): Promise<string> {
  const bcryptHash = await bcrypt.hash(prehashPassword(plainPassword), rounds);
  return `${VERSIONED_HASH_PREFIX}${bcryptHash}`;
}

export async function verifyPassword(plainPassword: string, passwordHash: string): Promise<boolean> {
  if (isVersionedPasswordHash(passwordHash)) {
    return bcrypt.compare(prehashPassword(plainPassword), passwordHash.slice(VERSIONED_HASH_PREFIX.length));
  }
  // Legacy direct bcrypt hashes are checked as-is and upgraded after successful login.
  return bcrypt.compare(plainPassword, passwordHash);
}
