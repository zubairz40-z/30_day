import { test, expect } from '@playwright/test';

test('manifest, icons and offline support', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Service-worker offline test runs in Chromium');
  await page.goto('/');
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
  expect((await page.request.get('/apple-touch-icon.png')).status()).toBe(200);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);

  // wait for the service worker to take control
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await page.getByRole('button', { name: 'I commit to starting my 30-day journey' }).click();
  await expect(page.getByText('Day 1 of 30')).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('MY 30-DAY RESET')).toBeVisible();
  await page.goto('/#/journal');
  await expect(page.getByRole('heading', { name: 'Journal' })).toBeVisible();
  await context.setOffline(false);
});
