import { expect, test } from '@playwright/test';

test('navigates from home to the products page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Browse products' }).click();

  await expect(page).toHaveURL('/products/');
  await expect(page.getByRole('heading', { name: 'Product Page' })).toBeVisible();
});

test('serves the products page directly from the static export', async ({ page }) => {
  const response = await page.goto('/products/');

  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Product Page' })).toBeVisible();
});

test('returns HTTP 404 for a missing static route', async ({ page }) => {
  const response = await page.goto('/missing/');

  expect(response?.status()).toBe(404);
});
