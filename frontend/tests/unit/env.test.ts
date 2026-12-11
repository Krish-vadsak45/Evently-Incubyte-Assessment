import { describe, expect, it } from 'vitest';
import { getApiBaseUrl, isApiConfigured, parseFrontendEnv } from '../../src/api/env.js';

describe('Frontend Env Utility (Unit)', () => {
  it('accepts a valid HTTP URL', () => {
    const result = parseFrontendEnv('http://localhost:5000/api');
    expect(result).toEqual({
      status: 'configured',
      isConfigured: true,
      baseUrl: 'http://localhost:5000/api',
    });
  });

  it('accepts a valid HTTPS URL and trims whitespace and trailing slashes', () => {
    const result = parseFrontendEnv('  https://api.evently.app/api///  ');
    expect(result).toEqual({
      status: 'configured',
      isConfigured: true,
      baseUrl: 'https://api.evently.app/api',
    });
  });

  it('distinguishes missing configuration without throwing', () => {
    expect(parseFrontendEnv(undefined)).toEqual({
      status: 'missing',
      isConfigured: false,
      baseUrl: null,
      errorMessage: 'VITE_API_BASE_URL is not configured',
    });

    expect(parseFrontendEnv('   ')).toEqual({
      status: 'missing',
      isConfigured: false,
      baseUrl: null,
      errorMessage: 'VITE_API_BASE_URL is not configured',
    });
  });

  it('distinguishes malformed URLs from missing configuration', () => {
    const result = parseFrontendEnv('not-a-valid-url');
    expect(result.status).toBe('invalid');
    expect(result.isConfigured).toBe(false);
    expect(result.baseUrl).toBeNull();
    expect(result.errorMessage).toMatch(/valid HTTP or HTTPS URL/i);
  });

  it('rejects unsupported protocols such as ftp or javascript', () => {
    const ftpResult = parseFrontendEnv('ftp://files.evently.app/api');
    expect(ftpResult.status).toBe('invalid');
    expect(ftpResult.isConfigured).toBe(false);
    expect(ftpResult.baseUrl).toBeNull();

    const jsResult = parseFrontendEnv('javascript:alert(1)');
    expect(jsResult.status).toBe('invalid');
    expect(jsResult.isConfigured).toBe(false);
    expect(jsResult.baseUrl).toBeNull();
  });

  it('exposes helper functions compatible with Vite environment', () => {
    expect(typeof isApiConfigured()).toBe('boolean');
    expect(getApiBaseUrl() === null || typeof getApiBaseUrl() === 'string').toBe(true);
  });
});
