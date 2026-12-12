import { test, expect } from '@playwright/test';

test('Magic Bar unwinds nested base64 on the home page', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
  const once = Buffer.from('hello magic', 'utf8').toString('base64');
  const twice = Buffer.from(once, 'utf8').toString('base64');
  await page.getByRole('textbox', { name: 'Magic detection input', exact: true }).fill(twice);
  await expect(page.locator('a[href="/tools/base64-decode"]').first()).toBeVisible();
  await expect(page.getByText('hello magic', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Copy decoded output', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Copied', exact: true })).toBeVisible();
});

test('Magic Bar reports no confident detection for plain prose', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
  const input = page.getByRole('textbox', { name: 'Magic detection input', exact: true });
  await input.fill(Buffer.from('previous result', 'utf8').toString('base64'));
  await expect(page.getByText('previous result', { exact: true })).toBeVisible();
  await input.fill('just some words with spaces in a sentence');
  expect(await page.getByRole('button', { name: 'Copy decoded output', exact: true }).count()).toBe(0);
  await page.getByRole('button', { name: 'Detect & decode', exact: true }).click();
  await expect(page.getByText('No confident decoding detected.', { exact: true })).toBeVisible();
});

test('Magic Bar shows JWT header, payload and signature sections', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
  await page.getByRole('textbox', { name: 'Magic detection input', exact: true }).fill('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2ln');
  await expect(page.getByText('HS256')).toBeVisible();
  await expect(page.getByText('Signature', { exact: true })).toBeVisible();
  await expect(page.getByText('c2ln', { exact: true })).toBeVisible();
});

test('Magic Bar treats hash-shaped input as ambiguous and keeps it on the home page', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
  await page.getByRole('textbox', { name: 'Magic detection input', exact: true }).fill('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  await expect(page.getByText(/This could be a hash or hexadecimal data/)).toBeVisible({timeout:5000});
  await expect(page.getByRole('button', { name: 'Copy decoded output', exact: true })).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
});
