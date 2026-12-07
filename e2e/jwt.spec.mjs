import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import {
  createHmac,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign,
} from 'node:crypto';

const rsa = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
const ec256 = generateKeyPairSync('ec', {
  namedCurve: 'prime256v1',
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
const ec384 = generateKeyPairSync('ec', {
  namedCurve: 'secp384r1',
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

function makeAsymmetricJwt(alg, privateKeyPem, payload) {
  const h = Buffer.from(JSON.stringify({ alg, typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${h}.${p}`;
  const hashAlg = alg.endsWith('384') ? 'sha384' : 'sha256';
  const sig = sign(hashAlg, Buffer.from(signingInput), {
    key: privateKeyPem,
    dsaEncoding: 'ieee-p1363',
  }).toString('base64url');
  return `${signingInput}.${sig}`;
}

function makeHmacJwt(alg, secret, payload) {
  const h = Buffer.from(JSON.stringify({ alg, typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${h}.${p}`;
  const sig = createHmac(alg === 'HS512' ? 'sha512' : 'sha256', secret)
    .update(signingInput)
    .digest('base64url');
  return `${signingInput}.${sig}`;
}

async function open(page, id) {
  test.info().annotations.push({ type: 'catalog-tool', description: id });
  await page.goto('/tools/' + id);
  await page.waitForFunction(() => document.documentElement.matches('.dark,.light'));
}

async function downloadText(page) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  return readFile(await (await pending).path(), 'utf8');
}

test('JWT review: jwt-decode clarifies unverified decoding, preserves Unicode JSON, and recovers from errors', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, 'jwt-decode');

  const payload = { sub: 'u-42', name: 'Ω🙂नमस्ते', exp: 4102444800 };
  const token = makeHmacJwt('HS256', 'browser-secret', payload);
  const input = page.getByLabel('JWT', { exact: true });
  await input.fill(token);

  await expect(page.getByRole('heading', { name: /Decoded JWT \(signature NOT verified\)/ })).toBeVisible();
  await expect(page.locator('dl')).toContainText('Not verified');

  const outputText = await page.locator('pre').last().textContent();
  expect(JSON.parse(outputText)).toEqual({
    header: { alg: 'HS256', typ: 'JWT' },
    payload,
    signature: token.split('.')[2],
  });

  await page.getByRole('button', { name: 'Copy', exact: true }).last().click();
  await expect.poll(() => page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n'))).toBe(outputText);
  expect(await downloadText(page)).toBe(outputText);

  // Malformed token must clear stale output and hide Download
  await input.fill('invalid.jwt');
  await expect(page.getByText(/expected 3 dot-separated parts/i).first()).toBeVisible();
  await expect(page.locator('pre')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download', exact: true })).toHaveCount(0);

  // Recovery works
  await input.fill(token);
  await expect(page.getByRole('heading', { name: /Decoded JWT \(signature NOT verified\)/ })).toBeVisible();
});

test('JWT review: jwt-encode handles Unicode payloads, Base64/ASCII secrets, and narrow mobile layouts', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'jwt-encode');

  const payloadBox = page.getByLabel('JWT Payload JSON', { exact: true });
  const secretBox = page.getByLabel('Signing Secret', { exact: true });
  const copyBtn = page.getByRole('button', { name: 'Copy encoded JWT', exact: true });

  await payloadBox.fill('{"sub":"Ω🙂नमस्ते"}');
  await expect(page.getByText(/preview is UNSIGNED/i)).toBeVisible();
  await expect(page.getByText(/\.\[signature-requires-secret\]/)).toBeVisible();
  await expect(copyBtn).toBeDisabled();

  // Base64 secret encoding
  const rawKey = Buffer.from([10, 20, 30, 250, 255]);
  await page.locator('#jwt-encode-format').selectOption('Base64');
  await secretBox.fill(rawKey.toString('base64'));
  const tokenNode = page.getByText(/^ey[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  await expect(tokenNode).toBeVisible();
  const signed = (await tokenNode.textContent()).trim();
  const [h, p, s] = signed.split('.');
  expect(s).toBe(createHmac('sha256', rawKey).update(`${h}.${p}`).digest('base64url'));
  await expect(copyBtn).toBeEnabled();

  // ASCII rejects non-ASCII
  await page.locator('#jwt-encode-format').selectOption('ASCII');
  await secretBox.fill('non-ascii-Ω');
  await expect(page.getByText(/Invalid Secret \(ASCII\)/i)).toBeVisible();
  await expect(tokenNode).toHaveCount(0);

  // Clear All stays reachable on mobile
  const clearAll = page.getByRole('button', { name: 'Clear All', exact: true }).locator('visible=true');
  await clearAll.scrollIntoViewIfNeeded();
  await expect(clearAll).toBeInViewport();
  await clearAll.click();
  await expect(payloadBox).toHaveValue('');
});

test('JWT review: jwt-interactive verifies HS256 and RS256 signatures separately from decoding', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'jwt-interactive');

  const tokenBox = page.getByLabel('Encoded JWT Token', { exact: true });
  const secretBox = page.getByLabel('Secret or Public Key', { exact: true });
  const payloadBox = page.getByLabel('JWT Payload JSON', { exact: true });

  const hsToken = makeHmacJwt('HS256', 'interactive-secret', { sub: 'user-1', name: 'Ω' });
  await tokenBox.fill(hsToken);
  await expect(payloadBox).toHaveValue(/"name": "Ω"/);
  await expect(page.getByText(/signature NOT verified/i)).toBeVisible();

  await secretBox.fill('wrong-secret');
  await expect(page.getByText('Invalid signature (HS256)')).toBeVisible();
  await expect(tokenBox).toHaveValue(hsToken);

  await secretBox.fill('interactive-secret');
  await expect(page.getByText('Signature verified (HS256)')).toBeVisible();
  await expect(tokenBox).toHaveValue(hsToken);

  // RS256 verification inside Interactive Editor
  const rsToken = makeAsymmetricJwt('RS256', rsa.privateKey, { sub: 'rsa-user' });
  await tokenBox.fill(rsToken);
  await secretBox.fill(rsa.publicKey);
  await expect(page.getByText('Signature verified (RS256)')).toBeVisible();
  await tokenBox.fill(makeAsymmetricJwt('RS384', rsa.privateKey, { sub: 'rsa-user' }));
  await expect(page.getByText('Signature verified (RS384)')).toBeVisible();
  await payloadBox.fill('{');
  await expect(tokenBox).toHaveValue('');
  await expect(page.getByText('Signature verified (RS384)')).toHaveCount(0);

  // CLEAR button on Encoded JWT panel clears decoded JSON too
  await page.getByRole('button', { name: 'CLEAR', exact: true }).first().click();
  await expect(tokenBox).toHaveValue('');
  await expect(payloadBox).toHaveValue('');
});

test('JWT review: jwt-rs256-verify validates signatures, rejects tampering & private keys, and excludes secrets from Share/Export', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, 'jwt-rs256-verify');

  const payload = { sub: 'rs256-user', msg: 'Ω🙂नमस्ते', exp: 4102444800 };
  const token = makeAsymmetricJwt('RS256', rsa.privateKey, payload);
  const jwtBox = page.getByLabel('JWT Token', { exact: true });
  const keyBox = page.getByLabel('Public Key (JWK or PEM)', { exact: true });

  await jwtBox.fill(token);
  await keyBox.fill(rsa.publicKey);
  await expect(page.getByRole('heading', { name: 'Signature valid', exact: true })).toBeVisible();
  expect(await downloadText(page)).toContain('"msg": "Ω🙂नमस्ते"');

  // Share link and JSON export must exclude token and key
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  const shareLink = await page.evaluate(() => navigator.clipboard.readText());
  const fragment = new URLSearchParams(new URL(shareLink).hash.slice(1)).get('config');
  const decodedShare = JSON.parse(Buffer.from(fragment, 'base64url').toString('utf8'));
  expect(decodedShare.inputs).toEqual({});

  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const jsonDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'JSON', exact: true }).click();
  const exportedJson = JSON.parse(await readFile(await (await jsonDownload).path(), 'utf8'));
  expect(exportedJson.inputs).toEqual({});

  // Altered signature fails and withholds payload
  const parts = token.split('.');
  const badSig = `${parts[0]}.${parts[1]}.${(parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1)}`;
  await jwtBox.fill(badSig);
  await expect(page.getByRole('heading', { name: 'Signature invalid', exact: true })).toBeVisible();
  await expect.poll(async () => JSON.parse(await page.locator('pre').last().textContent())).toEqual({ signatureValid: false });

  // Private key passed to verify fails with explicit error
  await jwtBox.fill(token);
  await keyBox.fill(rsa.privateKey);
  await expect(page.getByText(/Expected a public key, not a private key/i).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download', exact: true })).toHaveCount(0);
});

test('JWT review: jwt-es256-verify validates ES256 and ES384 with PEM/JWK and rejects curve mismatch', async ({ page }) => {
  await open(page, 'jwt-es256-verify');

  const es256Token = makeAsymmetricJwt('ES256', ec256.privateKey, { sub: 'ec256', ok: 'Ω' });
  const es384Token = makeAsymmetricJwt('ES384', ec384.privateKey, { sub: 'ec384' });
  const ec256Jwk = JSON.stringify(createPublicKey(ec256.publicKey).export({ format: 'jwk' }));

  const jwtBox = page.getByLabel('JWT Token', { exact: true });
  const keyBox = page.getByLabel('Public Key (JWK or PEM)', { exact: true });

  await jwtBox.fill(es256Token);
  await keyBox.fill(ec256Jwk);
  await expect(page.getByRole('heading', { name: 'Signature valid', exact: true })).toBeVisible();
  expect(await downloadText(page)).toContain('"ok": "Ω"');

  await jwtBox.fill(es384Token);
  await keyBox.fill(ec384.publicKey);
  await expect(page.getByRole('heading', { name: 'Signature valid', exact: true })).toBeVisible();

  // Curve mismatch (ES256 token + P-384 key)
  await jwtBox.fill(es256Token);
  await expect(page.getByText(/ES256 requires a P-256 EC public key, got P-384/i).first()).toBeVisible();
});

test('JWT review: jwk-to-pem and pem-to-jwk download pure usable keys and keep private inputs out of Share links', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const privJwk = JSON.stringify(createPrivateKey(rsa.privateKey).export({ format: 'jwk' }));

  await open(page, 'jwk-to-pem');
  await page.getByLabel('JWK (JSON)', { exact: true }).fill(privJwk);
  await expect(page.getByRole('heading', { name: 'JWK → PEM Conversion' })).toBeVisible();
  const downloadedPem = await downloadText(page);
  expect(downloadedPem).toMatch(/^-----BEGIN PRIVATE KEY-----\n[\s\S]+\n-----END PRIVATE KEY-----$/);
  expect(createPrivateKey(downloadedPem).export({ type: 'pkcs8', format: 'pem' })).toBe(
    createPrivateKey(rsa.privateKey).export({ type: 'pkcs8', format: 'pem' })
  );

  // Share link must exclude private JWK
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  const shareLink = await page.evaluate(() => navigator.clipboard.readText());
  const fragment = new URLSearchParams(new URL(shareLink).hash.slice(1)).get('config');
  expect(Buffer.from(fragment, 'base64url').toString('utf8')).not.toContain('"d"');

  // Convert PEM back to JWK and verify pure JSON download
  await open(page, 'pem-to-jwk');
  await page.getByLabel('PEM Key', { exact: true }).fill(ec256.publicKey);
  await expect(page.getByRole('heading', { name: 'PEM → JWK Conversion' })).toBeVisible();
  const downloadedJwk = await downloadText(page);
  expect(JSON.parse(downloadedJwk)).toMatchObject(createPublicKey(ec256.publicKey).export({ format: 'jwk' }));
});

test('JWT review: shared PEM <-> JWK round-trip recipe runs in browser', async ({ page }) => {
  const recipe = {
    schemaVersion: 1,
    name: 'PEM to JWK to PEM round-trip',
    operations: [{ toolId: 'pem-to-jwk' }, { toolId: 'jwk-to-pem' }],
  };
  await page.goto('/recipes#r=' + Buffer.from(JSON.stringify(recipe)).toString('base64url'));
  const toggle = page.getByRole('switch', { name: 'Automatically run recipe' }).locator('visible=true');
  if ((await toggle.getAttribute('aria-checked')) === 'false') await toggle.click();
  await page.getByPlaceholder(/Enter your input/).locator('visible=true').fill(ec256.publicKey);
  const output = page.locator('textarea[readonly]:visible');
  await expect(output).toHaveValue(/^-----BEGIN PUBLIC KEY-----\n/);
  const pem = await output.inputValue();
  expect(createPublicKey(pem).export({ type: 'spki', format: 'pem' })).toBe(
    createPublicKey(ec256.publicKey).export({ type: 'spki', format: 'pem' })
  );
});
