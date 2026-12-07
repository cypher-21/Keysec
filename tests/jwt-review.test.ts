import { describe, it, expect } from 'vitest';
import { createHmac, createPrivateKey, createPublicKey, generateKeyPairSync, sign } from 'node:crypto';
import { getToolById } from '@/core/registry';
import { executeTool } from '@/core/execution';
import { RecipeEngine } from '@/core/recipe/engine';
import type { ResultReport } from '@/core/presentation';
import { exportAsTextReport, exportToolConfig, generateShareableLink } from '@/lib/export-utils';
import { ParseUtils } from '@/lib/parse';
import {
  decodeSecretBytes,
  extractClaimStatus,
  signJwtHmac,
  verifyInteractiveJwt,
} from '@/toolkits/jwt/utils';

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
const ec521 = generateKeyPairSync('ec', {
  namedCurve: 'secp521r1',
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

function makeAsymmetricJwt(
  alg: 'RS256' | 'RS384' | 'RS512' | 'ES256' | 'ES384' | 'ES512',
  privateKeyPem: string,
  payload: Record<string, unknown>,
  headerOverride?: Record<string, unknown>
): string {
  const header = headerOverride ?? { alg, typ: 'JWT' };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${h}.${p}`;
  const hashAlg = alg.endsWith('384') ? 'sha384' : alg.endsWith('512') ? 'sha512' : 'sha256';
  const sig = sign(hashAlg, Buffer.from(signingInput), {
    key: privateKeyPem,
    dsaEncoding: 'ieee-p1363',
  }).toString('base64url');
  return `${signingInput}.${sig}`;
}

function makeHmacJwt(
  alg: 'HS256' | 'HS384' | 'HS512',
  secret: string | Buffer,
  payload: Record<string, unknown>,
  headerOverride?: Record<string, unknown>
): string {
  const header = headerOverride ?? { alg, typ: 'JWT' };
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${h}.${p}`;
  const hashAlg = alg === 'HS384' ? 'sha384' : alg === 'HS512' ? 'sha512' : 'sha256';
  const sig = createHmac(hashAlg, secret).update(signingInput).digest('base64url');
  return `${signingInput}.${sig}`;
}

describe('JWT category review', () => {
  it('jwt-decode decodes Unicode payloads and explicitly marks signature as not verified', async () => {
    const tool = getToolById('jwt-decode')!;
    const payload = { sub: 'u-1', name: 'Ω🙂नमस्ते', iat: 1700000000, exp: 4102444800 };
    const token = makeHmacJwt('HS256', 'local-secret', payload);

    const res = await executeTool(tool, { text: token });
    expect(res.success, res.error).toBe(true);
    const parsed = JSON.parse(String(res.output));
    expect(parsed.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(parsed.payload).toEqual(payload);
    expect(parsed.signature).toBe(token.split('.')[2]);

    const report = res.metadata?.report as ResultReport;
    expect(report.title).toContain('NOT verified');
    expect(report.fields.some(f => f.label === 'Verification' && String(f.value).includes('Not verified'))).toBe(true);
  });

  it('jwt-decode handles alg:none and rejects malformed segments, non-Base64URL, bad UTF-8, and non-object JSON', async () => {
    const tool = getToolById('jwt-decode')!;
    const unsecured = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"sub":"guest"}').toString('base64url')}.`;
    const unsecuredRes = await executeTool(tool, { text: unsecured });
    expect(unsecuredRes.success, unsecuredRes.error).toBe(true);
    const report = unsecuredRes.metadata?.report as ResultReport;
    expect(report.fields.some(f => String(f.value).includes('Unsecured JWT (alg: none)'))).toBe(true);

    const malformedInputs = [
      'only.two',
      'a.b.c.d',
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig with space',
      'eyJhbGciOiJIUzI1NiJ9+.eyJzdWIiOiIxIn0.sig', // non-Base64URL '+'
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0=.sig', // non-Base64URL '='
      `${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from([0x7b, 0xff, 0x7d]).toString('base64url')}.sig`, // invalid UTF-8
      `${Buffer.from('[1,2]').toString('base64url')}.${Buffer.from('{"sub":"1"}').toString('base64url')}.sig`, // array header
      `${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from('"string"').toString('base64url')}.sig`, // primitive payload
    ];

    for (const bad of malformedInputs) {
      const r = await executeTool(tool, { text: bad });
      expect(r.success, `Expected failure for: ${bad}`).toBe(false);
    }
  });

  it('jwt-rs256-verify verifies valid PEM/JWK tokens with Unicode, detects tampering, and rejects wrong keys', async () => {
    const tool = getToolById('jwt-rs256-verify')!;
    const payload = { sub: 'alice', greeting: 'Ω🙂नमस्ते', exp: 4102444800, nbf: 0, iat: 1700000000 };
    const token = makeAsymmetricJwt('RS256', rsa.privateKey, payload);
    const rsaPubJwk = JSON.stringify(createPublicKey(rsa.publicKey).export({ format: 'jwk' }));

    for (const publicKey of [rsa.publicKey, rsaPubJwk]) {
      const ok = await executeTool(tool, { jwt: token, publicKey });
      expect(ok.success, ok.error).toBe(true);
      expect(JSON.parse(String(ok.output))).toEqual({ signatureValid: true, payload });
      const report = ok.metadata?.report as ResultReport;
      expect(report.title).toBe('Signature valid');
      expect(report.fields.some(f => f.label === 'Not Before' && String(f.value).startsWith('1970-01-01T00:00:00.000Z'))).toBe(true);
    }

    // Altered signature must fail verification and withhold claims
    const parts = token.split('.');
    const flippedSig = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
    const badSig = await executeTool(tool, { jwt: `${parts[0]}.${parts[1]}.${flippedSig}`, publicKey: rsa.publicKey });
    expect(badSig.success).toBe(true);
    expect(JSON.parse(String(badSig.output))).toEqual({ signatureValid: false });
    expect((badSig.metadata?.report as ResultReport).title).toBe('Signature invalid');

    // Altered payload must fail verification
    const forgedPayload = Buffer.from(JSON.stringify({ ...payload, admin: true })).toString('base64url');
    const badPayload = await executeTool(tool, { jwt: `${parts[0]}.${forgedPayload}.${parts[2]}`, publicKey: rsa.publicKey });
    expect(badPayload.success).toBe(true);
    expect(JSON.parse(String(badPayload.output))).toEqual({ signatureValid: false });

    // Expired token
    const expiredToken = makeAsymmetricJwt('RS256', rsa.privateKey, { sub: 'alice', exp: 1000 });
    const expiredRes = await executeTool(tool, { jwt: expiredToken, publicKey: rsa.publicKey });
    expect(expiredRes.success).toBe(true);
    expect((expiredRes.metadata?.report as ResultReport).title).toBe('Signature valid (expired)');

    // Algorithm confusion / key-format / private key errors
    const hsToken = makeHmacJwt('HS256', 'secret', { sub: '1' });
    expect((await executeTool(tool, { jwt: hsToken, publicKey: rsa.publicKey })).success).toBe(false);
    expect((await executeTool(tool, { jwt: token, publicKey: ec256.publicKey })).success).toBe(false);
    expect((await executeTool(tool, { jwt: token, publicKey: rsa.privateKey })).success).toBe(false);
    expect((await executeTool(tool, { jwt: token, publicKey: JSON.stringify(createPrivateKey(rsa.privateKey).export({ format: 'jwk' })) })).success).toBe(false);
    expect((await executeTool(tool, { jwt: token, publicKey: 'not-a-key' })).success).toBe(false);
  });

  it('jwt-es256-verify verifies ES256/ES384/ES512 with PEM and JWK, rejects curve mismatches and tampering', async () => {
    const tool = getToolById('jwt-es256-verify')!;
    const cases: Array<['ES256' | 'ES384' | 'ES512', typeof ec256]> = [
      ['ES256', ec256],
      ['ES384', ec384],
      ['ES512', ec521],
    ];

    for (const [alg, kp] of cases) {
      const payload = { sub: alg, note: 'Ω🙂नमस्ते', exp: 4102444800 };
      const token = makeAsymmetricJwt(alg, kp.privateKey, payload);
      const jwk = JSON.stringify(createPublicKey(kp.publicKey).export({ format: 'jwk' }));

      for (const publicKey of [kp.publicKey, jwk]) {
        const res = await executeTool(tool, { jwt: token, publicKey });
        expect(res.success, `${alg}: ${res.error}`).toBe(true);
        expect(JSON.parse(String(res.output))).toEqual({ signatureValid: true, payload });
        expect((res.metadata?.report as ResultReport).title).toBe('Signature valid');
      }
    }

    // Tampered signature
    const esToken = makeAsymmetricJwt('ES256', ec256.privateKey, { sub: 'ec' });
    const parts = esToken.split('.');
    const badSig = `${parts[0]}.${parts[1]}.${(parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1)}`;
    const invalidRes = await executeTool(tool, { jwt: badSig, publicKey: ec256.publicKey });
    expect(invalidRes.success).toBe(true);
    expect(JSON.parse(String(invalidRes.output))).toEqual({ signatureValid: false });

    // Curve mismatch, RSA key, and private EC key must fail
    expect((await executeTool(tool, { jwt: esToken, publicKey: ec384.publicKey })).success).toBe(false);
    expect((await executeTool(tool, { jwt: esToken, publicKey: rsa.publicKey })).success).toBe(false);
    expect((await executeTool(tool, { jwt: esToken, publicKey: ec256.privateKey })).success).toBe(false);
  });

  it('jwk-to-pem and pem-to-jwk emit clean artifacts and round-trip RSA & EC keys with Node crypto', async () => {
    const jwkToPemTool = getToolById('jwk-to-pem')!;
    const pemToJwkTool = getToolById('pem-to-jwk')!;

    for (const [pubPem, privPem] of [
      [rsa.publicKey, rsa.privateKey],
      [ec256.publicKey, ec256.privateKey],
      [ec384.publicKey, ec384.privateKey],
      [ec521.publicKey, ec521.privateKey],
    ]) {
      const pubJwkRes = await executeTool(pemToJwkTool, { pem: pubPem });
      expect(pubJwkRes.success, pubJwkRes.error).toBe(true);
      const parsedPubJwk = JSON.parse(String(pubJwkRes.output));
      expect(parsedPubJwk).toMatchObject(createPublicKey(pubPem).export({ format: 'jwk' }));

      const pubPemRes = await executeTool(jwkToPemTool, { jwk: String(pubJwkRes.output) });
      expect(pubPemRes.success, pubPemRes.error).toBe(true);
      expect(String(pubPemRes.output)).toMatch(/^-----BEGIN PUBLIC KEY-----\n[\s\S]+\n-----END PUBLIC KEY-----$/);
      expect(createPublicKey(String(pubPemRes.output)).export({ type: 'spki', format: 'pem' })).toBe(
        createPublicKey(pubPem).export({ type: 'spki', format: 'pem' })
      );

      const privJwkRes = await executeTool(pemToJwkTool, { pem: privPem });
      expect(privJwkRes.success, privJwkRes.error).toBe(true);
      const parsedPrivJwk = JSON.parse(String(privJwkRes.output));
      expect(parsedPrivJwk.d).toBeDefined();

      const privPemRes = await executeTool(jwkToPemTool, { jwk: String(privJwkRes.output) });
      expect(privPemRes.success, privPemRes.error).toBe(true);
      expect(String(privPemRes.output)).toMatch(/^-----BEGIN PRIVATE KEY-----\n[\s\S]+\n-----END PRIVATE KEY-----$/);
      expect(createPrivateKey(String(privPemRes.output)).export({ type: 'pkcs8', format: 'pem' })).toBe(
        createPrivateKey(privPem).export({ type: 'pkcs8', format: 'pem' })
      );
    }

    // JWK with RS384 alg should convert cleanly
    const rs384Jwk = { ...createPublicKey(rsa.publicKey).export({ format: 'jwk' }), alg: 'RS384', use: 'sig' };
    const rs384Res = await executeTool(jwkToPemTool, { jwk: JSON.stringify(rs384Jwk) });
    expect(rs384Res.success, rs384Res.error).toBe(true);

    // Invalid PEM and JWK inputs must fail cleanly
    expect((await executeTool(pemToJwkTool, { pem: '-----BEGIN RSA PUBLIC KEY-----\nAAAA\n-----END RSA PUBLIC KEY-----' })).success).toBe(false);
    expect((await executeTool(pemToJwkTool, { pem: '-----BEGIN PUBLIC KEY-----\nAAAA' })).success).toBe(false);
    expect((await executeTool(jwkToPemTool, { jwk: JSON.stringify({ kty: 'oct', k: 'AQAB' }) })).success).toBe(false);
    expect((await executeTool(jwkToPemTool, { jwk: 'null' })).success).toBe(false);
  });

  it('recipes chain jwt-decode -> json-formatter and pem-to-jwk -> jwk-to-pem cleanly', async () => {
    const engine = RecipeEngine.getInstance();
    const token = makeHmacJwt('HS256', 'recipe-key', { sub: 'pipeline', ok: true });

    const decodeRecipe = {
      id: 'r1',
      name: 'Decode and format',
      operations: [
        { id: 'op1', toolId: 'jwt-decode', tool: getToolById('jwt-decode')!, inputs: {}, enabled: true, breakpoint: false, position: 0 },
        { id: 'op2', toolId: 'json-formatter', tool: getToolById('json-formatter')!, inputs: { indent: '2' }, enabled: true, breakpoint: false, position: 1 },
      ],
      metadata: { created: '', modified: '', version: '1' },
    };
    const decodedRun = await engine.executeRecipe(decodeRecipe, token);
    expect(decodedRun.success, decodedRun.error).toBe(true);
    expect(JSON.parse(String(decodedRun.output)).payload).toEqual({ sub: 'pipeline', ok: true });

    const keyRoundTripRecipe = {
      id: 'r2',
      name: 'PEM <-> JWK round-trip',
      operations: [
        { id: 'op1', toolId: 'pem-to-jwk', tool: getToolById('pem-to-jwk')!, inputs: {}, enabled: true, breakpoint: false, position: 0 },
        { id: 'op2', toolId: 'jwk-to-pem', tool: getToolById('jwk-to-pem')!, inputs: {}, enabled: true, breakpoint: false, position: 1 },
      ],
      metadata: { created: '', modified: '', version: '1' },
    };
    const keyRun = await engine.executeRecipe(keyRoundTripRecipe, ec256.publicKey);
    expect(keyRun.success, keyRun.error).toBe(true);
    expect(createPublicKey(String(keyRun.output)).export({ type: 'spki', format: 'pem' })).toBe(
      createPublicKey(ec256.publicKey).export({ type: 'spki', format: 'pem' })
    );
  });

  it('HMAC signing/verification helpers support UTF-8/ASCII/Base64 secrets, Unicode payloads, and RS256/ES256 verification', async () => {
    const unicodePayload = { sub: 'u', text: 'Ω🙂नमस्ते' };
    const utf8Token = await ParseUtils.jwtEncodeHS256(JSON.stringify(unicodePayload), 's3cr3t-Ω');
    expect(utf8Token).toBe(makeHmacJwt('HS256', 's3cr3t-Ω', unicodePayload));

    const base64Secret = Buffer.from([0, 1, 2, 254, 255]).toString('base64');
    const b64Bytes = decodeSecretBytes(base64Secret, 'Base64');
    const hs512Token = await signJwtHmac({ alg: 'HS512', typ: 'JWT' }, unicodePayload, b64Bytes, 'HS512');
    expect(hs512Token).toBe(makeHmacJwt('HS512', Buffer.from([0, 1, 2, 254, 255]), unicodePayload));

    expect(() => decodeSecretBytes('abcΩ', 'ASCII')).toThrow(/non-ASCII/i);
    expect(() => decodeSecretBytes('not-valid-b64!', 'Base64')).toThrow(/Invalid Base64/i);

    expect((await verifyInteractiveJwt(utf8Token, '')).status).toBe('unverified');
    expect((await verifyInteractiveJwt(utf8Token, 's3cr3t-Ω', 'UTF-8')).status).toBe('verified');
    expect((await verifyInteractiveJwt(utf8Token, 'wrong', 'UTF-8')).status).toBe('invalid');
    expect((await verifyInteractiveJwt(hs512Token, base64Secret, 'Base64')).status).toBe('verified');

    const rsToken = makeAsymmetricJwt('RS256', rsa.privateKey, { sub: 'rsa' });
    expect((await verifyInteractiveJwt(rsToken, rsa.publicKey)).status).toBe('verified');
    const esToken = makeAsymmetricJwt('ES256', ec256.privateKey, { sub: 'ec' });
    expect((await verifyInteractiveJwt(esToken, ec256.publicKey)).status).toBe('verified');

    const noneToken = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from('{"sub":"x"}').toString('base64url')}.`;
    expect((await verifyInteractiveJwt(noneToken, 'anything')).status).toBe('unsecured');
  });

  it('keeps private keys, public keys, and tokens out of share links and report inputs', async () => {
    const privJwk = JSON.stringify(createPrivateKey(rsa.privateKey).export({ format: 'jwk' }));
    const cases: Array<[string, Record<string, unknown>, string]> = [
      ['jwt-decode', { text: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzZWNyZXQtdG9rZW4ifQ.sig' }, 'secret-token'],
      ['jwt-rs256-verify', { jwt: 'a.b.c', publicKey: rsa.publicKey }, 'BEGIN PUBLIC KEY'],
      ['jwt-es256-verify', { jwt: 'a.b.c', publicKey: ec256.publicKey }, 'BEGIN PUBLIC KEY'],
      ['jwk-to-pem', { jwk: privJwk }, '"d":'],
      ['pem-to-jwk', { pem: rsa.privateKey }, 'BEGIN PRIVATE KEY'],
    ];

    for (const [toolId, inputs, secretFragment] of cases) {
      const tool = getToolById(toolId)!;
      const link = generateShareableLink({ toolId, toolName: tool.name, inputs, timestamp: 0, version: '1' });
      const exported = exportToolConfig({ toolId, toolName: tool.name, inputs, timestamp: 0, version: '1' });
      const textReport = exportAsTextReport({ tool, inputs, timestamp: 0 });
      expect(link, toolId).not.toContain(secretFragment);
      expect(exported, toolId).not.toContain(secretFragment);
      expect(JSON.parse(exported).inputs, toolId).toEqual({});
      expect(textReport, toolId).not.toContain(secretFragment);
    }
  });
});

it('verifies RSA PEM keys across the supported hashes without inventing key restrictions', async () => {
  for (const alg of ['RS384', 'RS512'] as const) {
    const token = makeAsymmetricJwt(alg, rsa.privateKey, { sub: 'example' });
    expect((await verifyInteractiveJwt(token, rsa.publicKey)).status).toBe('verified');
  }
});

it('marks a token expired at its exact expiration time', () => {
  expect(extractClaimStatus({ exp: 100 }, 100).Expiration).toContain('(EXPIRED)');
});
