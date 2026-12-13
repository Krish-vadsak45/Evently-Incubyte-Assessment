import { expect, test } from './fixtures/auth.fixture.js';
import {
  bookTicketsViaApi,
  cancelBookingViaApi,
  createEventViaApi,
  loginViaApi,
  registerViaApi,
  seedPastEvent,
} from './helpers/api.js';
import { E2E_CONFIG } from './helpers/constants.js';
import { buildEventPayload, buildUniqueUser, futureDateTimeLocal } from './helpers/testData.js';

test.describe('Workflow B — Admin Lifecycle', () => {
  test('admin dashboard, create, edit, add seats, delete unbooked, and block deleting booked event', async ({
    page,
    auth,
  }) => {
    await seedPastEvent({
      eventCode: 'PAST-E2E-1',
      name: 'Past Seeded Summit',
      seatsAvailable: 12,
    });

    await auth.loginAsAdminViaUi();
    await expect(page).toHaveURL(/\/events$/);

    const mainNav = page.getByRole('navigation', { name: 'Main navigation' });
    await mainNav.getByRole('link', { name: 'Admin Dashboard' }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
    await expect(page.getByText('Past Seeded Summit').first()).toBeVisible();

    // 1. Create a new event via UI
    await page.getByRole('link', { name: /\+?\s*Create Event/i }).click();
    await expect(page).toHaveURL(/\/admin\/events\/new$/);

    const eventCode = `ADM-${Date.now().toString().slice(-6)}`;
    await page.getByLabel('Event code').fill(eventCode);
    await page.getByLabel('Event name').fill('Admin Created Expo');
    await page.getByLabel('Venue').fill('Hyderabad Expo Hall');
    await page.getByLabel('Category').click();
    await page.getByRole('option', { name: 'conference' }).click();
    await page.getByLabel('Date and time').fill(futureDateTimeLocal(12));
    await page.getByLabel('Ticket price (INR)').fill('999.50');
    await page.getByLabel('Available seats').fill('30');
    await page
      .getByLabel('Description')
      .fill('Comprehensive full-day engineering conference created in E2E.');
    await page.getByRole('button', { name: 'Create Event' }).click();

    await expect(page).toHaveURL(/\/admin$/);
    const createdRow = page.locator('tbody tr', { hasText: 'Admin Created Expo' });
    await expect(createdRow).toBeVisible();

    // 2. Edit event via UI
    await createdRow.getByRole('button', { name: 'Actions for Admin Created Expo' }).click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    await expect(page).toHaveURL(/\/admin\/events\/[^/]+\/edit$/);

    await page.getByLabel('Event name').fill('Admin Updated Expo');
    await page.getByLabel('Ticket price (INR)').fill('1250');
    await page.getByRole('button', { name: 'Save Changes' }).click();

    await expect(page).toHaveURL(/\/admin$/);
    const updatedRow = page.locator('tbody tr', { hasText: 'Admin Updated Expo' });
    await expect(updatedRow).toBeVisible();
    await expect(updatedRow).toContainText('₹1,250.00');

    // 3. Add seats via modal
    await updatedRow.getByRole('button', { name: 'Actions for Admin Updated Expo' }).click();
    await page.getByRole('menuitem', { name: 'Add Seats' }).click();
    const addSeatsDialog = page.getByRole('dialog');
    await expect(addSeatsDialog).toBeVisible();
    await addSeatsDialog.getByLabel('Additional seats').fill('15');
    await addSeatsDialog.getByRole('button', { name: 'Add Seats' }).click();

    await expect(addSeatsDialog).toBeHidden();
    await expect(updatedRow).toContainText('45');

    // 4. Delete unbooked event via confirmation modal
    await updatedRow.getByRole('button', { name: 'Actions for Admin Updated Expo' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    const deleteDialog = page.getByRole('dialog');
    await expect(deleteDialog).toBeVisible();
    await deleteDialog.getByRole('button', { name: /Delete/i }).click();

    await expect(deleteDialog).toBeHidden();
    await expect(page.locator('tbody tr', { hasText: 'Admin Updated Expo' })).toHaveCount(0);

    // 5. Event with a cancelled booking cannot be deleted (409 conflict)
    const { token: adminToken } = await loginViaApi(
      E2E_CONFIG.admin.email,
      E2E_CONFIG.admin.password,
    );
    const protectedEvent = await createEventViaApi(
      adminToken,
      buildEventPayload({ name: 'Protected Booked Event', seatsAvailable: 20 }),
    );
    const regularUser = buildUniqueUser('booked-check');
    const { token: userToken } = await registerViaApi(
      regularUser.name,
      regularUser.email,
      regularUser.password,
    );
    const { booking } = await bookTicketsViaApi(userToken, protectedEvent.id, 1);
    await cancelBookingViaApi(userToken, booking.id);

    await page.reload();
    const protectedRow = page.locator('tbody tr', { hasText: 'Protected Booked Event' });
    await expect(protectedRow).toBeVisible();

    await protectedRow.getByRole('button', { name: 'Actions for Protected Booked Event' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    const conflictDialog = page.getByRole('dialog');
    await expect(conflictDialog).toBeVisible();
    await conflictDialog.getByRole('button', { name: /Delete/i }).click();

    await expect(conflictDialog.getByRole('alert')).toBeVisible();
    await conflictDialog.getByRole('button', { name: /Cancel|Keep/i }).click();
    await expect(protectedRow).toBeVisible();
  });
});
