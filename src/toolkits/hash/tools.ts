/**
 * Hash Toolkit - Tool definitions
 * MD5, SHA family, BLAKE2, HMAC, CRC32, and hash verification
 * 
 * Migrated from lib/tools.ts hash section
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { HashFunctions } from './utils';
import { Checksum } from '@/lib/crypto/checksum';

export const hashTools: Tool[] = [
    {
        id: 'md5',
        name: 'MD5',
        description: 'Generate MD5 hash of input text',
        example: 'Paste any text to generate its MD5 hash digest.',
        category: 'hash',
        keywords: ['md5', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.md5(S(inputs.text)), { label: 'MD5 Hash' }),
    },
    {
        id: 'sha1',
        name: 'SHA-1',
        description: 'Generate SHA-1 hash of input text',
        category: 'hash',
        keywords: ['sha1', 'sha-1', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha1(S(inputs.text)), { label: 'SHA-1 Hash' }),
    },
    {
        id: 'sha224',
        name: 'SHA-224',
        description: 'Generate SHA-224 hash of input text',
        category: 'hash',
        keywords: ['sha224', 'sha-224', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha224(S(inputs.text)), { label: 'SHA-224 Hash' }),
    },
    {
        id: 'sha256',
        name: 'SHA-256',
        description: 'Generate SHA-256 hash of input text',
        category: 'hash',
        keywords: ['sha256', 'sha-256', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha256(S(inputs.text)), { label: 'SHA-256 Hash' }),
    },
    {
        id: 'sha384',
        name: 'SHA-384',
        description: 'Generate SHA-384 hash of input text',
        category: 'hash',
        keywords: ['sha384', 'sha-384', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha384(S(inputs.text)), { label: 'SHA-384 Hash' }),
    },
    {
        id: 'sha512',
        name: 'SHA-512',
        description: 'Generate SHA-512 hash of input text',
        category: 'hash',
        keywords: ['sha512', 'sha-512', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha512(S(inputs.text)), { label: 'SHA-512 Hash' }),
    },
    {
        id: 'sha3',
        name: 'SHA-3',
        description: 'Generate SHA-3 hash of input text',
        category: 'hash',
        keywords: ['sha3', 'sha-3', 'hash', 'digest', 'checksum', 'keccak'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.sha3(S(inputs.text)), { label: 'SHA-3 Hash' }),
    },
    {
        id: 'keccak-256',
        name: 'Keccak-256',
        description: 'Generate Keccak-256 hash of input text',
        category: 'hash',
        keywords: ['keccak', 'keccak-256', 'sha3', 'hash'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.keccak256(S(inputs.text)), { label: 'Keccak-256 Hash' }),
    },
    {
        id: 'shake128',
        name: 'SHAKE128',
        description: 'Extendable-output SHAKE128 hash',
        category: 'hash',
        keywords: ['shake', 'shake128', 'xof', 'hash'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
            { name: 'bits', type: 'number', label: 'Output bits', defaultValue: 256, min: 8, max: 4096 },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.shake128(S(inputs.text), N(inputs.bits, 256)), { label: 'SHAKE128 Hash' }),
    },
    {
        id: 'shake256',
        name: 'SHAKE256',
        description: 'Extendable-output SHAKE256 hash',
        category: 'hash',
        keywords: ['shake', 'shake256', 'xof', 'hash'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
            { name: 'bits', type: 'number', label: 'Output bits', defaultValue: 512, min: 8, max: 8192 },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.shake256(S(inputs.text), N(inputs.bits, 512)), { label: 'SHAKE256 Hash' }),
    },
    {
        id: 'sm3',
        name: 'SM3',
        description: 'Generate SM3 hash of input text',
        category: 'hash',
        keywords: ['sm3', 'gm/t', 'hash'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.sm3(S(inputs.text)), { label: 'SM3 Hash' }),
    },
    {
        id: 'md4',
        name: 'MD4',
        description: 'Generate MD4 hash of input text',
        category: 'hash',
        keywords: ['md4', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.md4(S(inputs.text)), { label: 'MD4 Hash' }),
    },
    {
        id: 'crc32',
        name: 'CRC32',
        description: 'Compute CRC32 checksum of input text',
        category: 'hash',
        keywords: ['crc32', 'checksum', 'hash', 'digest'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to checksum...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => Checksum.crc32(S(inputs.text)), { label: 'CRC32' }),
    },
    {
        id: 'ripemd160',
        name: 'RIPEMD-160',
        description: 'Generate RIPEMD-160 hash of input text',
        category: 'hash',
        keywords: ['ripemd', 'ripemd160', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.ripemd160(S(inputs.text)), { label: 'RIPEMD-160 Hash' }),
    },
    {
        id: 'blake2b',
        name: 'BLAKE2b',
        description: 'Generate BLAKE2b hash of input text',
        category: 'hash',
        keywords: ['blake2b', 'blake2', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.blake2b(S(inputs.text)), { label: 'BLAKE2b Hash' }),
    },
    {
        id: 'blake2s',
        name: 'BLAKE2s',
        description: 'Generate BLAKE2s hash of input text',
        category: 'hash',
        keywords: ['blake2s', 'blake2', 'hash', 'digest', 'checksum'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to hash...', required: true },
        ],
        execute: async (inputs) => wrapTool(async () => HashFunctions.blake2s(S(inputs.text)), { label: 'BLAKE2s Hash' }),
    },
    {
        id: 'hmac-md5',
        name: 'HMAC-MD5',
        description: 'Generate HMAC-MD5 message authentication code',
        category: 'hash',
        keywords: ['hmac', 'md5', 'mac', 'authentication', 'key'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Message', placeholder: 'Enter message to authenticate...', required: true },
            { name: 'key', type: 'text', label: 'Secret Key', placeholder: 'Enter secret key...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.hmacMd5(S(inputs.text), S(inputs.key)), { label: 'HMAC-MD5' }),
    },
    {
        id: 'hmac-sha256',
        name: 'HMAC-SHA256',
        description: 'Generate HMAC-SHA256 message authentication code',
        category: 'hash',
        keywords: ['hmac', 'sha256', 'mac', 'authentication', 'key'],
        heavy: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Message', placeholder: 'Enter message to authenticate...', required: true },
            { name: 'key', type: 'text', label: 'Secret Key', placeholder: 'Enter secret key...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => HashFunctions.hmacSha256(S(inputs.text), S(inputs.key)), { label: 'HMAC-SHA256' }),
    },
    {
        id: 'hash-verify',
        name: 'Hash Verify',
        description: 'Verify if text matches a given hash',
        category: 'hash',
        keywords: ['verify', 'check', 'validate', 'hash', 'compare'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to verify...', required: true },
            { name: 'hash', type: 'text', label: 'Expected Hash', placeholder: 'Enter the hash to verify against...', required: true },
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
            const isValid = HashFunctions.verifyHash(S(inputs.text), S(inputs.hash), S(inputs.algorithm));
            return isValid
                ? `✅ Hash verification PASSED\nInput matches the provided hash.`
                : `❌ Hash verification FAILED\nInput does not match the provided hash.`;
        }, { label: 'Hash Verify' }),
    },
];
