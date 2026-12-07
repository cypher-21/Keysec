import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { brotliCompressSync, brotliDecompressSync, deflateRawSync, deflateSync, gunzipSync, gzipSync, inflateRawSync, inflateSync } from 'node:zlib';

const sample = 'Ω🙂\n\n---\nC:\\files\n';
const formats = [
  ['gzip-compress', 'gzip-decompress', gzipSync, gunzipSync],
  ['zlib-deflate', 'zlib-inflate', deflateSync, inflateSync],
  ['raw-deflate', 'raw-inflate', deflateRawSync, inflateRawSync],
  ['brotli-compress', 'brotli-decompress', brotliCompressSync, brotliDecompressSync],
];

async function open(page, id) {
  test.info().annotations.push({ type: 'catalog-tool', description: id });
  await page.goto('/tools/' + id);
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
}

async function download(page) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  return readFile(await (await pending).path());
}

for (const [encoder, decoder, compress, decompress] of formats) {
  test('Compression review: ' + encoder + ' produces a compatible stream', async ({page}) => {
    await open(page, encoder);
    await page.getByLabel('Input Text', {exact:true}).fill(sample);
    const output = page.locator('pre').last();
    await expect(output).toBeVisible();
    const base64 = await output.textContent();
    expect(decompress(Buffer.from(base64, 'base64'))).toEqual(Buffer.from(sample));
    expect(await download(page)).toEqual(Buffer.from(base64));
  });

  test('Compression review: ' + decoder + ' preserves text and raw bytes', async ({page}) => {
    await page.setViewportSize({width:390, height:750});
    await open(page, decoder);
    const input = page.getByLabel('Compressed Data (Base64)', {exact:true});
    const output = page.locator('pre').last();
    await input.fill(compress(sample).toString('base64'));
    await expect.poll(() => output.textContent()).toBe(sample);
    expect(await download(page)).toEqual(Buffer.from(sample));
    // Exercise multiple output chunks in the Brotli fallback.
    const bytes = Buffer.alloc(150000, 255);
    bytes[0] = 0;
    await input.fill(compress(bytes).toString('base64'));
    await expect(page.getByText(/decompressed data is not valid UTF-8/i).first()).toBeVisible();
    await expect(page.getByRole('button', {name:'Download', exact:true})).toHaveCount(0);
    await page.getByRole('button', {name:'UTF-8 text', exact:true}).click();
    await page.getByRole('option', {name:'Raw bytes', exact:true}).click();
    expect(await download(page)).toEqual(bytes);
  });
}

const lzw = Buffer.from([255,255,0,65,0,66,1,0,1,2]).toString('base64');

test('Compression review: Brotli reads multiple input chunks and rejects truncation', async ({page}) => {
  await open(page, 'brotli-decompress');
  const bytes = randomBytes(70000);
  const encoded = brotliCompressSync(bytes);
  expect(encoded.length).toBeGreaterThan(65536);
  const input = page.getByLabel('Compressed Data (Base64)', {exact:true});
  await page.getByRole('button', {name:'UTF-8 text', exact:true}).click();
  await page.getByRole('option', {name:'Raw bytes', exact:true}).click();
  await input.fill(encoded.toString('base64'));
  expect(await download(page)).toEqual(bytes);
  await input.fill(encoded.subarray(0, -1).toString('base64'));
  await expect(page.locator('pre')).toHaveCount(0);
  await expect(page.getByText(/incomplete|unexpected end|truncated/i).first()).toBeVisible();
});

for (const [id, input, output] of [['lz-compress','ABABABA',lzw], ['lz-decompress',lzw,'ABABABA']]) {
  test('Compression review: ' + id + ' matches the KeySec LZW fixture', async ({page}) => {
    await open(page, id);
    await page.locator('textarea').fill(input);
    await expect(page.locator('pre').last()).toHaveText(output);
    expect(await download(page)).toEqual(Buffer.from(output));
  });
}
