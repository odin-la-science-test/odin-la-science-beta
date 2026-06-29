import { expect, type Page, test } from '@playwright/test';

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

const testContacts = [
  {
    id: 1,
    firstName: 'Alice',
    lastName: 'Dupont',
    email: 'alice@cnrs.fr',
    phone: '0601020304',
    organization: 'CNRS',
    jobTitle: 'Chercheuse',
    notes: '',
    favorite: false,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: '2026-01-15T10:00:00Z',
    ownerName: 'Test User',
    isAppUser: false,
    appUserId: null,
    appUserAvatarId: null,
  },
  {
    id: 2,
    firstName: 'Bob',
    lastName: 'Martin',
    email: 'bob@inserm.fr',
    phone: '0611223344',
    organization: 'INSERM',
    jobTitle: 'Technicien',
    notes: '',
    favorite: true,
    createdAt: '2026-02-01T08:00:00Z',
    updatedAt: '2026-02-01T08:00:00Z',
    ownerName: 'Test User',
    isAppUser: false,
    appUserId: null,
    appUserAvatarId: null,
  },
];

async function setupContactsMocks(page: Page) {
  // Catch-all registered FIRST (lowest priority in Playwright's LIFO model).
  // Prevents any unmocked /api/ call from reaching the real backend.
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );

  // Specific mocks registered AFTER (higher priority) override the catch-all.
  await page.route('**/api/v1/auth/login', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: testUser, expiresIn: 900000 }),
    }),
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
  await page.route('**/api/v1/favorites**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  await page.route('**/api/v1/collections**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
  // Override: collections/default returns a minimal Collection object (not array)
  // so CollectionSettingsPanel doesn't crash on undefined.trim()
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
          system: false,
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
  await page.route('**/api/v1/history**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );

  // Contacts — all variants
  await page.route('**/api/v1/contacts/search**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      // Non-paginated list endpoints return the {data,meta} collection envelope
      // (AgDR-0076); the frontend wrapper unwraps `.data`.
      body: JSON.stringify({ data: testContacts, meta: { total: testContacts.length } }),
    }),
  );
  await page.route('**/api/v1/contacts/1', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(testContacts[0]),
    }),
  );
  // Match GET /contacts (with or without query params like ?collectionId=)
  await page.route(
    (url) => url.pathname.endsWith('/api/v1/contacts'),
    (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          // {data,meta} collection envelope (AgDR-0076); wrapper unwraps `.data`.
          body: JSON.stringify({ data: testContacts, meta: { total: testContacts.length } }),
        });
      }
      if (route.request().method() === 'POST') {
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ...testContacts[0], id: 99, firstName: 'Nouveau' }),
        });
      }
      return route.continue();
    },
  );
}

test.describe('Contacts — module', () => {
  test.beforeEach(async ({ page }) => {
    // Set auth state via localStorage before any page load to avoid the Zustand
    // hydration race on full reloads triggered by page.goto().
    await page.addInitScript((u) => {
      // version MUST match auth-store.ts persist `version` (currently 1) — zustand
      // discards the persisted blob on version mismatch when no `migrate` exists.
      window.localStorage.setItem(
        'auth-storage',
        JSON.stringify({ state: { isAuthenticated: true, user: u }, version: 1 }),
      );
      // Prevent the "What's New" modal from blocking the contacts table
      window.localStorage.setItem(
        'ols-whats-new',
        JSON.stringify({ state: { lastSeenVersion: '0.1.0-beta', isOpen: false }, version: 0 }),
      );
      // Prevent onboarding tours from covering the contacts table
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

    await setupContactsMocks(page);
  });

  test('la page contacts se charge sans erreur', async ({ page }) => {
    await page.goto('/lab/contacts');
    await expect(page).toHaveURL(/contacts/);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('les contacts sont affichés dans la table', async ({ page }) => {
    await page.goto('/lab/contacts');
    await expect(page.locator('text=Alice').or(page.locator('text=Dupont')).first()).toBeVisible({
      timeout: 15000,
    });
  });

  test('la recherche filtre les résultats', async ({ page }) => {
    // Server-side search: the override echoes a query-filtered page so the test can
    // assert the FILTERING named in the title — the prior `body not empty` never did
    // (#359). Filter on any provided query param value (param-name-agnostic).
    await page.route('**/api/v1/contacts/search/paged**', (route) => {
      const url = new URL(route.request().url());
      const query = (
        url.searchParams.get('query') ??
        url.searchParams.get('q') ??
        ''
      ).toLowerCase();
      const filtered = testContacts.filter(
        (c) =>
          c.firstName.toLowerCase().includes(query) || c.lastName.toLowerCase().includes(query),
      );
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        // AgDR-0076 collection envelope (NOT the legacy Spring-Data {content,…} page).
        body: JSON.stringify({
          data: filtered,
          meta: { totalElements: filtered.length, page: 0, size: filtered.length, totalPages: 1 },
        }),
      });
    });

    await page.goto('/lab/contacts');

    // Both contacts present before the search.
    await expect(page.getByText('alice@cnrs.fr')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('bob@inserm.fr')).toBeVisible();

    // The list search lives in the filter sidebar (collection-header SearchInput,
    // data-tour="search-input"); open it via the "Filtres" toggle first.
    await page
      .getByRole('button', { name: /filtres/i })
      .first()
      .click();
    const searchInput = page.locator('[data-tour="search-input"] input').first();
    await expect(searchInput).toBeVisible({ timeout: 5000 });
    await searchInput.fill('alice');

    // The named behaviour MUST be verified: searching "alice" filters Bob OUT and
    // keeps Alice (deterministic, not a vacuous "page rendered" check).
    await expect(page.getByText('bob@inserm.fr')).toBeHidden({ timeout: 5000 });
    await expect(page.getByText('alice@cnrs.fr')).toBeVisible();
  });
});
