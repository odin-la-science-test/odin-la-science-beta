import { expect, type Page, test } from '@playwright/test';

const user = {
  id: '1',
  email: 'test@ols.fr',
  firstName: 'Test',
  lastName: 'User',
  role: 'USER',
  avatarId: null,
  authProvider: 'LOCAL',
  emailVerified: true,
  mustChangePassword: false,
};

async function mockAuthenticatedUser(page: Page) {
  // Set auth state in localStorage before ANY JS runs — avoids the Zustand
  // persist hydration race on full page reloads triggered by page.goto().
  await page.addInitScript((u) => {
    // version MUST match auth-store.ts persist `version` (currently 1) — zustand
    // discards the persisted blob on version mismatch when no `migrate` exists,
    // which silently de-authenticates the test session.
    window.localStorage.setItem(
      'auth-storage',
      JSON.stringify({ state: { isAuthenticated: true, user: u }, version: 1 }),
    );
    // Prevent the "What's New" modal from opening on first visit
    window.localStorage.setItem(
      'ols-whats-new',
      JSON.stringify({ state: { lastSeenVersion: '0.1.0-beta', isOpen: false }, version: 0 }),
    );
  }, user);

  // Catch-all registered FIRST (lowest priority in Playwright's LIFO model).
  // Prevents any unmocked /api/v1/ call from reaching the real backend and
  // triggering the axios interceptor logout (App.tsx calls authApi.me() on
  // mount; a network failure causes logout() → redirect to /login).
  // Only matches pathname-level /api/ so Vite source paths (/src/api/…) pass through.
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );

  // Specific mocks registered AFTER (higher priority) override the catch-all.
  // Use function matchers for exact pathname matching on critical auth routes.
  await page.route(
    (url) => url.pathname === '/api/v1/users/me',
    (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) }),
  );
  await page.route(
    (url) => url.pathname === '/api/v1/users/me/preferences',
    (route) => route.fulfill({ status: 204 }),
  );
  await page.route('**/api/v1/modules**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/notifications**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/progress**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 1, level: 1, xp: 0 }),
    }),
  );
  await page.route('**/api/v1/contacts**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/bacteria**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/notes**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/favorites**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/collections**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/labels**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/history**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
}

test.describe('Navigation — modules', () => {
  test('navigation vers contacts', async ({ page }) => {
    await mockAuthenticatedUser(page);
    await page.goto('/lab/contacts');
    await expect(page).toHaveURL(/contacts/);
    // Pas d'erreur 500 ni page blanche
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('navigation vers bacteriologie', async ({ page }) => {
    await mockAuthenticatedUser(page);
    await page.goto('/atlas/bacteriology');
    await expect(page).toHaveURL(/bacteriology/);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('navigation vers notes', async ({ page }) => {
    await mockAuthenticatedUser(page);
    await page.goto('/lab/notes');
    await expect(page).toHaveURL(/notes/);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('URL inconnue affiche une page 404 ou redirige', async ({ page }) => {
    await mockAuthenticatedUser(page);
    await page.goto('/route-qui-nexiste-pas');
    // Soit une page 404, soit une redirection — pas d'erreur React uncaught
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.locator('body')).not.toContainText('Cannot read properties of');
    await expect(page.locator('body')).not.toContainText('is not a function');
  });
});

test.describe('Navigation — shell', () => {
  test('la sidebar est visible après login', async ({ page }) => {
    await mockAuthenticatedUser(page);
    await page.goto('/lab/contacts');

    // Meaningful assertion (not the prior vacuous "body not empty", #359): the
    // authenticated shell renders the navigation sidebar — an unauthenticated
    // visit would bounce to /login, which has no sidebar. Assert we stayed on the
    // route, the nav landmark is present, and a sidebar-specific control shows.
    await expect(page).toHaveURL(/\/lab\/contacts/);
    await expect(page.getByRole('navigation').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /barre latérale/i }).first()).toBeVisible();
  });
});
