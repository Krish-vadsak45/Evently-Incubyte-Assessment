import { describe, expect, it } from 'vitest';
import { decodeJwtPayload, isJwtExpired } from '../../src/utils/jwt.js';

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = encodeBase64Url(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

describe('JWT Client Utility (Unit)', () => {
  const fixedNowMs = Date.UTC(2027, 0, 10, 12, 0, 0);
  const fixedNowSec = Math.floor(fixedNowMs / 1000);

  it('decodes a valid unexpired token and reports it as not expired', () => {
    const token = makeFakeJwt({ sub: 'user-123', role: 'user', exp: fixedNowSec + 3600 });

    const payload = decodeJwtPayload(token);
    expect(payload).toEqual({ sub: 'user-123', role: 'user', exp: fixedNowSec + 3600 });
    expect(isJwtExpired(token, fixedNowMs)).toBe(false);
  });

  it('treats an expired token (or exact exp boundary) as expired', () => {
    const expiredToken = makeFakeJwt({ sub: 'user-123', role: 'user', exp: fixedNowSec - 1 });
    const boundaryToken = makeFakeJwt({ sub: 'user-123', role: 'user', exp: fixedNowSec });

    expect(isJwtExpired(expiredToken, fixedNowMs)).toBe(true);
    expect(isJwtExpired(boundaryToken, fixedNowMs)).toBe(true);
  });

  it('treats missing exp claim as invalid/expired', () => {
    const noExpToken = makeFakeJwt({ sub: 'user-123', role: 'user' });

    expect(decodeJwtPayload(noExpToken)).toEqual({ sub: 'user-123', role: 'user' });
    expect(isJwtExpired(noExpToken, fixedNowMs)).toBe(true);
  });

  it('handles malformed JWT strings safely without throwing', () => {
    expect(decodeJwtPayload('')).toBeNull();
    expect(decodeJwtPayload('not-a-jwt')).toBeNull();
    expect(decodeJwtPayload('only.two')).toBeNull();
    expect(isJwtExpired('not-a-jwt', fixedNowMs)).toBe(true);
  });

  it('handles invalid base64url or non-JSON payloads safely without throwing', () => {
    const invalidBase64 = 'header.!!!invalid-base64!!!.sig';
    const nonJsonPayload = `header.${encodeBase64Url('plain-text')}.sig`;

    expect(decodeJwtPayload(invalidBase64)).toBeNull();
    expect(decodeJwtPayload(nonJsonPayload)).toBeNull();
    expect(isJwtExpired(invalidBase64, fixedNowMs)).toBe(true);
    expect(isJwtExpired(nonJsonPayload, fixedNowMs)).toBe(true);
  });

  it('treats non-numeric or non-finite exp values as invalid/expired', () => {
    const stringExp = makeFakeJwt({ sub: 'u1', exp: '9999999999' });
    const nullExp = makeFakeJwt({ sub: 'u1', exp: null });

    expect(isJwtExpired(stringExp, fixedNowMs)).toBe(true);
    expect(isJwtExpired(nullExp, fixedNowMs)).toBe(true);
  });

  it('rejects whitespace-containing JWT payload segments', () => {
    const validPayload = encodeBase64Url(JSON.stringify({ sub: 'u1', exp: fixedNowSec + 3600 }));
    const spacedPayload = `${validPayload.slice(0, 4)} ${validPayload.slice(4)}`;
    const newlinePayload = `${validPayload}\n`;
    const tokenWithSpace = `header.${spacedPayload}.sig`;
    const tokenWithNewline = `header.${newlinePayload}.sig`;

    expect(decodeJwtPayload(tokenWithSpace)).toBeNull();
    expect(decodeJwtPayload(tokenWithNewline)).toBeNull();
    expect(isJwtExpired(tokenWithSpace, fixedNowMs)).toBe(true);
    expect(isJwtExpired(tokenWithNewline, fixedNowMs)).toBe(true);
  });
});
