import { expect, test } from '@playwright/test';
import { E2E_CONFIG } from './helpers/constants.js';

test.describe('E2E Smoke — Real Frontend + Express + MongoMemoryReplSet', () => {
  test('renders Evently, reaches /api/health with CORS, and authenticates seeded admin via /api/auth/login', async ({
    page,
  }) => {
    const healthResponsePromise = page.waitForResponse(
      (res) => res.url() === `${E2E_CONFIG.backendApiUrl}/events?page=1&limit=9&sortBy=dateTime&sortOrder=asc`,
    );

    await page.goto('/');
    await expect(page).toHaveURL(/\/events/);
    await expect(page.getByRole('link', { name: 'Evently' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /make room for something memorable/i })).toBeVisible();

    const initialEventsRes = await healthResponsePromise;
    expect(initialEventsRes.status()).toBe(200);
    expect(initialEventsRes.url()).toContain(E2E_CONFIG.backendApiUrl);

    const healthResult = await page.evaluate(async (apiUrl) => {
      const response = await fetch(`${apiUrl}/health`);
      return {
        status: response.status,
        allowOrigin: response.headers.get('access-control-allow-origin'),
        body: await response.json(),
      };
    }, E2E_CONFIG.backendApiUrl);

    expect(healthResult.status).toBe(200);
    expect(healthResult.body).toEqual({
      success: true,
      data: {
        status: 'ok',
        database: 'connected',
      },
    });

    await page.getByRole('link', { name: 'Login' }).click();
    await expect(page).toHaveURL(/\/login/);

    const loginResponsePromise = page.waitForResponse(
      (res) =>
        res.url() === `${E2E_CONFIG.backendApiUrl}/auth/login` &&
        res.request().method() === 'POST',
    );

    await page.getByLabel('Email').fill(E2E_CONFIG.admin.email);
    await page.getByLabel('Password', { exact: true }).fill(E2E_CONFIG.admin.password);
    await page.getByRole('button', { name: 'Sign In' }).click();

    const loginResponse = await loginResponsePromise;
    expect(loginResponse.status()).toBe(200);
    const loginBody = (await loginResponse.json()) as {
      success: boolean;
      data: { token: string; user: { email: string; role: string } };
    };
    expect(loginBody.success).toBe(true);
    expect(typeof loginBody.data.token).toBe('string');
    expect(loginBody.data.user.email).toBe(E2E_CONFIG.admin.email);
    expect(loginBody.data.user.role).toBe('admin');

    await expect(page.getByRole('link', { name: 'Admin Dashboard' })).toBeVisible();
  });
});
