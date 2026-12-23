import { expect, test } from '@playwright/test';

// Harness smoke test. The offline bill → reconnect → synced test lands with #4.
test('signed-out user sees the email login', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send login link' })).toBeVisible();
});
