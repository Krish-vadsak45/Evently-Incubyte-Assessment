import { expect, test } from './fixtures/auth.fixture.js';
import {
  bookTicketsViaApi,
  cancelBookingViaApi,
  createEventViaApi,
  loginViaApi,
  registerViaApi,
  seedPastEvent,
  setEventDate,
} from './helpers/api.js';
import { E2E_CONFIG } from './helpers/constants.js';
import { buildEventPayload, buildUniqueUser } from './helpers/testData.js';

test.describe('Workflow C — Validation, Auth, Conflicts & Session Hardening', () => {
  test('handles invalid login, duplicate registration, and invalid form validation', async ({
    page,
    auth,
  }) => {
    const existing = buildUniqueUser('dup');
    await registerViaApi(existing.name, existing.email, existing.password);

    // Invalid login
    await auth.loginViaUi(existing.email, 'WrongPassword999!');
    await expect(page.getByRole('alert')).toContainText(/invalid/i);
    const storedSession = await page.evaluate(() => localStorage.getItem('evently_auth'));
    expect(storedSession).toBeNull();

    // Duplicate registration (409)
    await auth.registerViaUi('Duplicate User', existing.email, 'ValidPassword123!');
    await expect(page.getByRole('alert')).toBeVisible();

    // Client-side form validation on registration
    await page.goto('/register');
    await page.getByLabel('Full name').fill('A');
    await page.getByLabel('Email').fill('not-an-email');
    await page.getByLabel('Password', { exact: true }).fill('short');
    await page.getByRole('button', { name: 'Create Account' }).click();

    await expect(page.getByText('Name must be at least 2 characters (max 100).')).toBeVisible();
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Password must be 8–128 characters.')).toBeVisible();
  });

  test('preserves session on refresh, clears cache on logout, and handles invalid JWT 401', async ({
    page,
    auth,
  }) => {
    const { token: adminToken } = await loginViaApi(
      E2E_CONFIG.admin.email,
      E2E_CONFIG.admin.password,
    );
    const event = await createEventViaApi(
      adminToken,
      buildEventPayload({ name: 'Session Isolation Event', seatsAvailable: 20 }),
    );

    const userA = buildUniqueUser('user-a');
    const authA = await registerViaApi(userA.name, userA.email, userA.password);
    await bookTicketsViaApi(authA.token, event.id, 2);

    const userB = buildUniqueUser('user-b');
    await registerViaApi(userB.name, userB.email, userB.password);

    // Login as User A and verify session survives refresh
    await auth.loginViaUi(userA.email, userA.password);
    await expect(page).toHaveURL(/\/events$/);
    await page.goto('/bookings');
    await expect(page.getByRole('heading', { name: 'Session Isolation Event' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Session Isolation Event' })).toBeVisible();

    // Logout and login as User B: must not see User A's cached bookings
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('button', { name: 'Logout' })
      .click();
    await expect(page).toHaveURL(/\/(events|login)$/);
    await auth.loginViaUi(userB.email, userB.password);
    await expect(page).toHaveURL(/\/(events|bookings)$/);
    await page.goto('/bookings');
    await expect(page.getByRole('heading', { name: 'My Bookings' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Session Isolation Event' })).toHaveCount(0);

    // Tamper JWT signature in localStorage to trigger backend 401 auto-logout on protected request
    await page.evaluate(() => {
      const raw = localStorage.getItem('evently_auth');
      if (!raw) throw new Error('Expected evently_auth in localStorage');
      const parsed = JSON.parse(raw) as { token: string; user: unknown };
      const parts = parsed.token.split('.');
      parsed.token = `${parts[0]}.${parts[1]}.tamperedSignature`;
      localStorage.setItem('evently_auth', JSON.stringify(parsed));
    });
    await page.reload();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('enforces route/API authorization, 409 conflicts, 404, past-event rules, and backend outage', async ({
    page,
    auth,
  }) => {
    // Unauthenticated /bookings redirects to /login
    await page.goto('/bookings');
    await expect(page).toHaveURL(/\/login$/);

    const { token: adminToken } = await loginViaApi(
      E2E_CONFIG.admin.email,
      E2E_CONFIG.admin.password,
    );
    const event = await createEventViaApi(
      adminToken,
      buildEventPayload({ name: 'Concurrency & Conflict Event', seatsAvailable: 3 }),
    );

    const user = buildUniqueUser('conflict');
    const userAuth = await registerViaApi(user.name, user.email, user.password);

    // Regular user cannot access /admin UI or admin API
    await page.goto('/events');
    await auth.loginViaUi(user.email, user.password);
    await expect(page).toHaveURL(/\/events$/);

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Access Denied' })).toBeVisible();

    const forbiddenApiRes = await fetch(`${E2E_CONFIG.backendApiUrl}/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAuth.token}`,
      },
      body: JSON.stringify(buildEventPayload()),
    });
    expect(forbiddenApiRes.status).toBe(403);

    // 409 Insufficient seats when seats drop between page load and submit
    await page.goto(`/events/${event.id}`);
    await expect(page.getByLabel('Number of tickets')).toBeVisible();

    const otherUser = buildUniqueUser('competitor');
    const otherAuth = await registerViaApi(otherUser.name, otherUser.email, otherUser.password);
    await bookTicketsViaApi(otherAuth.token, event.id, 2);

    await page.getByLabel('Number of tickets').fill('2');
    await page.getByRole('button', { name: 'Confirm Booking' }).click();
    await expect(page.getByRole('alert')).toContainText(/not enough seats|insufficient|available/i);

    // 409 Duplicate cancellation
    const { booking } = await bookTicketsViaApi(userAuth.token, event.id, 1);
    await cancelBookingViaApi(userAuth.token, booking.id);
    const dupCancelRes = await fetch(`${E2E_CONFIG.backendApiUrl}/bookings/${booking.id}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAuth.token}` },
    });
    expect(dupCancelRes.status).toBe(409);

    // 404 Missing event
    await page.goto('/events/000000000000000000000000');
    await expect(page.getByRole('alert')).toBeVisible();

    // Past-event booking & cancellation restrictions
    const pastEvent = await seedPastEvent({
      eventCode: 'PAST-LOCK-1',
      name: 'Started Past Event',
      seatsAvailable: 10,
    });
    await page.goto(`/events/${pastEvent.id}`);
    await expect(
      page.getByText('Booking is closed because this event has already started or ended.'),
    ).toBeVisible();

    const startedEvent = await createEventViaApi(
      adminToken,
      buildEventPayload({ name: 'Event About To Start', seatsAvailable: 10 }),
    );
    const { booking: startedBooking } = await bookTicketsViaApi(userAuth.token, startedEvent.id, 1);
    await setEventDate(startedEvent.id, new Date(Date.now() - 60 * 60 * 1000).toISOString());

    const cancelStartedRes = await fetch(
      `${E2E_CONFIG.backendApiUrl}/bookings/${startedBooking.id}/cancel`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${userAuth.token}` },
      },
    );
    expect(cancelStartedRes.status).toBe(400);
  });

  test('displays a useful error state when the backend is unavailable', async ({ page }) => {
    await page.route(`${E2E_CONFIG.backendApiUrl}/**`, (route) => route.abort('failed'));
    await page.goto('/events');
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Unable to load events')).toBeVisible();
  });
});
