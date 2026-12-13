import { expect, test } from './fixtures/auth.fixture.js';
import {
  createEventViaApi,
  loginViaApi,
  updateEventPriceViaApi,
} from './helpers/api.js';
import { E2E_CONFIG } from './helpers/constants.js';
import { buildEventPayload, buildUniqueUser } from './helpers/testData.js';

test.describe('Workflow A — Regular User Lifecycle', () => {
  test('register, discover, book, verify historical price snapshot, cancel, and re-login', async ({
    page,
    auth,
  }) => {
    const { token: adminToken } = await loginViaApi(
      E2E_CONFIG.admin.email,
      E2E_CONFIG.admin.password,
    );

    const concert = await createEventViaApi(
      adminToken,
      buildEventPayload({
        name: 'Bengaluru Indie Fest',
        venue: 'Palace Grounds',
        category: 'concert',
        ticketPrice: 750,
        seatsAvailable: 40,
      }),
    );

    await createEventViaApi(
      adminToken,
      buildEventPayload({
        name: 'TypeScript Craft Workshop',
        venue: 'Koramangala Hub',
        category: 'workshop',
        ticketPrice: 500,
        seatsAvailable: 20,
      }),
    );

    const user = buildUniqueUser('workflow-a');

    // 1. Register new regular user through UI
    await auth.registerViaUi(user.name, user.email, user.password);
    await expect(page).toHaveURL(/\/events$/);

    const mainNav = page.getByRole('navigation', { name: 'Main navigation' });
    await expect(mainNav.getByRole('link', { name: 'My Bookings' })).toBeVisible();
    await expect(mainNav.getByRole('button', { name: 'Logout' })).toBeVisible();
    await expect(mainNav.getByRole('link', { name: 'Admin Dashboard' })).toHaveCount(0);

    // 2. Browse, search, and filter events
    await expect(page.getByText(concert.name)).toBeVisible();
    await expect(page.getByText('TypeScript Craft Workshop')).toBeVisible();

    await page.getByLabel('Search events').fill('Indie Fest');
    await page.getByLabel('Category').click();
    await page.getByRole('option', { name: 'Concert' }).click();

    await expect(page.getByText(concert.name)).toBeVisible();
    await expect(page.getByText('TypeScript Craft Workshop')).toHaveCount(0);

    // 3. Navigate to event details and book 2 tickets
    await page.getByRole('link', { name: /Details/i }).first().click();
    await expect(page).toHaveURL(new RegExp(`/events/${concert.id}$`));
    await expect(page.getByRole('heading', { name: concert.name })).toBeVisible();

    await page.getByLabel('Number of tickets').fill('2');
    await page.getByRole('button', { name: 'Confirm Booking' }).click();

    await expect(page.getByText('Booking Confirmed')).toBeVisible();
    await expect(page.getByText('38 seats remaining')).toBeVisible();
    await expect(page.getByText('₹1,500.00')).toBeVisible();

    // 4. Admin updates event price; user's booking snapshot must remain unchanged
    await updateEventPriceViaApi(adminToken, concert.id, 1200);

    await page.getByRole('link', { name: 'View My Bookings' }).click();
    await expect(page).toHaveURL(/\/bookings$/);
    await expect(page.getByRole('heading', { name: concert.name })).toBeVisible();
    await expect(page.getByText('2 tickets')).toBeVisible();
    await expect(page.getByText('₹750.00')).toBeVisible();
    await expect(page.getByText('₹1,500.00')).toBeVisible();

    // 5. Cancel booking via confirmation modal and verify seats are restored
    await page.getByRole('button', { name: 'Cancel Booking' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Confirm Cancellation' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('cancelled', { exact: true })).toBeVisible();

    await page.goto(`/events/${concert.id}`);
    await expect(page.getByText('40 seats left')).toBeVisible();

    // 6. Logout, verify protected route redirect, and log back in
    await mainNav.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/events$/);
    await expect(mainNav.getByRole('link', { name: 'Login' })).toBeVisible();

    await page.goto('/bookings');
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Email').fill(user.email);
    await page.getByLabel('Password', { exact: true }).fill(user.password);
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/bookings$/);
    await expect(page.getByRole('heading', { name: concert.name })).toBeVisible();
  });
});
