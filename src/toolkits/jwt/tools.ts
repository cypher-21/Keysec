/**
 * JWT Toolkit - Tool definitions
 * JWT decode/encode/verify tools with RS256, ES256 support
 * JWK↔PEM conversion
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { ParseUtils } from '@/lib/parse';

// Helper: Base64URL decode
const b64urlDecode = (str: string): Uint8Array => {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
};

// Helper: UTF-8 encode
const utf8Encode = (str: string): Uint8Array => new TextEncoder().encode(str);

// Helper: Import JWK as CryptoKey
const importJWK = async (jwk: JsonWebKey, algorithm: 'RS256' | 'ES256'): Promise<CryptoKey> => {
    if (algorithm === 'RS256') {
        return crypto.subtle.importKey(
            'jwk',
            jwk,
            { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
            true,
            ['verify']
        );
    } else {
        return crypto.subtle.importKey(
            'jwk',
            jwk,
            { name: 'ECDSA', namedCurve: jwk.crv || 'P-256' },
            true,
            ['verify']
        );
    }
};

// Helper: Convert JWK to PEM format
const jwkToPem = async (jwk: JsonWebKey, isPublic: boolean): Promise<string> => {
    const isRSA = jwk.kty === 'RSA';
    const isEC = jwk.kty === 'EC';

    let cryptoKey: CryptoKey;

    if (isRSA) {
        const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
        const keyUsages: KeyUsage[] = isPublic || !jwk.d ? ['verify'] : ['sign'];
        cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, keyUsages);
    } else if (isEC) {
        const algorithm = { name: 'ECDSA', namedCurve: jwk.crv || 'P-256' };
        const keyUsages: KeyUsage[] = isPublic || !jwk.d ? ['verify'] : ['sign'];
        cryptoKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, keyUsages);
    } else {
        throw new Error(`Unsupported key type: ${jwk.kty}`);
    }

    const format = isPublic || !jwk.d ? 'spki' : 'pkcs8';
    const exported = await crypto.subtle.exportKey(format, cryptoKey);
    const b64 = btoa(String.fromCharCode(...new Uint8Array(exported)));
    const type = isPublic || !jwk.d ? 'PUBLIC KEY' : 'PRIVATE KEY';

    const lines = b64.match(/.{1,64}/g) || [];
    return `-----BEGIN ${type}-----\n${lines.join('\n')}\n-----END ${type}-----`;
};

// Helper: Convert PEM to JWK
const pemToJwk = async (pem: string): Promise<JsonWebKey> => {
    const pemLines = pem.trim().split('\n');
    const isPublic = pemLines[0].includes('PUBLIC');
    const b64 = pemLines.slice(1, -1).join('');
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    // Try RSA first, then EC
    const algorithms = [
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        { name: 'ECDSA', namedCurve: 'P-256' },
        { name: 'ECDSA', namedCurve: 'P-384' },
        { name: 'ECDSA', namedCurve: 'P-521' },
    ];

    for (const algorithm of algorithms) {
        try {
            const format = isPublic ? 'spki' : 'pkcs8';
            const keyUsages: KeyUsage[] = isPublic ? ['verify'] : ['sign'];
            const cryptoKey = await crypto.subtle.importKey(format, bytes.buffer, algorithm, true, keyUsages);
            return await crypto.subtle.exportKey('jwk', cryptoKey);
        } catch {
            continue;
        }
    }

    throw new Error('Could not parse PEM as RSA or EC key');
};

export const jwtTools: Tool[] = [
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'jwt-decode',
        name: 'JWT Decode',
        description: 'Decode a JWT into header, payload, and signature',
        category: 'jwt',
        keywords: ['jwt', 'jws', 'decode', 'token'],
        recipeCompatible: true,
        inputs: [{ name: 'text', type: 'textarea', label: 'JWT', placeholder: 'Paste JWT (header.payload.signature)...', required: true, validation: { maxLength: 10000 } }],
        execute: async (inputs) => wrapTool(() => {
            const jwt = S(inputs.text);
            const { header, payload, signature } = ParseUtils.jwtDecode(jwt);
            return JSON.stringify({ header, payload, signature }, null, 2);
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
        description: 'Bidirectional JWT decoder & encoder - edit either JWT or JSON',
        category: 'jwt',
        keywords: ['jwt', 'decode', 'encode', 'interactive', 'token', 'editor'],
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
        customComponent: 'jwt-interactive',
        recipeCompatible: false,
    },
    // ==================== JWT RS256 VERIFY ====================
    {
        primaryInput: 'jwt', inputKind: 'text',
        execution: 'worker',
        id: 'jwt-rs256-verify',
        name: 'JWT RS256 Verify',
        description: 'Verify JWT signature using RSA-SHA256 public key (JWK or PEM)',
        category: 'jwt',
        keywords: ['jwt', 'rs256', 'rsa', 'verify', 'signature', 'public', 'key'],
        recipeCompatible: false,
        inputs: [
            { name: 'jwt', type: 'textarea', label: 'JWT Token', placeholder: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...', required: true, validation: { maxLength: 50000 } },
            { name: 'publicKey', type: 'textarea', label: 'Public Key (JWK or PEM)', placeholder: 'Paste RSA public key in JWK or PEM format...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const token = S(inputs.jwt).trim();
            const keyInput = S(inputs.publicKey).trim();

            const parts = token.split('.');
            if (parts.length !== 3) throw new Error('Invalid JWT format');

            const [headerB64, payloadB64, signatureB64] = parts;
            const headerJson = JSON.parse(new TextDecoder().decode(b64urlDecode(headerB64)));

            if (headerJson.alg !== 'RS256') {
                throw new Error(`Expected RS256 algorithm, but JWT has: ${headerJson.alg}`);
            }

            // Parse key (JWK or PEM)
            let jwk: JsonWebKey;
            if (keyInput.startsWith('{')) {
                jwk = JSON.parse(keyInput);
            } else if (keyInput.includes('-----BEGIN')) {
                jwk = await pemToJwk(keyInput);
            } else {
                throw new Error('Key must be in JWK (JSON) or PEM format');
            }

            const cryptoKey = await importJWK(jwk, 'RS256');
            const signingInput = `${headerB64}.${payloadB64}`;
            const signature = b64urlDecode(signatureB64);

            const isValid = await crypto.subtle.verify(
                { name: 'RSASSA-PKCS1-v1_5' },
                cryptoKey,
                signature.buffer as ArrayBuffer,
                utf8Encode(signingInput).buffer as ArrayBuffer
            );

            const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(payloadB64)));
            const now = Math.floor(Date.now() / 1000);

            let output = isValid ? 'SIGNATURE VALID\n' : 'SIGNATURE INVALID\n';
            output += '\n';

            if (payload.exp) {
                const expired = payload.exp < now;
                output += `Expiration: ${new Date(payload.exp * 1000).toISOString()} ${expired ? 'EXPIRED' : 'Valid'}\n`;
            }
            if (payload.iat) {
                output += `Issued At: ${new Date(payload.iat * 1000).toISOString()}\n`;
            }
            if (payload.nbf) {
                const notYet = payload.nbf > now;
                output += `Not Before: ${new Date(payload.nbf * 1000).toISOString()} ${notYet ? 'Not yet valid' : 'Valid'}\n`;
            }

            output += '\nPayload:\n' + JSON.stringify(payload, null, 2);

            return output;
        }, { timeoutMs: 10000, label: 'JWT RS256 Verify' }),
    },
    // ==================== JWT ES256 VERIFY ====================
    {
        primaryInput: 'jwt', inputKind: 'text',
        execution: 'worker',
        id: 'jwt-es256-verify',
        name: 'JWT ES256 Verify',
        description: 'Verify JWT signature using ECDSA P-256 public key (JWK or PEM)',
        category: 'jwt',
        keywords: ['jwt', 'es256', 'ecdsa', 'verify', 'signature', 'public', 'key'],
        recipeCompatible: false,
        inputs: [
            { name: 'jwt', type: 'textarea', label: 'JWT Token', placeholder: 'eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...', required: true, validation: { maxLength: 50000 } },
            { name: 'publicKey', type: 'textarea', label: 'Public Key (JWK or PEM)', placeholder: 'Paste ECDSA public key in JWK or PEM format...', required: true, validation: { maxLength: 5000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const token = S(inputs.jwt).trim();
            const keyInput = S(inputs.publicKey).trim();

            const parts = token.split('.');
            if (parts.length !== 3) throw new Error('Invalid JWT format');

            const [headerB64, payloadB64, signatureB64] = parts;
            const headerJson = JSON.parse(new TextDecoder().decode(b64urlDecode(headerB64)));

            if (!['ES256', 'ES384', 'ES512'].includes(headerJson.alg)) {
                throw new Error(`Expected ES256/384/512 algorithm, but JWT has: ${headerJson.alg}`);
            }

            // Parse key (JWK or PEM)
            let jwk: JsonWebKey;
            if (keyInput.startsWith('{')) {
                jwk = JSON.parse(keyInput);
            } else if (keyInput.includes('-----BEGIN')) {
                jwk = await pemToJwk(keyInput);
            } else {
                throw new Error('Key must be in JWK (JSON) or PEM format');
            }

            // Import key
            const namedCurve = jwk.crv || 'P-256';
            const cryptoKey = await crypto.subtle.importKey(
                'jwk',
                jwk,
                { name: 'ECDSA', namedCurve },
                true,
                ['verify']
            );

            // ECDSA signature format: JWT uses raw R||S format, not DER
            const signature = b64urlDecode(signatureB64);
            const signingInput = `${headerB64}.${payloadB64}`;

            // Determine hash algorithm based on alg
            const hashAlg = headerJson.alg === 'ES384' ? 'SHA-384' : headerJson.alg === 'ES512' ? 'SHA-512' : 'SHA-256';

            const isValid = await crypto.subtle.verify(
                { name: 'ECDSA', hash: hashAlg },
                cryptoKey,
                signature.buffer as ArrayBuffer,
                utf8Encode(signingInput).buffer as ArrayBuffer
            );

            const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(payloadB64)));
            const now = Math.floor(Date.now() / 1000);

            let output = isValid ? '  SIGNATURE VALID\n' : '   SIGNATURE INVALID\n';
            output += '\n';

            if (payload.exp) {
                const expired = payload.exp < now;
                output += `Expiration: ${new Date(payload.exp * 1000).toISOString()} ${expired ? '   EXPIRED' : '  Valid'}\n`;
            }
            if (payload.iat) {
                output += `Issued At: ${new Date(payload.iat * 1000).toISOString()}\n`;
            }

            output += '\nPayload:\n' + JSON.stringify(payload, null, 2);

            return output;
        }, { timeoutMs: 10000, label: 'JWT ES256 Verify' }),
    },
    // ==================== JWK TO PEM ====================
    {
        primaryInput: 'jwk', inputKind: 'text',
        execution: 'worker',
        id: 'jwk-to-pem',
        name: 'JWK to PEM Converter',
        description: 'Convert JSON Web Key (JWK) to PEM format (RSA or EC)',
        category: 'jwt',
        keywords: ['jwk', 'pem', 'convert', 'rsa', 'ec', 'key'],
        recipeCompatible: true,
        inputs: [
            { name: 'jwk', type: 'textarea', label: 'JWK (JSON)', placeholder: '{"kty":"RSA","n":"...","e":"AQAB"}', required: true, validation: { maxLength: 20000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const jwkStr = S(inputs.jwk).trim();
            const jwk: JsonWebKey = JSON.parse(jwkStr);

            if (!jwk.kty) throw new Error('JWK must have "kty" (key type) field');

            const isPublic = !jwk.d;
            const pem = await jwkToPem(jwk, isPublic);

            let output = `JWK → PEM Conversion\n`;
            output += '\n';
            output += `Key Type: ${jwk.kty}\n`;
            output += `Key Usage: ${isPublic ? 'Public' : 'Private'}\n`;
            if (jwk.crv) output += `Curve: ${jwk.crv}\n`;
            if (jwk.alg) output += `Algorithm: ${jwk.alg}\n`;
            output += '\n' + pem;

            return output;
        }, { timeoutMs: 5000, label: 'JWK to PEM' }),
    },
    // ==================== PEM TO JWK ====================
    {
        primaryInput: 'pem', inputKind: 'text',
        execution: 'worker',
        id: 'pem-to-jwk',
        outputFormat: 'code', outputLanguage: 'json',
        name: 'PEM to JWK Converter',
        description: 'Convert PEM key to JSON Web Key (JWK) format',
        category: 'jwt',
        keywords: ['pem', 'jwk', 'convert', 'rsa', 'ec', 'key'],
        recipeCompatible: true,
        inputs: [
            { name: 'pem', type: 'textarea', label: 'PEM Key', placeholder: '-----BEGIN PUBLIC KEY-----\n...', required: true, validation: { maxLength: 20000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const pem = S(inputs.pem).trim();

            if (!pem.includes('-----BEGIN')) {
                throw new Error('Invalid PEM format. Must start with -----BEGIN');
            }

            const jwk = await pemToJwk(pem);

            let output = `PEM → JWK Conversion\n`;
            output += '\n';
            output += `Key Type: ${jwk.kty}\n`;
            output += `Key Usage: ${jwk.d ? 'Private' : 'Public'}\n`;
            if (jwk.crv) output += `Curve: ${jwk.crv}\n`;
            output += '\nJWK:\n' + JSON.stringify(jwk, null, 2);

            return output;
        }, { timeoutMs: 5000, label: 'PEM to JWK' }),
    },
];

