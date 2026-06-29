import { expect, type Page, test } from '@playwright/test';

import { expectNoA11yViolations } from './axe';

/**
 * Temporarily exempted axe rules (AgDR-0118 / AgDR-0155 exemption mechanism).
 * `color-contrast`: input placeholders + secondary text fail AA because the
 * curated `--color-muted-foreground` token is too light across the ~20 theme
 * presets (AgDR-0035/0036). Re-calibrating those tokens to AA is a design
 * decision parked for the product owner — NOT a silent permanent waiver. Page-
 * load contrast stays covered by the Lighthouse a11y gate (AgDR-0142). Remove
 * this once the muted-foreground/placeholder tokens are darkened to meet AA.
 */
const DESIGN_GATED_RULES = ['color-contrast'];

/**
 * E2E accessibility gate per AgDR-0118 — axe-core WCAG 2.2 AA scans on composed,
 * authenticated flows (the E2E layer of the three-layer a11y stack: jsx-a11y
 * lint / jest-axe component / Lighthouse page-load / this). Tagged `@a11y` so
 * the suite can run in isolation via `playwright test --grep @a11y`.
 */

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

/** Authenticated-shell bootstrap mirroring the proven mock in visual.spec.ts. */
async function mockAuthenticatedUser(page: Page): Promise<void> {
  await page.addInitScript((u) => {
    window.localStorage.setItem(
      'auth-storage',
      JSON.stringify({ state: { isAuthenticated: true, user: u }, version: 0 }),
    );
    window.localStorage.setItem(
      'ols-whats-new',
      JSON.stringify({ state: { lastSeenVersion: '0.1.0-beta', isOpen: false }, version: 0 }),
    );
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
  await page.route('**/api/v1/modules/accessible**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(['contacts']),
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
}

test.describe('Accessibility — public pages @a11y', () => {
  test('login page has no WCAG 2.2 AA violations', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('form, input[type="email"]').first()).toBeVisible({ timeout: 15000 });
    await expectNoA11yViolations(page, { disabledRules: DESIGN_GATED_RULES });
  });
});

test.describe('Accessibility — authenticated shell @a11y', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedUser(page);
  });

  test('contacts page has no WCAG 2.2 AA violations', async ({ page }) => {
    await page.goto('/lab/contacts');
    await expect(
      page.locator('[data-tour="collection-table"], [data-tour="card-grid"], h1, h2, h3').first(),
    ).toBeVisible({ timeout: 15000 });
    await expectNoA11yViolations(page, { disabledRules: DESIGN_GATED_RULES });
  });
});
