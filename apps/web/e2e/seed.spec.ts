import { expect, test } from '@playwright/test';

// Seed for the Playwright Test Agents (AgDR-0238): planner/generator/healer
// replay this spec to reach a working page before exploring or verifying.
// Extend it with auth/session setup when agent runs need a logged-in state.
test.describe('Test group', () => {
  test('seed', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
  });
});
