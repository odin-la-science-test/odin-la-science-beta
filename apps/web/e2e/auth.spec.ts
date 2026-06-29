import { expect, test } from '@playwright/test';

// Auth E2E — routes API mockées via page.route()
// Le frontend Vite tourne en dev (webServer), le backend est intercepté

test.describe('Auth — login', () => {
  test.beforeEach(async ({ page }) => {
    // Mock POST /api/v1/auth/login
    await page.route('**/api/v1/auth/login', async (route) => {
      const body: { email: string; password: string } = route.request().postDataJSON();
      if (body.email === 'test@ols.fr' && body.password === 'password123') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            user: {
              id: '1',
              email: 'test@ols.fr',
              firstName: 'Test',
              lastName: 'User',
              role: 'USER',
              avatarId: null,
              authProvider: 'LOCAL',
              emailVerified: true,
              mustChangePassword: false,
            },
            expiresIn: 900000,
          }),
        });
      } else {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Identifiants invalides' }),
        });
      }
    });

    // Mock GET /api/v1/users/me
    await page.route('**/api/v1/users/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: '1',
          email: 'test@ols.fr',
          firstName: 'Test',
          lastName: 'User',
          role: 'USER',
          avatarId: null,
          authProvider: 'LOCAL',
          emailVerified: true,
          mustChangePassword: false,
        }),
      }),
    );

    // Mock autres endpoints nécessaires au shell post-login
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
  });

  test('formulaire de login visible', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('login avec credentials valides redirige vers le hub', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.fill('input[type="email"]', 'test@ols.fr');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    // Après login, on quitte /login
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('login avec credentials invalides affiche une erreur', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.fill('input[type="email"]', 'mauvais@email.fr');
    await page.fill('input[type="password"]', 'mauvaismdp');
    await page.click('button[type="submit"]');
    // L'URL reste sur /login ou / (pas de redirect)
    // filter(hasText): the login card mounts an always-present EMPTY live region
    // (<div role="alert" aria-live>) — only a populated alert counts.
    await expect(
      page.locator('[role="alert"], .text-destructive').filter({ hasText: /\S/ }).first(),
    ).toBeVisible({
      timeout: 5000,
    });
  });

  test('soumission formulaire vide affiche les erreurs de validation', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.click('button[type="submit"]');
    // filter(hasText): the login card mounts an always-present EMPTY live region
    // (<div role="alert" aria-live>) — only a populated alert counts.
    await expect(
      page.locator('[role="alert"], .text-destructive').filter({ hasText: /\S/ }).first(),
    ).toBeVisible({
      timeout: 5000,
    });
  });
});

test.describe('Auth — register', () => {
  test('page register accessible depuis login', async ({ page }) => {
    await page.goto('/');
    // Chercher un lien vers register
    const registerLink = page.locator('a[href*="register"], button:has-text("inscri")').first();
    if (await registerLink.isVisible()) {
      await registerLink.click();
      await expect(page).toHaveURL(/register/);
    } else {
      // La page register existe en direct
      await page.goto('/register');
      await expect(page.locator('input[type="email"]')).toBeVisible();
    }
  });
});
