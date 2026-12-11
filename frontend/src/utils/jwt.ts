export interface JwtPayload {
  sub?: unknown;
  role?: unknown;
  exp?: unknown;
  iat?: unknown;
  [key: string]: unknown;
}

function decodeBase64UrlToString(segment: string): string | null {
  if (!segment || !/^[A-Za-z0-9_-]+$/.test(segment)) {
    return null;
  }

  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (base64.length % 4)) % 4;
  const padded = `${base64}${'='.repeat(paddingLength)}`;

  try {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Safely decodes a JWT payload for client-side UX state only.
 * Never verifies signatures; the backend remains authoritative.
 */
export function decodeJwtPayload(token: string): JwtPayload | null {
  if (typeof token !== 'string' || !token) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const payloadSegment = parts[1];
  if (!payloadSegment) {
    return null;
  }

  const decoded = decodeBase64UrlToString(payloadSegment);
  if (!decoded) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(decoded);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    return parsed as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Returns true if the token is malformed, missing a finite numeric exp, or expired at nowMs.
 */
export function isJwtExpired(token: string, nowMs: number = Date.now()): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) {
    return true;
  }

  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return true;
  }

  return payload.exp * 1000 <= nowMs;
}
