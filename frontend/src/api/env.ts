export type FrontendEnvStatus = 'configured' | 'missing' | 'invalid';

export interface FrontendEnvResult {
  status: FrontendEnvStatus;
  isConfigured: boolean;
  baseUrl: string | null;
  errorMessage?: string;
}

/**
 * Parses and validates VITE_API_BASE_URL without crashing the application when unset.
 */
export function parseFrontendEnv(rawValue: string | undefined): FrontendEnvResult {
  const trimmed = rawValue?.trim() ?? '';
  if (!trimmed) {
    return {
      status: 'missing',
      isConfigured: false,
      baseUrl: null,
      errorMessage: 'VITE_API_BASE_URL is not configured',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      status: 'invalid',
      isConfigured: false,
      baseUrl: null,
      errorMessage: 'VITE_API_BASE_URL must be a valid HTTP or HTTPS URL',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      status: 'invalid',
      isConfigured: false,
      baseUrl: null,
      errorMessage: 'VITE_API_BASE_URL must be a valid HTTP or HTTPS URL',
    };
  }

  const normalized = trimmed.replace(/\/+$/, '');
  return {
    status: 'configured',
    isConfigured: true,
    baseUrl: normalized,
  };
}

export function getFrontendEnv(): FrontendEnvResult {
  const rawBaseUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_API_BASE_URL as string | undefined)
      : undefined;
  return parseFrontendEnv(rawBaseUrl);
}

export function getApiBaseUrl(): string | null {
  return getFrontendEnv().baseUrl;
}

export function isApiConfigured(): boolean {
  return getFrontendEnv().isConfigured;
}
