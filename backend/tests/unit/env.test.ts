import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';

const VALID_JWT_SECRET = 'a-very-secure-random-jwt-secret-of-at-least-32-chars';

describe('Environment Configuration (parseEnv)', () => {
  it('parses valid development environment variables with defaults', () => {
    const config = parseEnv({
      NODE_ENV: 'development',
      MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/evently_dev',
      JWT_SECRET: VALID_JWT_SECRET,
      CLIENT_URL: 'http://localhost:5173',
    });

    expect(config.nodeEnv).toBe('development');
    expect(config.port).toBe(5000);
    expect(config.mongodbUri).toBe('mongodb+srv://user:pass@cluster.mongodb.net/evently_dev');
    expect(config.jwtSecret).toBe(VALID_JWT_SECRET);
    expect(config.jwtExpiresIn).toBe('1d');
    expect(config.bcryptRounds).toBe(12);
    expect(config.trustProxy).toBe(false);
    expect(config.clientOrigins).toEqual(['http://localhost:5173']);
  });

  it('parses comma-separated CLIENT_URL origins and TRUST_PROXY=true in production', () => {
    const config = parseEnv({
      NODE_ENV: 'production',
      PORT: '10000',
      MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/evently_prod',
      JWT_SECRET: VALID_JWT_SECRET,
      JWT_EXPIRES_IN: '12h',
      CLIENT_URL: 'https://evently.vercel.app, https://evently-custom.vercel.app',
      BCRYPT_ROUNDS: '12',
      TRUST_PROXY: 'true',
    });

    expect(config.nodeEnv).toBe('production');
    expect(config.port).toBe(10000);
    expect(config.jwtExpiresIn).toBe('12h');
    expect(config.trustProxy).toBe(true);
    expect(config.clientOrigins).toEqual([
      'https://evently.vercel.app',
      'https://evently-custom.vercel.app',
    ]);
  });

  it('allows omitted MONGODB_URI in test mode for MongoMemoryReplSet isolation', () => {
    const config = parseEnv({
      NODE_ENV: 'test',
      JWT_SECRET: VALID_JWT_SECRET,
    });

    expect(config.nodeEnv).toBe('test');
    expect(config.mongodbUri).toBeUndefined();
    expect(config.clientOrigins).toEqual(['http://localhost:5173']);
  });

  it('throws when MONGODB_URI is missing in non-test environments', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        JWT_SECRET: VALID_JWT_SECRET,
        CLIENT_URL: 'https://evently.vercel.app',
      }),
    ).toThrow(/MONGODB_URI/i);
  });

  it('throws when JWT_SECRET is shorter than 32 characters', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'development',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/evently_dev',
        JWT_SECRET: 'too-short',
        CLIENT_URL: 'http://localhost:5173',
      }),
    ).toThrow(/JWT_SECRET/i);
  });

  it('throws when CLIENT_URL contains an invalid URL', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/evently_prod',
        JWT_SECRET: VALID_JWT_SECRET,
        CLIENT_URL: 'not-a-valid-url',
      }),
    ).toThrow(/CLIENT_URL/i);
  });

  it('throws when BCRYPT_ROUNDS is out of safe bounds', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'test',
        JWT_SECRET: VALID_JWT_SECRET,
        BCRYPT_ROUNDS: '2',
      }),
    ).toThrow(/BCRYPT_ROUNDS/i);
  });
});
