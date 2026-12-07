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
            { name: 'iterations', type: 'number', label: 'Iterations', defaultValue: 100000, min: 1000, max: 1000000, validation: { required: true, type: 'number', min: 1000, max: 1000000 } },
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
            const iterations = N(inputs.iterations, 100000);
            const keyLength = N(inputs.keyLength, 32);
            const algorithm = S(inputs.algorithm, 'SHA-256') as 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
            const key = await PasswordHash.pbkdf2(S(inputs.text), salt, iterations, keyLength, algorithm);
            return JSON.stringify({ algorithm: 'PBKDF2', hash: algorithm, salt, saltEncoding: 'utf8', iterations, keyLength, derivedKey: key, encoding: 'hex' }, null, 2);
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
            { name: 'iterations', type: 'number', label: 'Time Cost', defaultValue: 3, min: 1, max: 10, validation: { required: true, type: 'number', min: 1, max: 10 } },
            { name: 'memory', type: 'number', label: 'Memory Cost (KiB)', defaultValue: 4096, min: 1024, max: 65536, validation: { required: true, type: 'number', min: 1024, max: 65536 } },
            { name: 'parallelism', type: 'number', label: 'Parallelism', defaultValue: 1, min: 1, max: 4, validation: { required: true, type: 'number', min: 1, max: 4 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const salt = S(inputs.salt, '') || PasswordHash.generateSalt(16);
            const hash = await PasswordHash.argon2(S(inputs.text), salt, N(inputs.iterations, 3), N(inputs.memory, 4096), N(inputs.parallelism, 1));
            return JSON.stringify({ algorithm: 'Argon2id', version: 19, salt, saltEncoding: 'utf8', iterations: N(inputs.iterations, 3), memoryKiB: N(inputs.memory, 4096), parallelism: N(inputs.parallelism, 1), keyLength: 32, derivedKey: hash, encoding: 'hex' }, null, 2);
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
            const hash = await PasswordHash.scrypt(S(inputs.text), salt, N(inputs.N, 16384), N(inputs.r, 8), N(inputs.p, 1));
            return JSON.stringify({ algorithm: 'scrypt', salt, saltEncoding: 'utf8', N: N(inputs.N, 16384), r: N(inputs.r, 8), p: N(inputs.p, 1), keyLength: 32, derivedKey: hash, encoding: 'hex' }, null, 2);
        }, { label: 'scrypt' }),
    },
];

