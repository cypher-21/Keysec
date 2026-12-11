/**
 * Password Hashing Toolkit - Tool definitions
 * bcrypt, PBKDF2, Argon2, scrypt password hashing
 * 
 * Migrated from lib/tools.ts passwordHashingTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { PasswordHash } from './utils';

export const passwordHashingTools: Tool[] = [
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'bcrypt-hash',
        name: 'bcrypt Hash',
        description: 'Hash passwords with bcrypt (industry standard)',
        category: 'password-hashing',
        keywords: ['bcrypt', 'password', 'hash', 'secure', 'salt'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'text', sensitive: true, label: 'Password', placeholder: 'Enter password to hash...', required: true, validation: { maxLength: 1000 } },
            { name: 'rounds', type: 'number', label: 'Cost Factor (rounds)', defaultValue: 10, min: 4, max: 15, required: true, validation: { required: true, type: 'number', min: 4, max: 15 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await PasswordHash.bcryptHash(S(inputs.text), N(inputs.rounds, 10));
        }, { label: 'bcrypt Hash' }),
    },
    {
        primaryInput: 'password', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'bcrypt-verify',
        name: 'bcrypt Verify',
        description: 'Verify password against bcrypt hash',
        category: 'password-hashing',
        keywords: ['bcrypt', 'password', 'verify', 'check', 'compare'],
        inputs: [
            { sensitive: true, name: 'password', type: 'text', label: 'Password', placeholder: 'Enter password...', required: true, validation: { maxLength: 1000 } },
            { name: 'hash', type: 'textarea', label: 'bcrypt Hash', placeholder: 'Enter bcrypt hash...', required: true, validation: { maxLength: 200 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const isValid = await PasswordHash.bcryptVerify(S(inputs.password), S(inputs.hash));
            return isValid ? 'VALID' : 'INVALID';
        }, { label: 'bcrypt Verify' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'pbkdf2',
        name: 'PBKDF2',
        description: 'Password-Based Key Derivation Function 2',
        category: 'password-hashing',
        keywords: ['pbkdf2', 'password', 'key', 'derivation', 'kdf'],
        inputs: [
            { name: 'text', type: 'text', sensitive: true, label: 'Password', placeholder: 'Enter password...', required: true, validation: { maxLength: 1000 } },
            { name: 'salt', type: 'text', label: 'Salt', placeholder: 'Enter salt or leave blank for random', validation: { maxLength: 100 } },
            { name: 'iterations', type: 'number', label: 'Iterations', defaultValue: 600000, min: 1000, max: 1000000, validation: { required: true, type: 'number', min: 1000, max: 1000000 } },
            { name: 'keyLength', type: 'number', label: 'Key Length (bytes)', defaultValue: 32, min: 16, max: 128, validation: { required: true, type: 'number', min: 16, max: 128 } },
            {
                name: 'algorithm', type: 'select', label: 'Hash Algorithm', defaultValue: 'SHA-256', options: [
                    { label: 'SHA-1', value: 'SHA-1' },
                    { label: 'SHA-256', value: 'SHA-256' },
                    { label: 'SHA-384', value: 'SHA-384' },
                    { label: 'SHA-512', value: 'SHA-512' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const salt = S(inputs.salt, '') || PasswordHash.generateSalt(16);
            const iterations = N(inputs.iterations, 600000);
            const keyLength = N(inputs.keyLength, 32);
            const algorithm = S(inputs.algorithm, 'SHA-256') as 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
            const key = await PasswordHash.pbkdf2(S(inputs.text), salt, iterations, keyLength, algorithm);
            return JSON.stringify({ algorithm: 'PBKDF2', hash: algorithm, salt, saltEncoding: 'utf8', iterations, keyLength, derivedKey: key, encoding: 'hex', phc: PasswordHash.pbkdf2Phc(salt, iterations, keyLength, algorithm, key) }, null, 2);
        }, { label: 'PBKDF2' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'argon2',
        name: 'Argon2id',
        description: 'Argon2 password hashing (winner of Password Hashing Competition)',
        category: 'password-hashing',
        keywords: ['argon2', 'password', 'hash', 'secure', 'phc'],
        inputs: [
            { name: 'text', type: 'text', sensitive: true, label: 'Password', placeholder: 'Enter password to hash...', required: true, validation: { maxLength: 1000 } },
            { name: 'salt', type: 'text', label: 'Salt', placeholder: 'Enter salt or leave blank for random', validation: { maxLength: 100 } },
            { name: 'iterations', type: 'number', label: 'Time Cost', defaultValue: 2, min: 1, max: 10, validation: { required: true, type: 'number', min: 1, max: 10 } },
            { name: 'memory', type: 'number', label: 'Memory Cost (KiB)', defaultValue: 19456, min: 1024, max: 65536, validation: { required: true, type: 'number', min: 1024, max: 65536 } },
            { name: 'parallelism', type: 'number', label: 'Parallelism', defaultValue: 1, min: 1, max: 4, validation: { required: true, type: 'number', min: 1, max: 4 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const salt = S(inputs.salt, '') || PasswordHash.generateSalt(16);
            const iterations = N(inputs.iterations, 2);
            const memory = N(inputs.memory, 19456);
            const parallelism = N(inputs.parallelism, 1);
            const hash = await PasswordHash.argon2(S(inputs.text), salt, iterations, memory, parallelism);
            return JSON.stringify({ algorithm: 'Argon2id', version: 19, salt, saltEncoding: 'utf8', iterations, memoryKiB: memory, parallelism, keyLength: 32, derivedKey: hash, encoding: 'hex', phc: PasswordHash.argon2Phc('argon2id', iterations, memory, parallelism, salt, hash) }, null, 2);
        }, { label: 'Argon2' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        id: 'scrypt',
        name: 'scrypt',
        description: 'scrypt password hashing (memory-hard function)',
        category: 'password-hashing',
        keywords: ['scrypt', 'password', 'hash', 'kdf', 'memory-hard'],
        inputs: [
            { name: 'text', type: 'text', sensitive: true, label: 'Password', placeholder: 'Enter password...', required: true, validation: { maxLength: 1000 } },
            { name: 'salt', type: 'text', label: 'Salt', placeholder: 'Enter salt or leave blank for random', validation: { maxLength: 100 } },
            { name: 'N', type: 'number', label: 'CPU/Memory Cost (N)', defaultValue: 16384, min: 1024, max: 131072, validation: { required: true, type: 'number', min: 1024, max: 131072 } },
            { name: 'r', type: 'number', label: 'Block Size (r)', defaultValue: 8, min: 1, max: 16, validation: { required: true, type: 'number', min: 1, max: 16 } },
            { name: 'p', type: 'number', label: 'Parallelization (p)', defaultValue: 1, min: 1, max: 4, validation: { required: true, type: 'number', min: 1, max: 4 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const salt = S(inputs.salt, '') || PasswordHash.generateSalt(16);
            const nCost = N(inputs.N, 16384); const r = N(inputs.r, 8); const p = N(inputs.p, 1);
            const hash = await PasswordHash.scrypt(S(inputs.text), salt, nCost, r, p);
            return JSON.stringify({ algorithm: 'scrypt', salt, saltEncoding: 'utf8', N: nCost, r, p, keyLength: 32, derivedKey: hash, encoding: 'hex', phc: PasswordHash.scryptPhc(nCost, r, p, salt, hash) }, null, 2);
        }, { label: 'scrypt' }),
    },
    {
        primaryInput: 'password', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        heavy: true,
        id: 'pbkdf2-verify',
        name: 'PBKDF2 Verify',
        description: 'Verify a password against a PBKDF2 PHC string or KeySec JSON record',
        category: 'password-hashing',
        keywords: ['pbkdf2', 'password', 'verify', 'check', 'compare', 'phc'],
        inputs: [
            { sensitive: true, name: 'password', type: 'text', label: 'Password', placeholder: 'Enter password...', required: true, validation: { maxLength: 1000 } },
            { name: 'hash', type: 'textarea', label: 'Stored Hash (PHC or JSON)', placeholder: '$pbkdf2-sha256$i=600000,l=32$...$...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const isValid = await PasswordHash.verifyPbkdf2(S(inputs.password), S(inputs.hash));
            return isValid ? 'VALID' : 'INVALID';
        }, { label: 'PBKDF2 Verify' }),
    },
    {
        primaryInput: 'password', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        heavy: true,
        id: 'argon2-verify',
        name: 'Argon2 Verify',
        description: 'Verify a password against an Argon2 PHC string (v19) or KeySec JSON record',
        category: 'password-hashing',
        keywords: ['argon2', 'argon2id', 'password', 'verify', 'check', 'compare', 'phc'],
        inputs: [
            { sensitive: true, name: 'password', type: 'text', label: 'Password', placeholder: 'Enter password...', required: true, validation: { maxLength: 1000 } },
            { name: 'hash', type: 'textarea', label: 'Stored Hash (PHC or JSON)', placeholder: '$argon2id$v=19$m=19456,t=2,p=1$...$...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const isValid = await PasswordHash.verifyArgon2(S(inputs.password), S(inputs.hash));
            return isValid ? 'VALID' : 'INVALID';
        }, { label: 'Argon2 Verify' }),
    },
    {
        primaryInput: 'password', inputKind: 'text',
        execution: 'worker',
        manualByDefault: true,
        heavy: true,
        id: 'scrypt-verify',
        name: 'scrypt Verify',
        description: 'Verify a password against a scrypt PHC string or KeySec JSON record',
        category: 'password-hashing',
        keywords: ['scrypt', 'password', 'verify', 'check', 'compare', 'phc'],
        inputs: [
            { sensitive: true, name: 'password', type: 'text', label: 'Password', placeholder: 'Enter password...', required: true, validation: { maxLength: 1000 } },
            { name: 'hash', type: 'textarea', label: 'Stored Hash (PHC or JSON)', placeholder: '$scrypt$ln=14,r=8,p=1$...$...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const isValid = await PasswordHash.verifyScrypt(S(inputs.password), S(inputs.hash));
            return isValid ? 'VALID' : 'INVALID';
        }, { label: 'scrypt Verify' }),
    },
];

