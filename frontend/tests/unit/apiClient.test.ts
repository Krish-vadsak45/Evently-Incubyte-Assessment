import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiConfigurationError, ApiError, createApiClient } from '../../src/api/client.js';

describe('Centralized API Client (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  it('constructs URLs with query parameters and unwraps { success: true, data } for GET', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true, data: { items: [1, 2] } }));
    const client = createApiClient({
      getBaseUrl: () => 'https://api.evently.app/api',
      fetchImpl: fetchMock,
    });

    const data = await client.get<{ items: number[] }>('/events', {
      query: { page: 2, limit: 10, q: 'rock', empty: undefined, blank: '' },
    });

    expect(data).toEqual({ items: [1, 2] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.evently.app/api/events?page=2&limit=10&q=rock');
    expect(init.method).toBe('GET');
  });

  it('supports POST, PUT, DELETE, JSON body serialization, and requests without body', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { id: 'e1' } }, 201))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { updated: true } }, 200))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { deleted: true } }, 200));

    const client = createApiClient({
      getBaseUrl: () => 'http://localhost:5000/api',
      fetchImpl: fetchMock,
    });

    await client.post('/events', { name: 'Concert' }, { token: 'jwt-1' });
    await client.put('/events/e1', { name: 'Updated' }, { token: 'jwt-1' });
    await client.delete('/events/e1', { token: 'jwt-1' });

    const [, postInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(postInit.method).toBe('POST');
    expect(postInit.body).toBe(JSON.stringify({ name: 'Concert' }));
    expect((postInit.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect((postInit.headers as Record<string, string>).Authorization).toBe('Bearer jwt-1');

    const [, putInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(putInit.method).toBe('PUT');
    expect(putInit.body).toBe(JSON.stringify({ name: 'Updated' }));

    const [, delInit] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(delInit.method).toBe('DELETE');
    expect(delInit.body).toBeUndefined();
  });

  it('converts { success: false, error } responses into ApiError with status, code, and details', async () => {
    const details = [{ path: 'tickets', message: 'tickets must be at least 1' }];
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          success: false,
          error: {
            code: 'BAD_REQUEST',
            message: 'Validation failed',
            details,
          },
        },
        400,
      ),
    );
    const client = createApiClient({
      getBaseUrl: () => 'http://localhost:5000/api',
      fetchImpl: fetchMock,
    });

    await expect(client.post('/events/123/book', { tickets: 0 })).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      code: 'BAD_REQUEST',
      message: 'Validation failed',
      details,
    });
  });

  it('handles empty or malformed JSON responses safely as ApiError', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 502 }))
      .mockResolvedValueOnce(new Response('<html>502 Bad Gateway</html>', { status: 502 }));

    const client = createApiClient({
      getBaseUrl: () => 'http://localhost:5000/api',
      fetchImpl: fetchMock,
    });

    await expect(client.get('/events')).rejects.toBeInstanceOf(ApiError);
    await expect(client.get('/events')).rejects.toMatchObject({
      status: 502,
      code: 'INVALID_RESPONSE',
    });
  });

  it('wraps network failures as ApiError with NETWORK_ERROR code', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const client = createApiClient({
      getBaseUrl: () => 'http://localhost:5000/api',
      fetchImpl: fetchMock,
    });

    await expect(client.get('/events')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });
  });

  it('throws ApiConfigurationError when API base URL is not configured', async () => {
    const fetchMock = vi.fn();
    const client = createApiClient({
      getBaseUrl: () => null,
      fetchImpl: fetchMock,
    });

    await expect(client.get('/events')).rejects.toBeInstanceOf(ApiConfigurationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('triggers onUnauthorized once on 401 for authenticated requests, excluding login and register', async () => {
    const onUnauthorized = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          { success: false, error: { code: 'UNAUTHORIZED', message: 'Token expired' } },
          401,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
          401,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
          401,
        ),
      );

    const client = createApiClient({
      getBaseUrl: () => 'http://localhost:5000/api',
      fetchImpl: fetchMock,
      onUnauthorized,
    });

    await expect(client.get('/bookings/me', { token: 'expired-jwt' })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    await expect(
      client.post('/auth/login', { email: 'a@b.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(ApiError);
    await expect(
      client.post('/auth/register', { name: 'A', email: 'a@b.com', password: 'Password123' }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not invoke onUnauthorized when a public request without a token receives 401', async () => {
    const onUnauthorized = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
          401,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
          401,
        ),
      );

    const client = createApiClient({
      getBaseUrl: () => 'http://localhost:5000/api',
      fetchImpl: fetchMock,
      onUnauthorized,
    });

    await expect(client.get('/events/search?includePast=true')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    await expect(
      client.get('/events/search?includePast=true', { token: '' }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('invokes onUnauthorized before body parsing on empty or malformed 401 responses for authenticated requests', async () => {
    const onUnauthorized = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 401 }))
      .mockResolvedValueOnce(new Response('<html>401 Unauthorized</html>', { status: 401 }));

    const client = createApiClient({
      getBaseUrl: () => 'http://localhost:5000/api',
      fetchImpl: fetchMock,
      onUnauthorized,
    });

    await expect(client.get('/bookings/me', { token: 'expired-jwt' })).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_RESPONSE',
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    await expect(client.get('/bookings/me', { token: 'expired-jwt' })).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_RESPONSE',
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(2);
  });

  it('propagates AbortSignal to fetch', async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true, data: {} }));
    const client = createApiClient({
      getBaseUrl: () => 'http://localhost:5000/api',
      fetchImpl: fetchMock,
    });

    await client.get('/events', { signal: controller.signal });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.signal).toBe(controller.signal);
  });
});
