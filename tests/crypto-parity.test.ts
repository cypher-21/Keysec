import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import CryptoJS from 'crypto-js';
import { ModernCiphers } from '@/toolkits/cipher/modern-ciphers';
import { HashFunctions } from '@/toolkits/hash/utils';
import { runMagicChain, detectEncoding, decodeJwtParts } from '@/lib/magic-detection';
import { executeTool } from '@/core/execution';
import { allTools } from '@/core/registry';

function tool(id: string) {
  const found = allTools.find((t) => t.id === id);
  if (!found) throw new Error(`missing tool ${id}`);
  return found;
}

async function run(id: string, inputs: Record<string, unknown>) {
  const result = await executeTool(tool(id), inputs);
  expect(result.success, result.error).toBe(true);
  return String(result.output);
}

const KEY24 = '123456789012345678901234';
const KEY16 = '0123456789abcdef';
const IV8 = '0102030405060708';

describe('Triple DES parity tools', () => {
  it('round-trips CBC and ECB with explicit IV', async () => {
    const ct = await run('triple-des-encrypt', { text: 'attack at dawn', key: KEY24, mode: 'CBC', keyFormat: 'utf8', iv: IV8, outputFormat: 'hex' });
    expect(await run('triple-des-decrypt', { text: ct, key: KEY24, mode: 'CBC', keyFormat: 'utf8', iv: IV8, inputFormat: 'hex' })).toBe('attack at dawn');
    const ctEcb = await run('triple-des-encrypt', { text: 'attack at dawn', key: KEY24, mode: 'ECB', keyFormat: 'utf8', outputFormat: 'hex' });
    expect(await run('triple-des-decrypt', { text: ctEcb, key: KEY24, mode: 'ECB', keyFormat: 'utf8', inputFormat: 'hex' })).toBe('attack at dawn');
  });

  it('rejects keys that are not 8, 16 or 24 bytes', () => {
    expect(() => ModernCiphers.tripleDesEncrypt('x', 'short', {})).toThrow('8, 16 or 24 bytes');
    expect(() => ModernCiphers.tripleDesDecrypt('00'.repeat(8), 'short', {})).toThrow('8, 16 or 24 bytes');
  });
});

describe('Rabbit parity tools', () => {
  it('round-trips with explicit IV and with auto-prepended IV', async () => {
    const ct = await run('rabbit-encrypt', { text: 'hello rabbit', key: KEY16, keyFormat: 'utf8', iv: IV8, outputFormat: 'base64' });
    expect(await run('rabbit-decrypt', { text: ct, key: KEY16, keyFormat: 'utf8', iv: IV8, inputFormat: 'base64' })).toBe('hello rabbit');
    const auto = await run('rabbit-encrypt', { text: 'hello rabbit', key: KEY16, keyFormat: 'utf8', outputFormat: 'base64' });
    expect(auto).toMatch(/^[0-9a-f]{16}:/);
    expect(await run('rabbit-decrypt', { text: auto, key: KEY16, keyFormat: 'utf8', inputFormat: 'base64' })).toBe('hello rabbit');
    // hex key form must agree with the utf8 form for the same raw bytes
    const hexKey = Buffer.from(KEY16, 'utf8').toString('hex');
    expect(await run('rabbit-decrypt', { text: ct, key: hexKey, keyFormat: 'hex', iv: IV8, inputFormat: 'base64' })).toBe('hello rabbit');
  });

  it('rejects wrong key and IV lengths', () => {
    expect(() => ModernCiphers.rabbitEncrypt('x', 'short', {})).toThrow('16 bytes');
    expect(() => ModernCiphers.rabbitEncrypt('x', KEY16, { iv: '00' })).toThrow('8 bytes');
  });
});

describe('OpenSSL enc parity tools', () => {
  it('tool output decrypts with raw CryptoJS passphrase mode and vice versa', async () => {
    const ct = await run('openssl-encrypt', { text: 'secret message', key: 'hunter2' });
    expect(Buffer.from(ct, 'base64').subarray(0, 8).toString('latin1')).toBe('Salted__');
    expect(CryptoJS.AES.decrypt(ct, 'hunter2').toString(CryptoJS.enc.Utf8)).toBe('secret message');
    const external = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse('secret message'), 'hunter2').toString();
    expect(await run('openssl-decrypt', { text: external, key: 'hunter2' })).toBe('secret message');
  });

  it('rejects non-salted input and wrong passphrases', async () => {
    const plain = CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse('not salted at all here'));
    const bad = await executeTool(tool('openssl-decrypt'), { text: plain, key: 'hunter2' });
    expect(bad.success).toBe(false);
    expect(bad.error).toContain('Salted__');
    const ct = await run('openssl-encrypt', { text: 'secret message', key: 'hunter2' });
    const wrong = await executeTool(tool('openssl-decrypt'), { text: ct, key: 'wrong-passphrase' });
    expect(wrong.success).toBe(false);
  });
});

describe('generic HMAC matches node:crypto', () => {
  const cases: Array<[string, string]> = [
    ['SHA-1', 'sha1'], ['SHA-224', 'sha224'], ['SHA-256', 'sha256'],
    ['SHA-384', 'sha384'], ['SHA-512', 'sha512'], ['MD5', 'md5'],
  ];
  for (const [algorithm, nodeName] of cases) {
    it(algorithm, async () => {
      const expected = createHmac(nodeName, 'secret').update('Hello world').digest('hex');
      expect(HashFunctions.hmac('Hello world', 'secret', algorithm)).toBe(expected);
      const hexKey = Buffer.from('secret', 'utf8').toString('hex');
      expect(HashFunctions.hmac('Hello world', hexKey, algorithm, 'hex')).toBe(expected);
      expect(await run('hmac', { text: 'Hello world', key: 'secret', algorithm, keyFormat: 'utf8' })).toBe(expected);
    });
  }
});

describe('magic chain behavior (home Magic Bar engine)', () => {
  it('unwinds nested base64 layers to the plaintext', () => {
    const once = Buffer.from('hello magic', 'utf8').toString('base64');
    const twice = Buffer.from(once, 'utf8').toString('base64');
    const result = runMagicChain(twice);
    expect(result.success).toBe(true);
    expect(result.chain.length).toBeGreaterThanOrEqual(2);
    expect(result.finalOutput).toBe('hello magic');
  });

  it('reports no chain for plain prose', () => {
    const result = runMagicChain('just some words with spaces in a sentence');
    expect(result.chain).toEqual([]);
    expect(result.finalOutput).toContain('just some words');
  });

  it('detects URL-encoded base64 as url->base64, never hex', () => {
    const input = '%61%47%56%73%62%47%38%67%59%6E%4A%76%64%47%68%6C%63%67%3D%3D';
    expect(detectEncoding(input)?.encoding).toBe('url');
    const result = runMagicChain(input);
    expect(result.chain.map((step) => step.encoding)).toEqual(['url', 'base64']);
    expect(result.finalOutput).toBe('hello brother');
  });

  it('still detects delimiter-separated hex and decodes the chain', () => {
    expect(detectEncoding('68 65 6c 6c 6f')?.encoding).toBe('hex');
    expect(runMagicChain('68,65,6c,6c,6f').finalOutput).toBe('hello');
    expect(runMagicChain('68656c6c6f').finalOutput).toBe('hello');
  });

  it('unwinds deeply nested chains beyond the default depth when given a higher cap', () => {
    let nested = 'hello magic';
    for (let i = 0; i < 8; i++) nested = Buffer.from(nested, 'utf8').toString('base64');
    const result = runMagicChain(nested, 10);
    expect(result.chain.length).toBeGreaterThanOrEqual(8);
    expect(result.finalOutput).toBe('hello magic');
  });

  it('splits a JWT into header, payload and signature parts', () => {
    const parts = decodeJwtParts('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2ln');
    expect(parts).not.toBeNull();
    expect(JSON.parse(parts!.header)).toEqual({ alg: 'HS256' });
    expect(JSON.parse(parts!.payload)).toEqual({ sub: '123' });
    expect(parts!.signature).toBe('c2ln');
    expect(decodeJwtParts('not-a-jwt')).toBeNull();
  });
});
