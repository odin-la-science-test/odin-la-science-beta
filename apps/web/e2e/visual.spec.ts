import { expect, test } from '@playwright/test';

/**
 * Visual regression tests — Playwright toHaveScreenshot().
 * Baselines: stored in e2e/visual.spec.ts-snapshots/ (the Playwright default,
 * versioned in Git). Names are platform-suffixed: local Windows runs use
 * *-win32.png, the Linux CI runner uses *-linux.png — both sets are committed.
 *
 * CI baselines (the gating set) are produced by the CI runner itself: a run with
 * a missing baseline fails and uploads the actuals as the `visual-baselines`
 * artifact — download, review, commit. Never regenerate baselines inside the
 * gating run (that compares the build against itself — AgDR-0117).
 * Local (win32) refresh: `npx playwright test e2e/visual.spec.ts --update-snapshots`
 * (intentional only).
 */

test.describe('Visual regression — pages publiques', () => {
  test('page login — rendu stable', async ({ page }) => {
    await page.goto('/login');
    // Wait for the form to appear (more reliable than networkidle with SSE/WS)
    await expect(page.locator('form, input[type="email"]').first()).toBeVisible({ timeout: 15000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page).toHaveScreenshot('login.png', {
      maxDiffPixelRatio: 0.02,
      fullPage: false,
    });
  });
});

test.describe('Visual regression — pages authentifiées', () => {
  const testUser = {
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

  test.beforeEach(async ({ page }) => {
    await page.addInitScript((u) => {
      // version MUST match auth-store.ts persist `version` (currently 1) — zustand
      // discards the persisted blob on version mismatch when no `migrate` exists.
      window.localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { isAuthenticated: true, user: u }, version: 1 }),
      );
      window.localStorage.setItem(
        'ols-whats-new',
        JSON.stringify({ state: { lastSeenVersion: '0.1.0-beta', isOpen: false }, version: 0 }),
      );
      // Pre-dismiss the beta banner (BetaBanner reads this raw key, not a zustand
      // store). It is an animated motion.div whose entrance height/opacity tween
      // would otherwise be a non-deterministic visual source — suppress it like the
      // other transient onboarding chrome above (AgDR-0117 stability).
      window.localStorage.setItem('ols-beta-banner-dismissed', 'true');
      window.localStorage.setItem(
        'tour-storage',
        JSON.stringify({
          state: {
            completedTours: ['classic-shell', 'global-shell', 'collection', 'home'],
            dismissedTips: [],
            activeTourId: null,
            _lastModified: 0,
          },
          version: 0,
        }),
      );
    }, testUser);

    await page.route(
      (url) => url.pathname.startsWith('/api/'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
    await page.route(
      (url) => url.pathname === '/api/v1/users/me',
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(testUser),
        }),
    );
    await page.route(
      (url) => url.pathname === '/api/v1/users/me/preferences',
      (route) => route.fulfill({ status: 204 }),
    );
    await page.route('**/api/v1/modules**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
    await page.route('**/api/v1/modules/accessible**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(['contacts']),
      }),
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
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [],
          meta: { totalElements: 0, page: 0, size: 25, totalPages: 0 },
        }),
      }),
    );
    await page.route('**/api/v1/collections**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [] }),
      }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/api/v1/collections/default'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 1,
            name: 'Mes contacts',
            moduleId: 'contacts',
            visibility: 'PRIVATE',
            editPolicy: 'OWNER_ONLY',
            forkable: false,
            system: true,
            defaultCollection: true,
            ownerName: 'Test User',
            memberCount: 1,
            forkedFromId: null,
            createdAt: '2026-01-01T00:00:00Z',
            updatedAt: '2026-01-01T00:00:00Z',
          }),
        }),
    );
    await page.route('**/api/v1/labels**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
    await page.route('**/api/v1/favorites**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: [] }),
      }),
    );
    await page.route('**/api/v1/history**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
  });

  // Contacts empty-state baseline (#499). The error card the first CI bootstrap
  // (run 4047) captured is resolved: the OLS API envelopes list responses as
  // `{ data, meta }` and the query fns read `r.data`, so the mocks above return that
  // envelope (a bare `[]` makes the query resolve `undefined` → React-Query `isError`
  // → the collection-layout error card). With the corrected envelopes + the beta
  // banner pre-dismissed, the page renders the true empty list ("Aucun contact").
  // The gating *-linux.png baseline is produced by the CI runner (AgDR-0117): the
  // first PR run fails on the missing baseline and uploads the actual as the
  // `visual-baselines` artifact — review, then commit. The *-win32.png companion is
  // refreshed locally via `--update-snapshots`.
  test('page contacts — rendu stable (liste vide)', async ({ page }) => {
    await page.goto('/lab/contacts');
    // Wait for the contacts page to be rendered (empty state or table header)
    await expect(
      page
        .locator(
          '[data-tour="collection-table"], [data-tour="card-grid"], [class*="EmptyState"], h1, h2, h3',
        )
        .first(),
    ).toBeVisible({ timeout: 15000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page).toHaveScreenshot('contacts-empty.png', {
      maxDiffPixelRatio: 0.02,
      fullPage: false,
    });
  });
});
