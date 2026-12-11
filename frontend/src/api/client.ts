import { ApiErrorResponse, ApiSuccessResponse, ApiValidationDetail } from '../types/api.ts';
import { getApiBaseUrl } from './env.ts';

export class ApiConfigurationError extends Error {
  constructor(message = 'API base URL is not configured') {
    super(message);
    this.name = 'ApiConfigurationError';
  }
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiValidationDetail[];

  constructor(
    message: string,
    status: number,
    code: string,
    details?: ApiValidationDetail[],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type QueryParamValue = string | number | boolean | undefined;

export interface ApiRequestOptions {
  token?: string | null;
  query?: Record<string, QueryParamValue>;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export interface ApiClientConfig {
  getBaseUrl?: () => string | null;
  fetchImpl?: typeof fetch;
  onUnauthorized?: () => void;
}

const AUTH_CREDENTIAL_PATHS = new Set(['/auth/login', '/auth/register']);

function normalizePath(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, QueryParamValue>,
): string {
  const normalizedPath = normalizePath(path);
  const fullPath = `${baseUrl}${normalizedPath}`;

  if (!query) {
    return fullPath;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }

  const queryString = params.toString();
  return queryString ? `${fullPath}?${queryString}` : fullPath;
}

function isApiErrorBody(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (record.success !== false || typeof record.error !== 'object' || record.error === null) {
    return false;
  }
  const errObj = record.error as Record<string, unknown>;
  return typeof errObj.code === 'string' && typeof errObj.message === 'string';
}

function isApiSuccessBody<T>(value: unknown): value is ApiSuccessResponse<T> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return record.success === true && 'data' in record;
}

export function createApiClient(config: ApiClientConfig = {}) {
  const getBaseUrl = config.getBaseUrl ?? getApiBaseUrl;
  const fetchImpl = config.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    options: ApiRequestOptions = {},
  ): Promise<T> {
    const baseUrl = getBaseUrl();
    if (!baseUrl) {
      throw new ApiConfigurationError(
        'API connection is not configured (VITE_API_BASE_URL is missing or invalid).',
      );
    }

    const normalizedPath = normalizePath(path);
    const url = buildUrl(baseUrl, normalizedPath, options.query);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.headers,
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const hasAuthToken = typeof options.token === 'string' && options.token.trim().length > 0;
    if (hasAuthToken) {
      headers.Authorization = `Bearer ${options.token}`;
    }

    let response: Response;
    try {
      response = await fetchImpl(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: options.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      throw new ApiError(
        'Unable to reach the server. Please check your network connection.',
        0,
        'NETWORK_ERROR',
      );
    }

    if (response.status === 401 && hasAuthToken && !AUTH_CREDENTIAL_PATHS.has(normalizedPath)) {
      config.onUnauthorized?.();
    }

    const rawText = await response.text();
    let parsed: unknown;
    if (rawText.trim().length > 0) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new ApiError(
          'Received an invalid response from the server.',
          response.status,
          'INVALID_RESPONSE',
        );
      }
    } else {
      throw new ApiError(
        'Received an empty response from the server.',
        response.status,
        'INVALID_RESPONSE',
      );
    }

    if (!response.ok) {
      if (isApiErrorBody(parsed)) {
        throw new ApiError(
          parsed.error.message,
          response.status,
          parsed.error.code,
          parsed.error.details,
        );
      }
      throw new ApiError('Request failed', response.status, 'REQUEST_FAILED');
    }

    if (isApiSuccessBody<T>(parsed)) {
      return parsed.data;
    }

    throw new ApiError(
      'Unexpected response format from the server.',
      response.status,
      'INVALID_RESPONSE',
    );
  }

  return {
    get<T>(path: string, options?: ApiRequestOptions): Promise<T> {
      return request<T>('GET', path, undefined, options);
    },
    post<T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<T> {
      return request<T>('POST', path, body, options);
    },
    put<T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<T> {
      return request<T>('PUT', path, body, options);
    },
    delete<T>(path: string, options?: ApiRequestOptions): Promise<T> {
      return request<T>('DELETE', path, undefined, options);
    },
  };
}

let activeUnauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): () => void {
  activeUnauthorizedHandler = handler;
  return () => {
    if (activeUnauthorizedHandler === handler) {
      activeUnauthorizedHandler = null;
    }
  };
}

export function triggerUnauthorizedHandler(): void {
  activeUnauthorizedHandler?.();
}

export const apiClient = createApiClient({
  onUnauthorized: triggerUnauthorizedHandler,
});
