import { describe, it, expect } from 'vitest';
import { generateKeyPairSync, sign as nodeSign, createPublicKey } from 'node:crypto';
import CryptoJS from 'crypto-js';
import { factorizeBigInt, wienerAttack, commonModulusAttack, hastadBroadcast, modPowBigInt, modInverseBigInt } from '@/toolkits/math/utils';
import { findHmacSecret } from '@/toolkits/jwt/utils';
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

const b64url = (text: string) => Buffer.from(text, 'utf8').toString('base64url');

describe('factorize-number', () => {
  it('factors small composites and recognizes primes', () => {
    expect(factorizeBigInt('323')).toMatchObject({ factors: ['17', '19'], complete: true });
    expect(factorizeBigInt('10007')).toMatchObject({ factors: ['10007'], complete: true });
    expect(factorizeBigInt('64').factors).toEqual(['2', '2', '2', '2', '2', '2']);
  });

  it('factors a close semiprime quickly (Fermat path)', () => {
    const n = 10007n * 10009n;
    expect(factorizeBigInt(n.toString()).factors).toEqual(['10007', '10009']);
  });

  it('rejects non-numeric and too-small inputs', () => {
    expect(() => factorizeBigInt('12a3')).toThrow();
    expect(() => factorizeBigInt('1')).toThrow();
    expect(() => factorizeBigInt('0')).toThrow();
  });

  it('tool reports factors', async () => {
    const out = await run('factorize-number', { number: '323' });
    expect(out).toContain('17');
    expect(out).toContain('19');
  });
});

describe("Wiener's attack", () => {
  it('recovers a small private exponent', () => {
    // p=313, q=283 (q < p < 2q), phi=87984, d=7 -> e=75415
    expect(wienerAttack('88579', '75415')).toEqual({ d: '7', p: '313', q: '283', phi: '87984' });
  });

  it('fails honestly on normal-sized exponents', () => {
    expect(() => wienerAttack('3233', '17')).toThrow(/Wiener attack failed/);
  });

  it('tool recovers d with the shipped defaults', async () => {
    const out = await run('wiener-attack', { n: '88579', e: '75415' });
    expect(out).toContain('313');
    expect(out).toContain('283');
  });
});

describe('common modulus attack', () => {
  it('recovers the plaintext from coprime exponents', () => {
    const c1 = modPowBigInt(65n, 17n, 3233n);
    const c2 = modPowBigInt(65n, 11n, 3233n);
    expect(commonModulusAttack('3233', '17', '11', c1.toString(), c2.toString())).toBe(65n);
  });

  it('rejects non-coprime exponents', () => {
    expect(() => commonModulusAttack('3233', '17', '34', '1', '1')).toThrow(/coprime/);
  });

  it('tool recovers plaintext with shipped defaults', async () => {
    const out = await run('common-modulus-attack', { n: '3233', e1: '17', e2: '11', c1: '2790', c2: '2811' });
    expect(out).toContain('65');
  });
});

describe('Håstad broadcast attack', () => {
  const pairs = [
    { n: '3233', c: '2962' },
    { n: '4757', c: '2733' },
    { n: '5767', c: '4884' },
  ];

  it('recovers the exact cube root plaintext', () => {
    expect(hastadBroadcast(pairs)).toBe(42n);
  });

  it('rejects inconsistent ciphertexts and non-coprime moduli', () => {
    const tampered = [{ ...pairs[0], c: '2963' }, pairs[1], pairs[2]];
    expect(() => hastadBroadcast(tampered)).toThrow(/exact root/);
    expect(() => hastadBroadcast([{ n: '3233', c: '1' }, { n: '3233', c: '2' }, pairs[2]])).toThrow(/coprime/);
    expect(() => hastadBroadcast(pairs.slice(0, 2))).toThrow(/at least 3/);
  });

  it('tool recovers plaintext with shipped defaults', async () => {
    const out = await run('hastad-attack', { n1: '3233', c1: '2962', n2: '4757', c2: '2733', n3: '5767', c3: '4884' });
    expect(out).toContain('42');
  });
});

describe('JWKS verify', () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const jwk = { ...createPublicKey(publicKey).export({ format: 'jwk' }), kid: 'test-key' };
  const jwks = JSON.stringify({ keys: [jwk] });
  const makeJwt = (kid: string | null, payload: Record<string, unknown>) => {
    const header = { alg: 'RS256', typ: 'JWT', ...(kid ? { kid } : {}) };
    const data = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
    return `${data}.${nodeSign('sha256', Buffer.from(data), { key: privateKey, padding: 1, saltLength: 32 } as never).toString('base64url')}`;
  };

  it('verifies a token whose kid matches a JWKS key', async () => {
    const token = makeJwt('test-key', { sub: '123' });
    const out = await run('jwks-verify', { jwt: token, jwks });
    expect(out).toContain('signatureValid');
    expect(out).toContain('true');
  });

  it('reports invalid signature for a tampered payload', async () => {
    const token = makeJwt('test-key', { sub: '123' });
    const [h, , sig] = token.split('.');
    const tampered = `${h}.${b64url(JSON.stringify({ sub: '999' }))}.${sig}`;
    const out = await run('jwks-verify', { jwt: tampered, jwks });
    expect(out).toContain('"signatureValid": false');
  });

  it('rejects unknown kid and malformed JWKS', async () => {
    const token = makeJwt('other-key', { sub: '123' });
    const kidResult = await executeTool(tool('jwks-verify'), { jwt: token, jwks });
    expect(kidResult.success).toBe(false);
    expect(kidResult.error).toContain('No key with kid "other-key"');
    const badJson = await executeTool(tool('jwks-verify'), { jwt: token, jwks: '{oops' });
    expect(badJson.success).toBe(false);
    const noKeys = await executeTool(tool('jwks-verify'), { jwt: token, jwks: '{"keys":[]}' });
    expect(noKeys.success).toBe(false);
  });
});

describe('JWT HMAC dictionary check', () => {
  const makeHs256 = (secret: string) => {
    const data = `${b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ sub: '123' }))}`;
    const sig = CryptoJS.HmacSHA256(data, secret).toString(CryptoJS.enc.Base64).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${data}.${sig}`;
  };

  it('finds the secret in the wordlist and counts attempts', async () => {
    const token = makeHs256('letmein');
    expect(await findHmacSecret(token, ['password', 'letmein', 'admin'])).toEqual({ found: 'letmein', tested: 2, alg: 'HS256' });
    expect(await findHmacSecret(token, ['password', 'admin'])).toMatchObject({ found: null, tested: 2 });
  });

  it('rejects non-HMAC tokens in the finder', async () => {
    const rsToken = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ sub: '1' }))}.sig`;
    await expect(findHmacSecret(rsToken, ['x'])).rejects.toThrow(/HS256\/HS384\/HS512/);
  });

  it('tool enforces the 5,000-secret cap', async () => {
    const token = makeHs256('letmein');
    const bigList = Array.from({ length: 5001 }, (_, i) => `candidate-${i}`).join('\n');
    const result = await executeTool(tool('jwt-secret-dictionary'), { jwt: token, wordlist: bigList });
    expect(result.success).toBe(false);
    expect(result.error).toContain('5,000');
  });

  it('tool reports the found secret', async () => {
    const out = await run('jwt-secret-dictionary', { jwt: makeHs256('letmein'), wordlist: 'password\nletmein\nadmin' });
    expect(out).toContain('letmein');
  });
});

// sanity: the mod inverse helper used by attack fixtures is independent of the tools
it('modInverseBigInt agrees with extended Euclid', () => {
  expect(modInverseBigInt(7n, 87984n)).toBe(75415n);
  expect(modInverseBigInt(2n, 4n)).toBeNull();
});
