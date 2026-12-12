import { afterEach, describe, expect, it, vi } from 'vitest';
import { loginUser, registerUser } from '../../src/api/auth.api.js';
import { ApiError, apiClient } from '../../src/api/client.js';
import { AuthResult } from '../../src/types/auth.js';

describe('auth.api (Unit)', () => {
  const sampleAuth: AuthResult = {
    token: 'jwt-token-123',
    user: {
      id: 'u-1',
      name: 'Ada Lovelace',
      email: 'ada@evently.test',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loginUser calls POST /auth/login and returns AuthResult', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue(sampleAuth);

    const result = await loginUser({ email: 'ada@evently.test', password: 'Password123' });

    expect(result).toEqual(sampleAuth);
    expect(postSpy).toHaveBeenCalledWith('/auth/login', {
      email: 'ada@evently.test',
      password: 'Password123',
    });
  });

  it('registerUser calls POST /auth/register and returns AuthResult', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue(sampleAuth);

    const result = await registerUser({
      name: 'Ada Lovelace',
      email: 'ada@evently.test',
      password: 'Password123',
    });

    expect(result).toEqual(sampleAuth);
    expect(postSpy).toHaveBeenCalledWith('/auth/register', {
      name: 'Ada Lovelace',
      email: 'ada@evently.test',
      password: 'Password123',
    });
  });

  it('propagates ApiError on invalid credentials or duplicate registration', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValueOnce(
      new ApiError('Invalid email or password', 401, 'UNAUTHORIZED'),
    );

    await expect(
      loginUser({ email: 'ada@evently.test', password: 'wrong' }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
  });
});
