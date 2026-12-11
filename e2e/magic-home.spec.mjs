import { test, expect } from '@playwright/test';

test('Magic Bar unwinds nested base64 on the home page', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
  const once = Buffer.from('hello magic', 'utf8').toString('base64');
  const twice = Buffer.from(once, 'utf8').toString('base64');
  await page.getByLabel('Magic detection input', { exact: true }).fill(twice);
  await expect(page.locator('a[href="/tools/base64-decode"]').first()).toBeVisible();
  await expect(page.getByText('hello magic', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Copy decoded output', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Copied', exact: true })).toBeVisible();
});

test('Magic Bar reports no confident detection for plain prose', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
  await page.getByLabel('Magic detection input', { exact: true }).fill('just some words with spaces in a sentence');
  await page.getByRole('button', { name: 'Detect & decode', exact: true }).click();
  await expect(page.getByText('No confident decoding detected')).toBeVisible();
});

test('Magic Bar shows JWT header, payload and signature sections', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
  await page.getByLabel('Magic detection input', { exact: true }).fill('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2ln');
  await expect(page.getByText('HS256')).toBeVisible();
  await expect(page.getByText('Signature', { exact: true })).toBeVisible();
  await expect(page.getByText('c2ln', { exact: true })).toBeVisible();
});
