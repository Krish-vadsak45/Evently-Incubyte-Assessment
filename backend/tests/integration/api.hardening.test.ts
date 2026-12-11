import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { parseEnv } from '../../src/config/env.js';

describe('API Hardening & CORS Integration (Cycle 1)', () => {
  const testEnv = parseEnv({
    NODE_ENV: 'test',
    JWT_SECRET: 'api-hardening-test-secret-at-least-32-characters',
    CLIENT_URL: 'https://evently.example.com,http://localhost:5173',
  });

  const app = createApp(testEnv);

  describe('CORS origin enforcement', () => {
    it('allows requests from configured origins and sets Access-Control-Allow-Origin', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', 'http://localhost:5173');

      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(res.status).not.toBe(403);
      expect(res.status).not.toBe(500);
    });

    it('rejects requests from disallowed origins with 403 FORBIDDEN', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', 'https://evil.attacker.example');

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Origin not allowed by CORS',
        },
      });
    });

    it('allows requests without an Origin header (e.g., server-to-server or curl)', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).not.toBe(403);
      expect(res.status).not.toBe(500);
    });

    it('handles OPTIONS preflight for allowed origins (204) and disallowed origins (403)', async () => {
      const allowedRes = await request(app)
        .options('/api/events')
        .set('Origin', 'https://evently.example.com')
        .set('Access-Control-Request-Method', 'POST');

      expect(allowedRes.status).toBe(204);
      expect(allowedRes.headers['access-control-allow-origin']).toBe('https://evently.example.com');

      const disallowedRes = await request(app)
        .options('/api/events')
        .set('Origin', 'https://evil.attacker.example')
        .set('Access-Control-Request-Method', 'POST');

      expect(disallowedRes.status).toBe(403);
      expect(disallowedRes.body).toEqual({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Origin not allowed by CORS',
        },
      });
    });
  });

  describe('HTTP error pipeline', () => {
    it('returns 400 BAD_REQUEST for malformed JSON request bodies', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "bad-json",');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Malformed JSON request body',
        },
      });
    });

    it('returns 404 NOT_FOUND for unknown routes', async () => {
      const res = await request(app).get('/api/does-not-exist');

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Route not found',
        },
      });
    });
  });
});
