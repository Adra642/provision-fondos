import { expect, test } from '@playwright/test';

test('the home page shows the application title', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Provisión de fondos' })).toBeVisible();
});
