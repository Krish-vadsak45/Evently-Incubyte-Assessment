import dotenv from 'dotenv';
import { z } from 'zod';

export type NodeEnvironment = 'development' | 'test' | 'production';

export interface EnvConfig {
  nodeEnv: NodeEnvironment;
  port: number;
  mongodbUri?: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  trustProxy: boolean;
  clientOrigins: string[];
}

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().trim().min(1).optional(),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().trim().min(1).default('1d'),
  BCRYPT_ROUNDS: z.coerce
    .number()
    .int()
    .min(4, 'BCRYPT_ROUNDS must be between 4 and 15')
    .max(15, 'BCRYPT_ROUNDS must be between 4 and 15')
    .default(12),
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  CLIENT_URL: z.string().trim().min(1).default('http://localhost:5173'),
});

function parseClientOrigins(clientUrlRaw: string): string[] {
  const origins = clientUrlRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) {
    throw new Error('CLIENT_URL must include at least one valid origin URL');
  }

  for (const origin of origins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`CLIENT_URL contains an invalid URL: "${origin}"`);
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`CLIENT_URL origin must use http or https: "${origin}"`);
    }
  }

  return origins;
}

/**
 * Validates and normalizes environment configuration.
 * Throws immediately if required variables are missing or malformed.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): EnvConfig {
  const parsed = rawEnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;
  if (data.NODE_ENV === 'production' && data.BCRYPT_ROUNDS < 10) {
    throw new Error('Invalid environment configuration: BCRYPT_ROUNDS must be at least 10 in production');
  }
  if (data.NODE_ENV !== 'test' && !data.MONGODB_URI) {
    throw new Error('Invalid environment configuration: MONGODB_URI is required outside test mode');
  }

  const clientOrigins = parseClientOrigins(data.CLIENT_URL);

  return {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    mongodbUri: data.MONGODB_URI,
    jwtSecret: data.JWT_SECRET,
    jwtExpiresIn: data.JWT_EXPIRES_IN,
    bcryptRounds: data.BCRYPT_ROUNDS,
    trustProxy: data.TRUST_PROXY,
    clientOrigins,
  };
}

let cachedEnv: EnvConfig | null = null;

/**
 * Loads `.env` (in non-test environments) and returns the validated configuration.
 */
export function getEnv(): EnvConfig {
  if (!cachedEnv) {
    if (process.env.NODE_ENV !== 'test') {
      dotenv.config();
    }
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
