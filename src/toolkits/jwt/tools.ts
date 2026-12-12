/**
 * JWT Toolkit - Tool definitions
 * JWT decode/encode/verify tools with RS256, ES256/384/512 support
 * JWK↔PEM conversion
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { artifactResult, reportResult } from '@/core/presentation';
import {
    decodeJwtDetailed,
    extractClaimStatus,
    isJsonObject,
    jwkToPem,
    pemToJwk,
    verifyEcJwt,
    verifyRsaJwt,
    findHmacSecret,
} from './utils';

function buildVerifyResult(
    valid: boolean,
    alg: string,
    keyFormat: 'JWK' | 'PEM',
    keyKindLabel: string,
    payload: Record<string, unknown>
) {
    const now = Math.floor(Date.now() / 1000);
    const expired = typeof payload.exp === 'number' && Number.isFinite(payload.exp) && payload.exp <= now;
    const notYet = typeof payload.nbf === 'number' && Number.isFinite(payload.nbf) && payload.nbf > now;

    if (!valid) {
        return artifactResult(JSON.stringify({ signatureValid: false }, null, 2), 'Signature invalid', {
            Verification: 'Signature verification failed — claims are not trusted',
            Algorithm: alg,
            'Key Format': keyFormat,
        });
    }

    const title = expired
        ? 'Signature valid (expired)'
        : notYet
            ? 'Signature valid (not yet active)'
            : 'Signature valid';

    return artifactResult(
        JSON.stringify({ signatureValid: true, payload }, null, 2),
        title,
        {
            Verification: `Cryptographic signature verified with supplied ${keyKindLabel} public key`,
            Algorithm: alg,
            'Key Format': keyFormat,
            ...extractClaimStatus(payload, now),
        }
    );
}

export const jwtTools: Tool[] = [
    {
        primaryInput: 'text',
        inputKind: 'text',
        execution: 'worker',
        outputFormat: 'code',
        outputLanguage: 'json',
        id: 'jwt-decode',
        name: 'JWT Decode',
        description: 'Decode a JWT into header, payload, and signature without verifying the signature',
        category: 'jwt',
        keywords: ['jwt', 'jws', 'decode', 'token'],
        recipeCompatible: true,
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'JWT',
                placeholder: 'Paste JWT (header.payload.signature)...',
                required: true,
                validation: { maxLength: 50000 },
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const { header, payload, signature } = decodeJwtDetailed(S(inputs.text));
            const alg = typeof header.alg === 'string' && header.alg ? header.alg : 'unspecified';
            const verification = alg === 'none'
                ? 'Unsecured JWT (alg: none) — no signature'
                : 'Not verified — Base64URL decode only';
            return artifactResult(
                JSON.stringify({ header, payload, signature }, null, 2),
                'Decoded JWT (signature NOT verified)',
                {
                    Verification: verification,
                    Algorithm: alg,
                    ...extractClaimStatus(payload),
                }
            );
        }, { timeoutMs: 5000, label: 'JWT Decode' }),
    },
    {
        execution: 'worker',
        id: 'jwt-encode',
        name: 'JWT Encode (HS256)',
        description: 'Create a signed JWT using HMAC-SHA256',
        category: 'jwt',
        keywords: ['jwt', 'encode', 'hs256', 'token', 'jws'],
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
        customComponent: 'jwt-encode',
        recipeCompatible: false,
    },
    {
        execution: 'worker',
        id: 'jwt-interactive',
        name: 'JWT Interactive Editor',
        description: 'Bidirectional JWT decoder, verifier & HS256/384/512 encoder',
        category: 'jwt',
        keywords: ['jwt', 'decode', 'encode', 'verify', 'interactive', 'token', 'editor'],
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
        customComponent: 'jwt-interactive',
        recipeCompatible: false,
    },
    {
        primaryInput: 'jwt',
        inputKind: 'text',
        execution: 'worker',
        id: 'jwt-rs256-verify',
        name: 'JWT RS256 Verify',
        description: 'Verify JWT signature using RSA-SHA256 public key (JWK or PEM)',
        category: 'jwt',
        keywords: ['jwt', 'rs256', 'rsa', 'verify', 'signature', 'public', 'key'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'jwt',
                type: 'textarea',
                label: 'JWT Token',
                placeholder: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...',
                required: true,
                validation: { maxLength: 50000 },
            },
            {
                name: 'publicKey',
                type: 'textarea',
                label: 'Public Key (JWK or PEM)',
                placeholder: 'Paste RSA public key in JWK or PEM format...',
                required: true,
                validation: { maxLength: 10000 },
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const { valid, alg, keyFormat, payload } = await verifyRsaJwt(
                S(inputs.jwt),
                S(inputs.publicKey),
                ['RS256']
            );
            return buildVerifyResult(valid, alg, keyFormat, 'RSA', payload);
        }, { timeoutMs: 10000, label: 'JWT RS256 Verify' }),
    },
    {
        primaryInput: 'jwt',
        inputKind: 'text',
        execution: 'worker',
        id: 'jwt-es256-verify',
        name: 'JWT ES256 Verify',
        description: 'Verify JWT signature using ECDSA P-256/384/512 public key (JWK or PEM)',
        category: 'jwt',
        keywords: ['jwt', 'es256', 'es384', 'es512', 'ecdsa', 'verify', 'signature', 'public', 'key'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'jwt',
                type: 'textarea',
                label: 'JWT Token',
                placeholder: 'eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...',
                required: true,
                validation: { maxLength: 50000 },
            },
            {
                name: 'publicKey',
                type: 'textarea',
                label: 'Public Key (JWK or PEM)',
                placeholder: 'Paste ECDSA public key in JWK or PEM format...',
                required: true,
                validation: { maxLength: 10000 },
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const { valid, alg, keyFormat, payload } = await verifyEcJwt(
                S(inputs.jwt),
                S(inputs.publicKey),
                ['ES256', 'ES384', 'ES512']
            );
            return buildVerifyResult(valid, alg, keyFormat, 'ECDSA', payload);
        }, { timeoutMs: 10000, label: 'JWT ES256 Verify' }),
    },
    {
        primaryInput: 'jwt',
        inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'jwks-verify',
        name: 'JWT JWKS Verify',
        description: 'Verify a JWT signature against a JWKS document, selecting the key by kid (RS256/RS384/RS512 and ES256/ES384/ES512)',
        category: 'jwt',
        keywords: ['jwt', 'jwks', 'jwk', 'kid', 'verify', 'signature', 'rs256', 'es256'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'jwt',
                type: 'textarea',
                label: 'JWT Token',
                placeholder: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...',
                required: true,
                validation: { maxLength: 50000 },
            },
            {
                name: 'jwks',
                type: 'textarea',
                label: 'JWKS (JSON)',
                placeholder: '{"keys":[{"kty":"RSA","kid":"...","n":"...","e":"AQAB"}]}',
                required: true,
                validation: { maxLength: 100000 },
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const token = S(inputs.jwt);
            const decoded = decodeJwtDetailed(token);
            const alg = typeof decoded.header.alg === 'string' ? decoded.header.alg : '';
            const kid = typeof decoded.header.kid === 'string' ? decoded.header.kid : undefined;
            let parsed: unknown;
            try {
                parsed = JSON.parse(S(inputs.jwks));
            } catch {
                throw new Error('JWKS is not valid JSON');
            }
            if (!isJsonObject(parsed) || !Array.isArray(parsed.keys)) {
                throw new Error('JWKS must be a JSON object with a "keys" array');
            }
            const keys = parsed.keys.filter(isJsonObject);
            if (keys.length === 0) throw new Error('JWKS contains no keys');
            const jwk = kid ? keys.find((k) => k.kid === kid) : (keys.length === 1 ? keys[0] : undefined);
            if (!jwk) {
                const available = keys.map((k) => String(k.kid ?? '(no kid)')).join(', ');
                throw new Error(kid
                    ? `No key with kid "${kid}" in JWKS (available: ${available})`
                    : `JWT has no kid and JWKS contains ${keys.length} keys; use a token with kid or a single-key JWKS`);
            }
            // Strip private components before handing the key to WebCrypto verify helpers.
            const publicJwk = Object.fromEntries(Object.entries(jwk).filter(([name]) => !['d', 'p', 'q', 'dp', 'dq', 'qi', 'k', 'oth'].includes(name)));
            const keyJson = JSON.stringify(publicJwk);
            if (publicJwk.kty === 'RSA') {
                if (!['RS256', 'RS384', 'RS512'].includes(alg)) throw new Error(`RSA JWKS key cannot verify JWT algorithm: ${alg || 'none'}`);
                const result = await verifyRsaJwt(token, keyJson, ['RS256', 'RS384', 'RS512']);
                return buildVerifyResult(result.valid, result.alg, 'JWK', 'RSA', result.payload);
            }
            if (publicJwk.kty === 'EC') {
                if (!['ES256', 'ES384', 'ES512'].includes(alg)) throw new Error(`EC JWKS key cannot verify JWT algorithm: ${alg || 'none'}`);
                const result = await verifyEcJwt(token, keyJson, ['ES256', 'ES384', 'ES512']);
                return buildVerifyResult(result.valid, result.alg, 'JWK', 'ECDSA', result.payload);
            }
            throw new Error(`Unsupported JWKS key type (kty: ${String(publicJwk.kty ?? 'unknown')}); RSA and EC keys are supported`);
        }, { timeoutMs: 10000, label: 'JWT JWKS Verify' }),
    },
    {
        primaryInput: 'jwt',
        inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        heavy: true,
        id: 'jwt-secret-dictionary',
        name: 'JWT HMAC Secret Finder',
        description: 'Offline dictionary check for HS256/HS384/HS512 tokens: tries each wordlist secret locally (max 5,000) until the signature matches. Only use on tokens you are authorized to test.',
        category: 'jwt',
        keywords: ['jwt', 'hmac', 'secret', 'dictionary', 'crack', 'bruteforce', 'hs256'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'jwt',
                type: 'textarea',
                label: 'JWT Token',
                placeholder: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                required: true,
                validation: { maxLength: 50000 },
            },
            {
                name: 'wordlist',
                type: 'textarea',
                label: 'Wordlist (one secret per line, max 5,000)',
                placeholder: 'password\nletmein\nsupersecret',
                required: true,
                validation: { maxLength: 500000 },
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const candidates = S(inputs.wordlist).split(/\r\n|\n|\r/);
            if (candidates.length > 5000) throw new Error(`Wordlist has ${candidates.length} lines; the cap is 5,000 secrets per run`);
            const { found, tested, alg } = await findHmacSecret(S(inputs.jwt), candidates);
            return found !== null
                ? reportResult('Secret found', { Secret: found, Algorithm: alg, 'Secrets Tested': tested, Position: tested })
                : reportResult('Secret not found', { Algorithm: alg, 'Secrets Tested': tested });
        }, { timeoutMs: 30000, label: 'JWT HMAC Secret Finder' }),
    },
    {
        primaryInput: 'jwk',
        inputKind: 'text',
        execution: 'worker',
        id: 'jwk-to-pem',
        name: 'JWK to PEM Converter',
        description: 'Convert JSON Web Key (JWK) to PEM format (RSA or EC)',
        category: 'jwt',
        keywords: ['jwk', 'pem', 'convert', 'rsa', 'ec', 'key'],
        recipeCompatible: true,
        inputs: [
            {
                sensitive: true,
                name: 'jwk',
                type: 'textarea',
                label: 'JWK (JSON)',
                placeholder: '{"kty":"RSA","n":"...","e":"AQAB"}',
                required: true,
                validation: { maxLength: 20000 },
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const jwkStr = S(inputs.jwk).trim();
            let parsed: unknown;
            try {
                parsed = JSON.parse(jwkStr);
            } catch (error) {
                throw new Error(`Invalid JWK JSON: ${(error as Error).message}`);
            }
            if (!isJsonObject(parsed)) {
                throw new Error('JWK must be a JSON object');
            }
            const jwk = parsed as JsonWebKey;
            if (!jwk.kty) {
                throw new Error('JWK must have a "kty" (key type) field');
            }

            const isPublic = !jwk.d;
            const pem = await jwkToPem(jwk, isPublic);

            const fields: Record<string, string> = {
                'Key Type': jwk.kty,
                'Key Usage': isPublic ? 'Public' : 'Private',
            };
            if (jwk.crv) fields.Curve = jwk.crv;
            if (jwk.alg) fields.Algorithm = jwk.alg;

            return artifactResult(pem, 'JWK → PEM Conversion', fields);
        }, { timeoutMs: 5000, label: 'JWK to PEM' }),
    },
    {
        primaryInput: 'pem',
        inputKind: 'text',
        execution: 'worker',
        id: 'pem-to-jwk',
        outputFormat: 'code',
        outputLanguage: 'json',
        name: 'PEM to JWK Converter',
        description: 'Convert PEM key to JSON Web Key (JWK) format',
        category: 'jwt',
        keywords: ['pem', 'jwk', 'convert', 'rsa', 'ec', 'key'],
        recipeCompatible: true,
        inputs: [
            {
                sensitive: true,
                name: 'pem',
                type: 'textarea',
                label: 'PEM Key',
                placeholder: '-----BEGIN PUBLIC KEY-----\n...',
                required: true,
                validation: { maxLength: 20000 },
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const pem = S(inputs.pem).trim();
            const jwk = await pemToJwk(pem);

            const fields: Record<string, string> = {
                'Key Type': String(jwk.kty ?? 'Unknown'),
                'Key Usage': jwk.d ? 'Private' : 'Public',
            };
            if (jwk.crv) fields.Curve = jwk.crv;

            return artifactResult(JSON.stringify(jwk, null, 2), 'PEM → JWK Conversion', fields);
        }, { timeoutMs: 5000, label: 'PEM to JWK' }),
    },
];
