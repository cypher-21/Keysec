/**
 * Shared JWT, Base64URL, JWK, and PEM utilities.
 * All operations run strictly client-side via Web Crypto API.
 */

import CryptoJS from 'crypto-js';

const JSON_OBJECT_ERROR = 'Expected a JSON object';

export function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function utf8Encode(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

export function utf8DecodeFatal(bytes: Uint8Array, label: string): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`Invalid UTF-8 encoding in ${label}`);
  }
}

export function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary).replace(/=+$/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function decodeBase64Url(segment: string, label: string, allowEmpty = false): Uint8Array {
  if (segment === '') {
    if (allowEmpty) return new Uint8Array(0);
    throw new Error(`Empty ${label} segment`);
  }
  if (!/^[A-Za-z0-9_-]+$/.test(segment)) {
    throw new Error(`Invalid Base64URL characters in ${label}`);
  }
  if (segment.length % 4 === 1) {
    throw new Error(`Invalid Base64URL length in ${label}`);
  }
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4;
  const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error(`Invalid Base64URL encoding in ${label}`);
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function encodeBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

export function decodeBase64Strict(input: string, label: string): Uint8Array {
  const clean = input.replace(/\s+/g, '');
  if (!clean) {
    throw new Error(`Empty Base64 content in ${label}`);
  }
  if (clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) {
    throw new Error(`Invalid Base64 encoding in ${label}`);
  }
  let binary: string;
  try {
    binary = atob(clean);
  } catch {
    throw new Error(`Invalid Base64 encoding in ${label}`);
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export type SecretEncodingFormat = 'UTF-8' | 'ASCII' | 'Base64';

export function decodeSecretBytes(secret: string, format: SecretEncodingFormat = 'UTF-8'): Uint8Array {
  if (!secret) {
    throw new Error('Secret key cannot be empty');
  }
  if (format === 'UTF-8') {
    return utf8Encode(secret);
  }
  if (format === 'ASCII') {
    const bytes = new Uint8Array(secret.length);
    for (let i = 0; i < secret.length; i++) {
      const code = secret.charCodeAt(i);
      if (code > 0x7f) {
        throw new Error('ASCII secret cannot contain non-ASCII characters');
      }
      bytes[i] = code;
    }
    return bytes;
  }
  if (format === 'Base64') {
    const bytes = decodeBase64Strict(secret, 'secret key');
    if (bytes.length === 0) {
      throw new Error('Base64 secret decoded to empty bytes');
    }
    return bytes;
  }
  throw new Error(`Unsupported secret encoding format: ${String(format)}`);
}

export interface DecodedJwtParts {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  headerB64: string;
  payloadB64: string;
  signatureB64: string;
}

export function decodeJwtDetailed(token: string): DecodedJwtParts {
  const trimmed = token.trim();
  if (!trimmed) {
    throw new Error('JWT input is required');
  }
  if (/\s/.test(trimmed)) {
    throw new Error('Invalid JWT: whitespace is not allowed inside a JWT');
  }
  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT: expected 3 dot-separated parts (header.payload.signature)');
  }
  const [headerB64, payloadB64, signatureB64] = parts;

  const headerBytes = decodeBase64Url(headerB64, 'header', false);
  const payloadBytes = decodeBase64Url(payloadB64, 'payload', false);
  decodeBase64Url(signatureB64, 'signature', true);

  let headerParsed: unknown;
  try {
    headerParsed = JSON.parse(utf8DecodeFatal(headerBytes, 'header'));
  } catch (error) {
    throw new Error(`Invalid JWT header: ${(error as Error).message}`);
  }
  if (!isJsonObject(headerParsed)) {
    throw new Error(`Invalid JWT header: ${JSON_OBJECT_ERROR}`);
  }

  let payloadParsed: unknown;
  try {
    payloadParsed = JSON.parse(utf8DecodeFatal(payloadBytes, 'payload'));
  } catch (error) {
    throw new Error(`Invalid JWT payload: ${(error as Error).message}`);
  }
  if (!isJsonObject(payloadParsed)) {
    throw new Error(`Invalid JWT payload: ${JSON_OBJECT_ERROR}`);
  }

  if (headerParsed.alg === 'none' && signatureB64) throw new Error('An unsecured JWT must have an empty signature');
  return {
    header: headerParsed,
    payload: payloadParsed,
    signature: signatureB64,
    headerB64,
    payloadB64,
    signatureB64,
  };
}

export type HmacJwtAlgorithm = 'HS256' | 'HS384' | 'HS512';

const HMAC_HASH: Record<HmacJwtAlgorithm, 'SHA-256' | 'SHA-384' | 'SHA-512'> = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
};

export async function signJwtHmac(
  headerObj: Record<string, unknown>,
  payloadObj: Record<string, unknown>,
  secretBytes: Uint8Array,
  alg: HmacJwtAlgorithm = 'HS256'
): Promise<string> {
  if (secretBytes.length === 0) {
    throw new Error('Secret key cannot be empty');
  }
  const hash = HMAC_HASH[alg];
  if (!hash) {
    throw new Error(`Unsupported HMAC algorithm: ${alg}`);
  }
  const headerB64 = encodeBase64Url(utf8Encode(JSON.stringify(headerObj)));
  const payloadB64 = encodeBase64Url(utf8Encode(JSON.stringify(payloadObj)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const keyCopy = new Uint8Array(secretBytes);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyCopy.buffer,
    { name: 'HMAC', hash: { name: hash } },
    false,
    ['sign']
  );
  const inputBytes = utf8Encode(signingInput);
  const sig = new Uint8Array(
    await crypto.subtle.sign('HMAC', cryptoKey, new Uint8Array(inputBytes).buffer)
  );
  return `${signingInput}.${encodeBase64Url(sig)}`;
}

const EC_ALGORITHMS = {
  ES256: { curve: 'P-256', hash: 'SHA-256' },
  ES384: { curve: 'P-384', hash: 'SHA-384' },
  ES512: { curve: 'P-521', hash: 'SHA-512' },
} as const;

const RSA_VERIFY_ALGORITHMS = {
  RS256: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
  RS384: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-384' },
  RS512: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512' },
} as const;

function resolveRsaJwkImport(jwk: JsonWebKey, isPublic: boolean): { algorithm: RsaHashedImportParams; usages: KeyUsage[] } {
  const alg = jwk.alg;
  if (!alg || alg === 'RS256') {
    return { algorithm: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, usages: [isPublic ? 'verify' : 'sign'] };
  }
  if (alg === 'RS384') {
    return { algorithm: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-384' }, usages: [isPublic ? 'verify' : 'sign'] };
  }
  if (alg === 'RS512') {
    return { algorithm: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512' }, usages: [isPublic ? 'verify' : 'sign'] };
  }
  if (alg === 'PS256') {
    return { algorithm: { name: 'RSA-PSS', hash: 'SHA-256' }, usages: [isPublic ? 'verify' : 'sign'] };
  }
  if (alg === 'PS384') {
    return { algorithm: { name: 'RSA-PSS', hash: 'SHA-384' }, usages: [isPublic ? 'verify' : 'sign'] };
  }
  if (alg === 'PS512') {
    return { algorithm: { name: 'RSA-PSS', hash: 'SHA-512' }, usages: [isPublic ? 'verify' : 'sign'] };
  }
  if (alg === 'RSA-OAEP') {
    return { algorithm: { name: 'RSA-OAEP', hash: 'SHA-1' }, usages: [isPublic ? 'encrypt' : 'decrypt'] };
  }
  if (alg === 'RSA-OAEP-256') {
    return { algorithm: { name: 'RSA-OAEP', hash: 'SHA-256' }, usages: [isPublic ? 'encrypt' : 'decrypt'] };
  }
  if (alg === 'RSA-OAEP-384') {
    return { algorithm: { name: 'RSA-OAEP', hash: 'SHA-384' }, usages: [isPublic ? 'encrypt' : 'decrypt'] };
  }
  if (alg === 'RSA-OAEP-512') {
    return { algorithm: { name: 'RSA-OAEP', hash: 'SHA-512' }, usages: [isPublic ? 'encrypt' : 'decrypt'] };
  }
  throw new Error(`Unsupported RSA JWK algorithm: ${alg}`);
}

export async function jwkToPem(jwk: JsonWebKey, isPublic: boolean): Promise<string> {
  if (!jwk || typeof jwk !== 'object' || Array.isArray(jwk)) {
    throw new Error('JWK must be a JSON object');
  }
  if (!jwk.kty) {
    throw new Error('JWK must have a "kty" (key type) field');
  }

  let cryptoKey: CryptoKey;
  if (jwk.kty === 'RSA') {
    const { algorithm, usages } = resolveRsaJwkImport(jwk, isPublic);
    try {
      cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, usages);
    } catch (error) {
      throw new Error(`Invalid RSA JWK: ${(error as Error).message}`);
    }
  } else if (jwk.kty === 'EC') {
    const namedCurve = jwk.crv || 'P-256';
    if (!['P-256', 'P-384', 'P-521'].includes(namedCurve)) {
      throw new Error(`Unsupported EC curve: ${namedCurve} (supported: P-256, P-384, P-521)`);
    }
    if (jwk.alg && jwk.alg in EC_ALGORITHMS) {
      const expectedCurve = EC_ALGORITHMS[jwk.alg as keyof typeof EC_ALGORITHMS].curve;
      if (expectedCurve !== namedCurve) {
        throw new Error(`JWK algorithm ${jwk.alg} does not match curve ${namedCurve}`);
      }
    }
    const isEcdh = jwk.use === 'enc' || jwk.alg?.startsWith('ECDH');
    const algorithm: EcKeyImportParams = { name: isEcdh ? 'ECDH' : 'ECDSA', namedCurve };
    const usages: KeyUsage[] = isEcdh ? (isPublic ? [] : ['deriveBits']) : [isPublic ? 'verify' : 'sign'];
    try {
      cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, usages);
    } catch (error) {
      throw new Error(`Invalid EC JWK: ${(error as Error).message}`);
    }
  } else {
    throw new Error(`Unsupported key type: ${jwk.kty} (supported: RSA, EC)`);
  }

  const format = isPublic ? 'spki' : 'pkcs8';
  const exported = await crypto.subtle.exportKey(format, cryptoKey);
  const b64 = encodeBase64(new Uint8Array(exported));
  const pemType = isPublic ? 'PUBLIC KEY' : 'PRIVATE KEY';
  const lines = b64.match(/.{1,64}/g) || [];
  return `-----BEGIN ${pemType}-----\n${lines.join('\n')}\n-----END ${pemType}-----`;
}

export async function pemToJwk(pem: string): Promise<JsonWebKey> {
  const trimmed = pem.trim();
  const match = /^-----BEGIN ([A-Z0-9 ]+)-----\r?\n([\s\S]*?)\r?\n-----END \1-----$/.exec(trimmed);
  if (!match) {
    throw new Error('Invalid PEM format. Expected a single -----BEGIN ...----- / -----END ...----- block');
  }
  const pemLabel = match[1];
  const body = match[2];

  if (pemLabel === 'CERTIFICATE') {
    throw new Error('Expected a key PEM (PUBLIC KEY or PRIVATE KEY), got CERTIFICATE');
  }
  if (pemLabel === 'RSA PUBLIC KEY' || pemLabel === 'RSA PRIVATE KEY' || pemLabel === 'EC PRIVATE KEY') {
    throw new Error(`Legacy ${pemLabel} PEM format is not supported; use SPKI (PUBLIC KEY) or PKCS#8 (PRIVATE KEY)`);
  }
  if (pemLabel !== 'PUBLIC KEY' && pemLabel !== 'PRIVATE KEY') {
    throw new Error(`Unsupported PEM label: ${pemLabel} (expected PUBLIC KEY or PRIVATE KEY)`);
  }

  const isPublic = pemLabel === 'PUBLIC KEY';
  const bytes = decodeBase64Strict(body, 'PEM key');
  const format = isPublic ? 'spki' : 'pkcs8';
  const keyUsages: KeyUsage[] = isPublic ? ['verify'] : ['sign'];

  const algorithms: (RsaHashedImportParams | EcKeyImportParams)[] = [
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    { name: 'ECDSA', namedCurve: 'P-256' },
    { name: 'ECDSA', namedCurve: 'P-384' },
    { name: 'ECDSA', namedCurve: 'P-521' },
  ];

  for (const algorithm of algorithms) {
    try {
      const cryptoKey = await crypto.subtle.importKey(format, new Uint8Array(bytes).buffer, algorithm, true, keyUsages);
      const jwk = await crypto.subtle.exportKey('jwk', cryptoKey);
      // PEM carries key material. Web Crypto adds policy from our temporary import.
      delete jwk.alg;
      delete jwk.key_ops;
      delete jwk.ext;
      return jwk;
    } catch {
      continue;
    }
  }

  throw new Error('Could not parse PEM as an RSA or EC key');
}

export async function parsePublicKeyToJwk(keyInput: string): Promise<{ jwk: JsonWebKey; format: 'JWK' | 'PEM' }> {
  const trimmed = keyInput.trim();
  if (!trimmed) {
    throw new Error('Public key is required');
  }
  if (trimmed.startsWith('{')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (error) {
      throw new Error(`Invalid JWK JSON: ${(error as Error).message}`);
    }
    if (!isJsonObject(parsed)) {
      throw new Error('Public key JWK must be a JSON object');
    }
    const jwk = parsed as JsonWebKey;
    if (jwk.d) {
      throw new Error('Expected a public key, not a private key');
    }
    return { jwk, format: 'JWK' };
  }
  if (trimmed.includes('-----BEGIN')) {
    const jwk = await pemToJwk(trimmed);
    if (jwk.d) {
      throw new Error('Expected a public key, not a private key');
    }
    return { jwk, format: 'PEM' };
  }
  throw new Error('Public key must be in JWK (JSON) or PEM format');
}

export async function verifyRsaJwt(
  token: string,
  keyInput: string,
  allowedAlgs: readonly ('RS256' | 'RS384' | 'RS512')[] = ['RS256']
) {
  const decoded = decodeJwtDetailed(token);
  const alg = decoded.header.alg;
  if (typeof alg !== 'string' || !allowedAlgs.includes(alg as 'RS256' | 'RS384' | 'RS512')) {
    throw new Error(`Expected ${allowedAlgs.join('/')} algorithm, but JWT has: ${String(alg ?? 'none')}`);
  }
  const { jwk, format } = await parsePublicKeyToJwk(keyInput);
  if (jwk.kty !== 'RSA') {
    throw new Error(`Expected an RSA public key (kty: RSA), got ${String(jwk.kty ?? 'unknown')}`);
  }
  if (jwk.alg && jwk.alg !== alg) {
    throw new Error(`JWK algorithm (${jwk.alg}) does not match JWT algorithm (${alg})`);
  }
  const importAlg = RSA_VERIFY_ALGORITHMS[alg as keyof typeof RSA_VERIFY_ALGORITHMS];
  let cryptoKey: CryptoKey;
  try {
    cryptoKey = await crypto.subtle.importKey('jwk', jwk, importAlg, false, ['verify']);
  } catch (error) {
    throw new Error(`Invalid RSA public key: ${(error as Error).message}`);
  }
  const signature = decodeBase64Url(decoded.signatureB64, 'signature', true);
  const signingInput = utf8Encode(`${decoded.headerB64}.${decoded.payloadB64}`);
  const valid = signature.length > 0 && await crypto.subtle.verify(
    { name: 'RSASSA-PKCS1-v1_5' },
    cryptoKey,
    new Uint8Array(signature).buffer,
    new Uint8Array(signingInput).buffer
  );
  return { valid, alg, keyFormat: format, ...decoded };
}

export async function verifyEcJwt(
  token: string,
  keyInput: string,
  allowedAlgs: readonly ('ES256' | 'ES384' | 'ES512')[] = ['ES256', 'ES384', 'ES512']
) {
  const decoded = decodeJwtDetailed(token);
  const alg = decoded.header.alg;
  if (typeof alg !== 'string' || !allowedAlgs.includes(alg as 'ES256' | 'ES384' | 'ES512')) {
    throw new Error(`Expected ${allowedAlgs.join('/')} algorithm, but JWT has: ${String(alg ?? 'none')}`);
  }
  const spec = EC_ALGORITHMS[alg as keyof typeof EC_ALGORITHMS];
  const { jwk, format } = await parsePublicKeyToJwk(keyInput);
  if (jwk.kty !== 'EC') {
    throw new Error(`Expected an EC public key (kty: EC), got ${String(jwk.kty ?? 'unknown')}`);
  }
  if (jwk.crv && jwk.crv !== spec.curve) {
    throw new Error(`${alg} requires a ${spec.curve} EC public key, got ${jwk.crv}`);
  }
  if (jwk.alg && jwk.alg !== alg) {
    throw new Error(`JWK algorithm (${jwk.alg}) does not match JWT algorithm (${alg})`);
  }
  let cryptoKey: CryptoKey;
  try {
    cryptoKey = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: spec.curve }, false, ['verify']);
  } catch (error) {
    throw new Error(`Invalid EC public key: ${(error as Error).message}`);
  }
  const signature = decodeBase64Url(decoded.signatureB64, 'signature', true);
  const signingInput = utf8Encode(`${decoded.headerB64}.${decoded.payloadB64}`);
  const valid = signature.length > 0 && await crypto.subtle.verify(
    { name: 'ECDSA', hash: spec.hash },
    cryptoKey,
    new Uint8Array(signature).buffer,
    new Uint8Array(signingInput).buffer
  );
  return { valid, alg, curve: spec.curve, keyFormat: format, ...decoded };
}

export interface JwtVerificationResult {
  status: 'idle' | 'unverified' | 'verified' | 'invalid' | 'unsecured' | 'unsupported';
  message: string;
}

export async function verifyInteractiveJwt(
  token: string,
  keyOrSecret: string,
  secretEncoding: SecretEncodingFormat = 'UTF-8'
): Promise<JwtVerificationResult> {
  if (!token.trim()) {
    return { status: 'idle', message: 'Paste a JWT to decode and verify' };
  }
  const decoded = decodeJwtDetailed(token);
  const alg = decoded.header.alg;

  if (alg === 'none') {
    return {
      status: 'unsecured',
      message: 'Unsecured JWT (alg: none) — token has no cryptographic signature',
    };
  }
  if (typeof alg !== 'string' || !alg) {
    return {
      status: 'unsupported',
      message: 'Decoded only — header does not specify a supported signing algorithm',
    };
  }

  if (!keyOrSecret) {
    return {
      status: 'unverified',
      message: `Decoded only (${alg}) — signature NOT verified (enter ${alg.startsWith('HS') ? 'secret' : 'public key (PEM or JWK)'} to verify)`,
    };
  }

  if (alg === 'HS256' || alg === 'HS384' || alg === 'HS512') {
    const secretBytes = decodeSecretBytes(keyOrSecret, secretEncoding);
    const hash = HMAC_HASH[alg];
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      new Uint8Array(secretBytes).buffer,
      { name: 'HMAC', hash: { name: hash } },
      false,
      ['verify']
    );
    const sig = decodeBase64Url(decoded.signatureB64, 'signature', true);
    const signingInput = utf8Encode(`${decoded.headerB64}.${decoded.payloadB64}`);
    const ok = sig.length > 0 && await crypto.subtle.verify(
      'HMAC',
      cryptoKey,
      new Uint8Array(sig).buffer,
      new Uint8Array(signingInput).buffer
    );
    return ok
      ? { status: 'verified', message: `Signature verified (${alg})` }
      : { status: 'invalid', message: `Invalid signature (${alg})` };
  }

  if (alg === 'RS256' || alg === 'RS384' || alg === 'RS512') {
    const { valid } = await verifyRsaJwt(token, keyOrSecret, ['RS256', 'RS384', 'RS512']);
    return valid
      ? { status: 'verified', message: `Signature verified (${alg})` }
      : { status: 'invalid', message: `Invalid signature (${alg})` };
  }

  if (alg === 'ES256' || alg === 'ES384' || alg === 'ES512') {
    const { valid } = await verifyEcJwt(token, keyOrSecret, ['ES256', 'ES384', 'ES512']);
    return valid
      ? { status: 'verified', message: `Signature verified (${alg})` }
      : { status: 'invalid', message: `Invalid signature (${alg})` };
  }

  return {
    status: 'unsupported',
    message: `Decoded only — signature verification for "${alg}" is not supported`,
  };
}

export function extractClaimStatus(payload: Record<string, unknown>, nowSec = Math.floor(Date.now() / 1000)): Record<string, string> {
  const fields: Record<string, string> = {};
  if (typeof payload.exp === 'number' && Number.isFinite(payload.exp)) {
    const date = new Date(payload.exp * 1000);
    if (!Number.isNaN(date.getTime())) {
      const expired = payload.exp <= nowSec;
      fields.Expiration = `${date.toISOString()} (${expired ? 'EXPIRED' : 'Not expired'})`;
    }
  }
  if (typeof payload.nbf === 'number' && Number.isFinite(payload.nbf)) {
    const date = new Date(payload.nbf * 1000);
    if (!Number.isNaN(date.getTime())) {
      const notYet = payload.nbf > nowSec;
      fields['Not Before'] = `${date.toISOString()} (${notYet ? 'Not yet active' : 'Active'})`;
    }
  }
  if (typeof payload.iat === 'number' && Number.isFinite(payload.iat)) {
    const date = new Date(payload.iat * 1000);
    if (!Number.isNaN(date.getTime())) {
      fields['Issued At'] = date.toISOString();
    }
  }
  return fields;
}

const HMAC_BY_ALG = {
  HS256: CryptoJS.HmacSHA256,
  HS384: CryptoJS.HmacSHA384,
  HS512: CryptoJS.HmacSHA512,
} as const;

/**
 * Offline HMAC dictionary check: recompute the signature over the token's original
 * `header.payload` segments for each candidate secret (no network, no re-encoding tricks).
 */
export async function findHmacSecret(
  token: string,
  candidates: string[],
): Promise<{ found: string | null; tested: number; alg: string }> {
  const decoded = decodeJwtDetailed(token);
  const alg = decoded.header.alg;
  if (typeof alg !== 'string' || !(alg in HMAC_BY_ALG)) {
    throw new Error(`JWT secret dictionary check only supports HS256/HS384/HS512 tokens, got: ${String(alg ?? 'none')}`);
  }
  const hmacFn = HMAC_BY_ALG[alg as keyof typeof HMAC_BY_ALG];
  const signingInput = `${decoded.headerB64}.${decoded.payloadB64}`;
  let tested = 0;
  for (const candidate of candidates) {
    if (candidate.length === 0) continue;
    tested++;
    const signature = hmacFn(signingInput, candidate)
      .toString(CryptoJS.enc.Base64)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    if (signature === decoded.signatureB64) {
      return { found: candidate, tested, alg };
    }
  }
  return { found: null, tested, alg };
}
