import { artifactResult, reportResult } from '@/core/presentation';
/**
 * Hash Toolkit - Tool definitions
 * MD5, SHA family, BLAKE2, HMAC, CRC32, and hash verification
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { HashFunctions } from './utils';
import { Checksum } from './checksum';

export const hashTools: Tool[] = [
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'md5',
        name: 'MD5',
        description: 'Generate MD5 hash of input text',
        example: 'Paste any text to generate its MD5 hash digest.',
        category: 'hash',
        keywords: ['md5', 'hash', 'digest', 'checksum'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.md5(S(inputs.text)), { label: 'MD5 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text-or-bytes',
        execution: 'worker',
        id: 'sha256',
        name: 'SHA-256',
        description: 'Generate SHA-256 hash of input text',
        category: 'hash',
        keywords: ['sha256', 'sha-256', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            if (!(inputs.text instanceof Uint8Array)) return HashFunctions.sha256(S(inputs.text));
            const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(inputs.text));
            return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
        }, { label: 'SHA-256 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'sha1',
        name: 'SHA-1',
        description: 'Generate SHA-1 hash of input text',
        category: 'hash',
        keywords: ['sha1', 'sha-1', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha1(S(inputs.text)), { label: 'SHA-1 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'sha512',
        name: 'SHA-512',
        description: 'Generate SHA-512 hash of input text',
        category: 'hash',
        keywords: ['sha512', 'sha-512', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha512(S(inputs.text)), { label: 'SHA-512 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hash-identifier',
        name: 'Hash Identifier',
        description: 'Identify hash type from hash string',
        category: 'hash',
        keywords: ['hash', 'identify', 'detect', 'type', 'md5', 'sha', 'bcrypt', 'analyze'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Hash', placeholder: 'Paste hash to identify...', required: true, validation: { maxLength: 256 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const hash = S(inputs.text).trim();
            const len = hash.length;

            interface HashType {
                name: string;
                description: string;
            }

            const matches: HashType[] = [];

            // Check hex-only pattern
            const isHex = /^[a-fA-F0-9]+$/.test(hash);
            const isBase64 = /^[A-Za-z0-9+/=]+$/.test(hash) && hash.length % 4 === 0;

            if (isHex) {
                switch (len) {
                    case 32:
                        matches.push({ name: 'MD5', description: '128-bit (16 bytes)' });
                        matches.push({ name: 'MD4', description: '128-bit (legacy)' });
                        break;
                    case 40:
                        matches.push({ name: 'SHA-1', description: '160-bit (20 bytes)' });
                        matches.push({ name: 'RIPEMD-160', description: '160-bit' });
                        break;
                    case 56:
                        matches.push({ name: 'SHA-224', description: '224-bit (28 bytes)' });
                        break;
                    case 64:
                        matches.push({ name: 'SHA-256', description: '256-bit (32 bytes)' });
                        matches.push({ name: 'SHA3-256', description: '256-bit SHA-3' });
                        matches.push({ name: 'BLAKE2s', description: '256-bit' });
                        break;
                    case 96:
                        matches.push({ name: 'SHA-384', description: '384-bit (48 bytes)' });
                        break;
                    case 128:
                        matches.push({ name: 'SHA-512', description: '512-bit (64 bytes)' });
                        matches.push({ name: 'SHA3-512', description: '512-bit SHA-3' });
                        matches.push({ name: 'BLAKE2b', description: '512-bit' });
                        matches.push({ name: 'Whirlpool', description: '512-bit' });
                        break;
                    case 8:
                        matches.push({ name: 'CRC32', description: '32-bit checksum' });
                        break;
                }
            }

            // Bcrypt pattern
            if (/^\$2[aby]?\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash)) {
                matches.push({ name: 'bcrypt', description: 'Blowfish-based, with salt' });
            }

            // Argon2 pattern
            if (/^\$argon2(i|d|id)\$/.test(hash)) {
                matches.push({ name: 'Argon2', description: 'Modern password hash' });
            }

            // scrypt pattern
            if (/^\$scrypt\$/.test(hash) || /^\$s0\$/.test(hash)) {
                matches.push({ name: 'scrypt', description: 'Memory-hard KDF' });
            }

            // PBKDF2 pattern
            if (/^pbkdf2[:_]sha(1|256|512)\$/.test(hash)) {
                matches.push({ name: 'PBKDF2', description: 'Key derivation function' });
            }

            // Unix crypt formats
            if (/^\$1\$/.test(hash)) {
                matches.push({ name: 'MD5-crypt', description: 'Unix MD5 crypt' });
            }
            if (/^\$5\$/.test(hash)) {
                matches.push({ name: 'SHA-256-crypt', description: 'Unix SHA-256 crypt' });
            }
            if (/^\$6\$/.test(hash)) {
                matches.push({ name: 'SHA-512-crypt', description: 'Unix SHA-512 crypt' });
            }

            // NTLM (32 hex, but no specific pattern)
            if (isHex && len === 32) {
                matches.push({ name: 'NTLM', description: 'Windows NT hash' });
            }

            // MySQL old password
            if (isHex && len === 16) {
                matches.push({ name: 'MySQL (old)', description: 'Legacy MySQL hash' });
            }

            // MySQL5 / SHA1
            if (/^\*[A-F0-9]{40}$/.test(hash.toUpperCase())) {
                matches.push({ name: 'MySQL5', description: 'MySQL 5.x password' });
            }

            // Base64 encoded (might be bcrypt, JWT part, etc.)
            if (isBase64 && len >= 20 && !isHex) {
                matches.push({ name: 'Base64 encoded', description: 'Could be encoded hash' });
            }

            return reportResult('Possible hash formats', {
                ...Object.fromEntries(matches.map(match => [match.name, match.description])),
                Note: matches.length
                    ? 'These are format clues. A hash string alone does not confirm the algorithm.'
                    : 'No known format matched.',
            });
        }, { timeoutMs: 3000, label: 'Hash Identifier' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hmac-sha256',
        name: 'HMAC-SHA256',
        description: 'Generate HMAC-SHA256 message authentication code',
        category: 'hash',
        keywords: ['hmac', 'sha256', 'mac', 'authentication', 'key'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Message', placeholder: 'Enter message to authenticate...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Secret Key', placeholder: 'Enter secret key...', required: true, validation: { maxLength: 256 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.hmacSha256(S(inputs.text), S(inputs.key)), { label: 'HMAC-SHA256' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hmac-md5',
        name: 'HMAC-MD5',
        description: 'Generate HMAC-MD5 message authentication code',
        category: 'hash',
        keywords: ['hmac', 'md5', 'mac', 'authentication', 'key'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Message', placeholder: 'Enter message to authenticate...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Secret Key', placeholder: 'Enter secret key...', required: true, validation: { maxLength: 256 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.hmacMd5(S(inputs.text), S(inputs.key)), { label: 'HMAC-MD5' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hmac',
        name: 'HMAC (Any Algorithm)',
        description: 'Generate HMAC with any supported algorithm (SHA-1/224/256/384/512, MD5) and UTF-8 or hex key',
        category: 'hash',
        keywords: ['hmac', 'mac', 'authentication', 'key', 'sha1', 'sha224', 'sha256', 'sha384', 'sha512', 'md5'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Message', placeholder: 'Enter message...', required: true, validation: { maxLength: 500000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Secret Key', placeholder: 'Enter secret key...', required: true, validation: { maxLength: 1024 } },
            {
                name: 'algorithm', type: 'select', label: 'Algorithm', defaultValue: 'SHA-256', options: [
                    { label: 'SHA-1', value: 'SHA-1' },
                    { label: 'SHA-224', value: 'SHA-224' },
                    { label: 'SHA-256', value: 'SHA-256' },
                    { label: 'SHA-384', value: 'SHA-384' },
                    { label: 'SHA-512', value: 'SHA-512' },
                    { label: 'MD5', value: 'MD5' },
                ]
            },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.hmac(S(inputs.text), S(inputs.key), S(inputs.algorithm, 'SHA-256'), S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8'), { label: 'HMAC' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hash-verify',
        name: 'Hash Verify',
        description: 'Verify if text matches a given hash',
        category: 'hash',
        keywords: ['verify', 'check', 'validate', 'hash', 'compare'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to verify...', required: true, validation: { maxLength: 100000 } },
            { name: 'hash', type: 'text', label: 'Expected Hash', placeholder: 'Enter the hash to verify against...', required: true, validation: { maxLength: 256 } },
            {
                name: 'algorithm',
                type: 'select',
                label: 'Hash Algorithm',
                defaultValue: 'sha256',
                options: [
                    { label: 'MD5', value: 'md5' },
                    { label: 'SHA-1', value: 'sha1' },
                    { label: 'SHA-256', value: 'sha256' },
                    { label: 'SHA-512', value: 'sha512' },
                ],
                required: true,
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const algorithm = S(inputs.algorithm, 'sha256');
            const expected = S(inputs.hash).trim();
            const lengths: Record<string, number> = { md5: 32, sha1: 40, sha256: 64, sha512: 128 };
            const length = lengths[algorithm];
            if (!length || expected.length !== length || !/^[a-f0-9]+$/i.test(expected)) {
                throw new Error(`Enter a ${length ?? 'valid'}-character hexadecimal digest for the selected algorithm`);
            }
            const valid = HashFunctions.verifyHash(S(inputs.text), expected, algorithm);
            return artifactResult(valid ? 'VALID' : 'INVALID', valid ? 'Hash matches' : 'Hash does not match', {
                Algorithm: algorithm.toUpperCase(),
            });
        }, { label: 'Hash Verify' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'crc32',
        name: 'CRC32',
        description: 'Compute CRC32 checksum of input text',
        category: 'hash',
        keywords: ['crc32', 'checksum', 'hash', 'digest'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to checksum...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => Checksum.crc32(S(inputs.text)), { label: 'CRC32' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'ntlm-hash',
        manualByDefault: true,
        name: 'NTLM Hash Calculator',
        description: 'Generate NTLM (NT Hash) from password - used in Windows authentication',
        category: 'hash',
        keywords: ['ntlm', 'nt', 'hash', 'windows', 'password', 'active', 'directory', 'pentest'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'text', sensitive: true, label: 'Password', placeholder: 'Enter password to hash...', required: true, validation: { maxLength: 1000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const password = S(inputs.text);

            // Convert password to UTF-16LE (little-endian Unicode)
            const utf16le = new Uint8Array(password.length * 2);
            for (let i = 0; i < password.length; i++) {
                const code = password.charCodeAt(i);
                utf16le[i * 2] = code & 0xFF;
                utf16le[i * 2 + 1] = (code >> 8) & 0xFF;
            }

            // Hash the original UTF-16LE bytes
            const md4Hash = await HashFunctions.md4(utf16le);

            return md4Hash.toUpperCase();
        }, { label: 'NTLM Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'sha3',
        name: 'SHA3-512',
        description: 'Generate standardized FIPS 202 SHA3-512 (not Keccak)',
        category: 'hash',
        keywords: ['sha3', 'sha-3', 'hash', 'digest', 'checksum', 'keccak'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha3(S(inputs.text)), { label: 'SHA-3 Hash' }),
    },

    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'sha3-256', name: 'SHA3-256', description: 'Generate standardized FIPS 202 SHA3-256 (not Keccak)',
        category: 'hash', keywords: ['sha3', 'sha3-256', 'hash'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', required: true, validation: { maxLength: 100000 } }],
        execute: async inputs => wrapTool(() => HashFunctions.sha3(S(inputs.text), 256), { label: 'SHA3-256' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'keccak-256',
        name: 'Keccak-256',
        description: 'Generate Keccak-256 hash of input text',
        category: 'hash',
        keywords: ['keccak', 'keccak-256', 'sha3', 'hash'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.keccak256(S(inputs.text)), { label: 'Keccak-256 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'ripemd160',
        name: 'RIPEMD-160',
        description: 'Generate RIPEMD-160 hash of input text',
        category: 'hash',
        keywords: ['ripemd', 'ripemd160', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.ripemd160(S(inputs.text)), { label: 'RIPEMD-160 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'blake2b',
        name: 'BLAKE2b',
        description: 'Generate BLAKE2b hash of input text',
        category: 'hash',
        keywords: ['blake2b', 'blake2', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.blake2b(S(inputs.text)), { label: 'BLAKE2b Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'blake2s',
        name: 'BLAKE2s',
        description: 'Generate BLAKE2s hash of input text',
        category: 'hash',
        keywords: ['blake2s', 'blake2', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.blake2s(S(inputs.text)), { label: 'BLAKE2s Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'sha224',
        name: 'SHA-224',
        description: 'Generate SHA-224 hash of input text',
        category: 'hash',
        keywords: ['sha224', 'sha-224', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha224(S(inputs.text)), { label: 'SHA-224 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'sha384',
        name: 'SHA-384',
        description: 'Generate SHA-384 hash of input text',
        category: 'hash',
        keywords: ['sha384', 'sha-384', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha384(S(inputs.text)), { label: 'SHA-384 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'sm3',
        name: 'SM3',
        description: 'Generate SM3 hash of input text',
        category: 'hash',
        keywords: ['sm3', 'gm/t', 'hash'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.sm3(S(inputs.text)), { label: 'SM3 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'md4',
        name: 'MD4',
        description: 'Generate MD4 hash of input text',
        category: 'hash',
        keywords: ['md4', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.md4(S(inputs.text)), { label: 'MD4 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'shake128',
        name: 'SHAKE128',
        description: 'Extendable-output SHAKE128 hash',
        category: 'hash',
        keywords: ['shake', 'shake128', 'xof', 'hash'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
            { name: 'bits', type: 'number', step: 8, label: 'Output bits (multiple of 8)', defaultValue: 256, min: 8, max: 4096, validation: { min: 8, max: 4096 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.shake128(S(inputs.text), N(inputs.bits, 256)), { label: 'SHAKE128 Hash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'shake256',
        name: 'SHAKE256',
        description: 'Extendable-output SHAKE256 hash',
        category: 'hash',
        keywords: ['shake', 'shake256', 'xof', 'hash'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
            { name: 'bits', type: 'number', step: 8, label: 'Output bits (multiple of 8)', defaultValue: 512, min: 8, max: 8192, validation: { min: 8, max: 8192 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.shake256(S(inputs.text), N(inputs.bits, 512)), { label: 'SHAKE256 Hash' }),
    },
    // ==================== ADLER-32 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'adler32',
        name: 'Adler-32',
        description: 'Compute Adler-32 checksum of input text (faster than CRC32)',
        category: 'hash',
        keywords: ['adler', 'adler-32', 'checksum', 'hash'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to checksum...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.adler32(S(inputs.text)), { label: 'Adler-32' }),
    },
    // ==================== CRC16 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'crc16',
        name: 'CRC16',
        description: 'Compute CRC16 checksum of input text (CCITT polynomial)',
        category: 'hash',
        keywords: ['crc16', 'crc-16', 'checksum', 'hash'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to checksum...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.crc16(S(inputs.text)), { label: 'CRC16' }),
    },
    // ==================== BLAKE3 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'blake3',
        name: 'BLAKE3',
        description: 'Generate BLAKE3 hash - fast, secure, modern cryptographic hash',
        category: 'hash',
        keywords: ['blake3', 'blake', 'hash', 'modern', 'fast'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
            { name: 'bits', type: 'number', step: 8, label: 'Output bits (multiple of 8)', defaultValue: 256, min: 32, max: 512, validation: { required: true, type: 'number', min: 32, max: 512 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.blake3(S(inputs.text), N(inputs.bits, 256)), { label: 'BLAKE3 Hash' }),
    },
    // ==================== WHIRLPOOL ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'whirlpool',
        name: 'Whirlpool',
        description: 'Generate Whirlpool hash - 512-bit AES-based cryptographic hash',
        category: 'hash',
        keywords: ['whirlpool', 'hash', 'aes', '512-bit'],
        recipeCompatible: true,
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.whirlpool(S(inputs.text)), { label: 'Whirlpool Hash' }),
    },
    // ==================== XXHASH32 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xxhash32',
        name: 'xxHash32',
        description: 'Generate xxHash32 - extremely fast 32-bit non-cryptographic hash',
        category: 'hash',
        keywords: ['xxhash', 'xxhash32', 'hash', 'fast', 'checksum'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
            { name: 'seed', type: 'number', label: 'Seed', defaultValue: 0, min: 0, max: 4294967295, validation: { required: true, type: 'number', min: 0, max: 4294967295 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.xxhash32(S(inputs.text), N(inputs.seed, 0)), { label: 'xxHash32' }),
    },
    // ==================== XXHASH64 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xxhash64',
        name: 'xxHash64',
        description: 'Generate xxHash64 - extremely fast 64-bit non-cryptographic hash',
        category: 'hash',
        keywords: ['xxhash', 'xxhash64', 'hash', 'fast', 'checksum'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.xxhash64(S(inputs.text)), { label: 'xxHash64' }),
    },
    // ==================== XXHASH128 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xxhash128',
        name: 'xxHash128',
        description: 'Generate xxHash128 - extremely fast 128-bit non-cryptographic hash',
        category: 'hash',
        keywords: ['xxhash', 'xxhash128', 'hash', 'fast', 'checksum'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.xxhash128(S(inputs.text)), { label: 'xxHash128' }),
    },
];
