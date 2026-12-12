import { test as base, Page } from '@playwright/test';
import { resetDatabase } from '../helpers/api.js';
import { E2E_CONFIG } from '../helpers/constants.js';

export interface AuthHelpers {
  loginViaUi: (email: string, password: string) => Promise<void>;
  registerViaUi: (name: string, email: string, password: string) => Promise<void>;
  loginAsAdminViaUi: () => Promise<void>;
}

export const test = base.extend<{
  resetDb: void;
  auth: AuthHelpers;
}>({
  resetDb: [
    async ({}, use) => {
      await resetDatabase();
      await use();
    },
    { auto: true },
  ],
  auth: async ({ page }: { page: Page }, use) => {
    await use({
      async loginViaUi(email: string, password: string) {
        await page.goto('/login');
        await page.getByLabel('Email').fill(email);
        await page.getByLabel('Password', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Sign In' }).click();
      },
      async registerViaUi(name: string, email: string, password: string) {
        await page.goto('/register');
        await page.getByLabel('Full name').fill(name);
        await page.getByLabel('Email').fill(email);
        await page.getByLabel('Password', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Create Account' }).click();
      },
      async loginAsAdminViaUi() {
        await page.goto('/login');
        await page.getByLabel('Email').fill(E2E_CONFIG.admin.email);
        await page.getByLabel('Password', { exact: true }).fill(E2E_CONFIG.admin.password);
        await page.getByRole('button', { name: 'Sign In' }).click();
      },
    });
  },
});

export { expect } from '@playwright/test';
