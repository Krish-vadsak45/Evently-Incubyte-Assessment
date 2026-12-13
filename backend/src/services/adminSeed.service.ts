import { z } from 'zod';
import { ConflictError } from '../errors/AppError.js';
import { IUserRepository, PublicUserRecord } from '../repositories/user.repository.js';
import { hashPassword } from '../utils/password.js';

export interface AdminSeedInput {
  name: string;
  email: string;
  password: string;
}

export interface AdminSeedResult {
  status: 'created' | 'already_exists';
  admin: PublicUserRecord;
}

const adminSeedEnvSchema = z.object({
  ADMIN_NAME: z
    .string()
    .trim()
    .min(2, 'ADMIN_NAME must be at least 2 characters')
    .max(100, 'ADMIN_NAME must not exceed 100 characters'),
  ADMIN_EMAIL: z.string().trim().max(254).toLowerCase().email('ADMIN_EMAIL must be a valid email address'),
  ADMIN_PASSWORD: z
    .string()
    .min(8, 'ADMIN_PASSWORD must be at least 8 characters')
    .max(128, 'ADMIN_PASSWORD must not exceed 128 characters'),
});

/**
 * Validates initial admin bootstrap environment variables without hardcoded defaults.
 */
export function parseAdminSeedEnv(rawEnv: Record<string, string | undefined>): AdminSeedInput {
  const parsed = adminSeedEnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid admin bootstrap configuration: ${details}`);
  }

  return {
    name: parsed.data.ADMIN_NAME,
    email: parsed.data.ADMIN_EMAIL,
    password: parsed.data.ADMIN_PASSWORD,
  };
}

/**
 * Safely and idempotently provisions the initial admin account.
 */
export async function seedInitialAdmin(
  userRepository: IUserRepository,
  input: AdminSeedInput,
  bcryptRounds: number,
): Promise<AdminSeedResult> {
  if (input.password.length < 8 || input.password.length > 128) {
    throw new Error('Admin password must be between 8 and 128 characters');
  }
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await userRepository.findByEmail(normalizedEmail);

  if (existing) {
    if (existing.role !== 'admin') {
      throw new ConflictError(
        'Cannot bootstrap admin: an existing non-admin account already uses this email',
      );
    }
    return { status: 'already_exists', admin: existing };
  }

  const passwordHash = await hashPassword(input.password, bcryptRounds);
  const admin = await userRepository.createUser({
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'admin',
  });

  return { status: 'created', admin };
}
