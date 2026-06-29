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

const existingContact = {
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
};

const newContact = {
  id: 99,
  firstName: 'Nouveau',
  lastName: 'Contact',
  email: 'nouveau@test.fr',
  phone: '',
  organization: '',
  jobTitle: '',
  notes: '',
  favorite: false,
  createdAt: '2026-04-24T10:00:00Z',
  updatedAt: '2026-04-24T10:00:00Z',
  ownerName: 'Test User',
  isAppUser: false,
  appUserId: null,
  appUserAvatarId: null,
};

async function setupBaseMocks(page: Page) {
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  );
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
  // collections/default must be registered LAST (highest LIFO priority) so the
  // glob **/api/v1/collections** does not override it with [].
  await page.route('**/api/v1/collections**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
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
  await page.route('**/api/v1/modules/accessible**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(['contacts']),
    }),
  );
}

async function setupContactsMocks(page: Page, contacts = [existingContact]) {
  await page.route('**/api/v1/contacts/search**', (route) =>
    // Non-paginated list endpoints return the {data,meta} collection envelope
    // (AgDR-0076); the frontend wrapper unwraps `.data`.
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: contacts, meta: { total: contacts.length } }),
    }),
  );
  await page.route('**/api/v1/contacts/1', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(existingContact),
    }),
  );
  // Mock the plain list endpoint used by useMyContacts (getAll → GET /api/v1/contacts)
  await page.route(
    (url) => url.pathname.endsWith('/api/v1/contacts'),
    (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          // {data,meta} collection envelope (AgDR-0076); wrapper unwraps `.data`.
          body: JSON.stringify({ data: contacts, meta: { total: contacts.length } }),
        });
      }
      return route.continue();
    },
  );
}

function setAuthStorage(_user: typeof testUser) {
  return (u: typeof testUser) => {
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
  };
}

test.describe('Contacts — CRUD', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(setAuthStorage(testUser), testUser);
    await setupBaseMocks(page);
    await setupContactsMocks(page);
  });

  test('CREATE — ouvre le formulaire et crée un contact', async ({ page }) => {
    let postCalled = false;

    await page.route(
      (url) => url.pathname.endsWith('/api/v1/contacts'),
      (route) => {
        if (route.request().method() === 'POST') {
          postCalled = true;
          return route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify(newContact),
          });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          // {data,meta} collection envelope (AgDR-0076); wrapper unwraps `.data`.
          body: JSON.stringify({ data: [existingContact], meta: { total: 1 } }),
        });
      },
    );

    await page.goto('/lab/contacts');

    // Find and click the "New contact" button (registered via useEffect in module toolbar)
    const newBtn = page.getByRole('button', { name: /nouveau contact/i }).first();
    await expect(newBtn).toBeVisible({ timeout: 15000 });
    await newBtn.click();

    // Fill in the form
    await page.getByPlaceholder(/pr.nom/i).fill('Nouveau');
    await page
      .getByPlaceholder(/nom du contact/i)
      .first()
      .fill('Contact');
    await page.getByPlaceholder(/email@/i).fill('nouveau@test.fr');

    // Submit
    const saveBtn = page.getByRole('button', { name: /créer|enregistrer|sauvegarder/i }).first();
    await saveBtn.click();

    // Verify POST was called
    await expect.poll(() => postCalled, { timeout: 5000 }).toBe(true);
  });

  test('READ — les contacts existants sont affichés', async ({ page }) => {
    await page.goto('/lab/contacts');

    await expect(page.locator('text=Alice').or(page.locator('text=Dupont')).first()).toBeVisible({
      timeout: 15000,
    });
  });

  // Contacts use in-view (in-cell) editing — `hasEdit: false`, with `firstName`
  // declared editable (page.tsx `editable`, AgDR-LOCAL-0021 §3 / AgDR-0202). There
  // is NO "edit" button: the prior conditional version silently took the no-edit-
  // button branch and never asserted the update (#359). This deterministically
  // exercises the single-field PATCH through the in-cell editor (#359 + #491 task 1).
  test('UPDATE — édition in-cell du prénom déclenche un PATCH {firstName}', async ({ page }) => {
    let patchBody: Record<string, unknown> | null = null;

    await page.route('**/api/v1/contacts/1', (route) => {
      const method = route.request().method();
      if (method === 'PUT' || method === 'PATCH') {
        patchBody = route.request().postDataJSON() as Record<string, unknown>;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ...existingContact, firstName: 'Modifié' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(existingContact),
      });
    });

    await page.goto('/lab/contacts');

    // Activate the editable `firstName` cell (a role="button" cell, single click /
    // Enter / F2 enters the InlineFieldEditor — data-table-cell.tsx).
    const firstNameCell = page.getByRole('button', { name: 'Alice' }).first();
    await expect(firstNameCell).toBeVisible({ timeout: 15000 });
    await firstNameCell.click();

    // The in-cell editor is a native text input; it commits on Enter (or blur),
    // only when the value actually changed (inline-field-editor.tsx TextLikeEditor).
    const editor = page.getByRole('textbox').first();
    await expect(editor).toBeVisible({ timeout: 5000 });
    await editor.fill('Modifié');
    await editor.press('Enter');

    // The named behaviour MUST be verified: a single-field PATCH carrying firstName.
    await expect.poll(() => patchBody, { timeout: 5000 }).not.toBeNull();
    expect(patchBody).toMatchObject({ firstName: 'Modifié' });
  });

  // Delete lives in the detail panel (contact-detail-panel.tsx `actions`:
  // <DeleteButton/>) — there is no row-hover delete. The prior version probed a
  // non-existent row button and could end in a branch that never asserted
  // deleteCalled (#359). Open the panel via its detail route and assert the DELETE.
  test('DELETE — supprime un contact depuis la fiche', async ({ page }) => {
    let deleteCalled = false;

    await page.route('**/api/v1/contacts/1', (route) => {
      if (route.request().method() === 'DELETE') {
        deleteCalled = true;
        return route.fulfill({ status: 204 });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(existingContact),
      });
    });

    await page.goto('/lab/contacts');

    // The detail panel is in-page: it mounts when a row is selected (handleSelect
    // → setDetailOpen, use-collection-layout.ts). Select the row by clicking a
    // NON-editable cell (the email) — clicking the firstName cell enters in-cell
    // edit (stops row propagation), and the checkbox only toggles batch-select.
    const emailCell = page.getByText('alice@cnrs.fr').first();
    await expect(emailCell).toBeVisible({ timeout: 15000 });
    await emailCell.click();

    const deleteBtn = page
      .getByRole('button', { name: /supprimer|delete/i })
      .or(page.locator('[aria-label*="supprimer" i], [aria-label*="delete" i]'))
      .first();
    await expect(deleteBtn).toBeVisible({ timeout: 15000 });
    await deleteBtn.click();

    // A confirmation dialog may or may not be present; if it is, confirm. Scoped to
    // role=dialog so the matcher can't re-resolve to the (detaching) panel button.
    const confirmBtn = page
      .locator('[role="dialog"], [role="alertdialog"]')
      .getByRole('button', { name: /confirmer|oui|yes|supprimer/i })
      .first();
    if (await confirmBtn.isVisible({ timeout: 2000 })) {
      await confirmBtn.click();
    }

    // The named behaviour MUST be verified: the DELETE request fires.
    await expect.poll(() => deleteCalled, { timeout: 5000 }).toBe(true);
  });
});

test.describe('Auth — logout', () => {
  test('logout redirige vers la page de connexion', async ({ page }) => {
    await page.addInitScript(setAuthStorage(testUser), testUser);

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
    await page.route('**/api/v1/auth/logout', (route) => route.fulfill({ status: 204 }));

    await page.goto('/lab/contacts');

    // Logout lives behind the account menu (avatar trigger) — header
    // UtilityCluster in classic mode, Activity Bar avatar in IDE mode
    // (AgDR-LOCAL-0031). Both trigger buttons are aria-labelled with the
    // user's name, so open the menu then click the "Déconnexion" item.
    await page
      .getByRole('button', { name: /test user/i })
      .first()
      .click();
    await page
      .getByRole('menuitem', { name: /d.connexion|logout/i })
      .first()
      .click();

    // Both conditions must hold: redirect to /login AND auth state cleared
    await expect(page).toHaveURL(/login/, { timeout: 5000 });
    const authState = await page.evaluate(() => localStorage.getItem('auth-storage'));
    const isAuthCleared = !authState || !JSON.parse(authState ?? '{}').state?.isAuthenticated;
    expect(isAuthCleared).toBe(true);
  });
});
