import { expect, test } from '@playwright/test';

test.describe('Smoke tests — OLS Frontend', () => {
  test('la page de login se charge et affiche le titre', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveTitle(/OLS|Odin/);
  });

  test('la page de login contient un formulaire avec email et mot de passe', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('soumission du formulaire sans credentials affiche une erreur', async ({ page }) => {
    await page.goto('/login');
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.click();
    // filter(hasText): the login card mounts an always-present EMPTY live region
    // (<div role="alert" aria-live>) for API errors — only a populated alert
    // (e.g. the field validation message) counts as a visible error.
    await expect(
      page.locator('[role="alert"], .text-destructive').filter({ hasText: /\S/ }).first(),
    ).toBeVisible();
  });

  test('la landing page se charge sans erreur', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/OLS|Odin/);
    await expect(page.locator('body')).not.toBeEmpty();
  });
});
