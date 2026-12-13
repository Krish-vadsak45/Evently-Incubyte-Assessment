import { defineConfig, devices } from '@playwright/test';
import { E2E_CONFIG } from './e2e/helpers/constants.js';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list']],
  use: {
    baseURL: E2E_CONFIG.frontendOrigin,
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npx tsx e2e/helpers/testServer.ts',
      url: `${E2E_CONFIG.backendApiUrl}/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: `npm run dev --workspace=frontend -- --host 127.0.0.1 --port ${E2E_CONFIG.frontendPort} --strictPort --bypass-lock`,
      url: E2E_CONFIG.frontendOrigin,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        ...process.env,
        VITE_API_BASE_URL: E2E_CONFIG.backendApiUrl,
      },
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
