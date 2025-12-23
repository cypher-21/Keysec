/**
 * Generators Toolkit - Tool definitions
 * Password generator, UUID generators, QR code generator
 * 
 * Migrated from lib/tools.ts generators section
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { Generators } from './utils';
import { QRBarcode } from '@/lib/crypto/qr-barcode';

export const generatorsTools: Tool[] = [
    {
        id: 'password-generator',
        name: 'Password Generator',
        description: 'Generate secure random passwords with customizable options',
        category: 'generators',
        keywords: ['password', 'generate', 'random', 'secure', 'generator'],
        inputs: [
            { name: 'length', type: 'number', label: 'Length', defaultValue: 16, min: 4, max: 128, required: true },
            { name: 'lowercase', type: 'checkbox', label: 'Lowercase (a-z)', defaultValue: true },
            { name: 'uppercase', type: 'checkbox', label: 'Uppercase (A-Z)', defaultValue: true },
            { name: 'numbers', type: 'checkbox', label: 'Numbers (0-9)', defaultValue: true },
            { name: 'symbols', type: 'checkbox', label: 'Symbols (!@#$...)', defaultValue: true },
            { name: 'excludeAmbiguous', type: 'checkbox', label: 'Exclude Ambiguous (0,O,1,l,I)', defaultValue: false },
        ],
        execute: async (inputs) => wrapTool(() => {
            return Generators.generatePassword({
                length: N(inputs.length, 16),
                lowercase: inputs.lowercase !== false,
                uppercase: inputs.uppercase !== false,
                numbers: inputs.numbers !== false,
                symbols: inputs.symbols !== false,
                excludeAmbiguous: inputs.excludeAmbiguous === true,
            });
        }, { label: 'Password Generator' }),
    },
    {
        id: 'uuid-generator',
        name: 'UUID v4 Generator',
        description: 'Generate UUID v4 (random) identifiers',
        category: 'generators',
        keywords: ['uuid', 'guid', 'generate', 'identifier', 'random', 'v4'],
        inputs: [
            { name: 'count', type: 'number', label: 'Number of UUIDs', defaultValue: 1, min: 1, max: 100, required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const count = N(inputs.count, 1);
            const uuids = Generators.generateUUIDs(count);
            return uuids.join('\n');
        }, { label: 'UUID Generator' }),
    },
    {
        id: 'uuid-v5-generator',
        name: 'UUID v5 Generator',
        description: 'Generate UUID v5 (SHA-1 based, deterministic)',
        category: 'generators',
        keywords: ['uuid', 'guid', 'generate', 'identifier', 'v5', 'sha1', 'deterministic'],
        inputs: [
            { name: 'name', type: 'text', label: 'Name', placeholder: 'Enter a name to generate UUID from...', required: true },
            { name: 'namespace', type: 'text', label: 'Namespace UUID (optional)', placeholder: '6ba7b810-9dad-11d1-80b4-00c04fd430c8', defaultValue: '6ba7b810-9dad-11d1-80b4-00c04fd430c8' },
        ],
        execute: async (inputs) => wrapTool(async () => {
            return await Generators.generateUUIDv5(
                S(inputs.name),
                S(inputs.namespace, '6ba7b810-9dad-11d1-80b4-00c04fd430c8')
            );
        }, { label: 'UUID v5 Generator' }),
    },
    {
        id: 'qr-encode',
        name: 'QR Code Generator',
        description: 'Generate QR code from text with safe preview',
        category: 'generators',
        keywords: ['qr', 'qrcode', 'barcode', 'encode', 'generate'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Text to Encode', placeholder: 'Enter text, URL, or data to encode...', required: true },
            { name: 'size', type: 'number', label: 'QR Code Size (px)', defaultValue: 256, min: 128, max: 512 },
        ],
        execute: async (inputs) => {
            try {
                const validation = QRBarcode.validateQRData(S(inputs.text));
                if (!validation.valid) {
                    return { success: false, error: validation.reason };
                }
                const dataUrl = await QRBarcode.generateQRCode(S(inputs.text), N(inputs.size, 256));
                const safePreview = QRBarcode.generateSafePreview(S(inputs.text));
                return { success: true, output: dataUrl, metadata: { isImage: true, preview: safePreview } };
            } catch (error) {
                return { success: false, error: (error as Error).message };
            }
        },
    },
    {
        id: 'password-strength-analyzer',
        name: 'Password Strength Analyzer',
        description: 'Analyze password strength and calculate entropy',
        category: 'generators',
        keywords: ['password', 'strength', 'analyze', 'entropy', 'security'],
        inputs: [{ name: 'password', type: 'textarea', label: 'Password', placeholder: 'Enter password to analyze...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const analysis = Generators.analyzePasswordStrength(S(inputs.password));
            return `🔐 Password Strength\n\nStrength: ${analysis.strength}\nScore: ${analysis.score}/10\nEntropy: ${analysis.entropy.toFixed(2)} bits\n\nFeedback:\n${analysis.feedback.map(f => `• ${f}`).join('\n')}`;
        }, { label: 'Password Strength' }),
    },
    {
        id: 'entropy-calculator',
        name: 'Entropy Calculator',
        description: 'Calculate Shannon entropy of text',
        category: 'generators',
        keywords: ['entropy', 'calculate', 'shannon', 'randomness', 'information'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to calculate entropy...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const entropy = Generators.calculateEntropy(S(inputs.text));
            const percentage = ((entropy / 8) * 100).toFixed(2);
            const interp = entropy < 2 ? 'Very low' : entropy < 4 ? 'Low' : entropy < 6 ? 'Medium' : entropy < 7 ? 'High' : 'Very high';
            return `📊 Entropy Analysis\n\nShannon Entropy: ${entropy.toFixed(4)} bits/symbol\nRelative: ${percentage}%\nInterpretation: ${interp} entropy`;
        }, { label: 'Entropy Calculator' }),
    },
    {
        id: 'random-number-generator',
        name: 'Random Number Generator',
        description: 'Generate cryptographically secure random numbers',
        category: 'generators',
        keywords: ['random', 'number', 'generate', 'secure', 'rng'],
        inputs: [
            { name: 'min', type: 'number', label: 'Minimum', defaultValue: 1, required: true },
            { name: 'max', type: 'number', label: 'Maximum', defaultValue: 100, required: true },
            { name: 'count', type: 'number', label: 'Count', defaultValue: 1, min: 1, max: 1000, required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const min = N(inputs.min, 1);
            const max = N(inputs.max, 100);
            const count = N(inputs.count, 1);
            if (min >= max) throw new Error('Minimum must be less than maximum');
            const numbers = Generators.generateRandomNumbers(count, min, max);
            return numbers.join('\n');
        }, { label: 'Random Numbers' }),
    },
    {
        id: 'random-key-generator',
        name: 'Random Key Generator',
        description: 'Generate cryptographically secure random keys/tokens',
        category: 'generators',
        keywords: ['random', 'key', 'token', 'generate', 'secret'],
        inputs: [
            { name: 'length', type: 'number', label: 'Length', defaultValue: 32, min: 8, max: 256, required: true },
            {
                name: 'format', type: 'select', label: 'Format', defaultValue: 'hex', options: [
                    { label: 'Hexadecimal', value: 'hex' },
                    { label: 'Base64', value: 'base64' },
                    { label: 'Alphanumeric', value: 'alphanumeric' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const length = N(inputs.length, 32);
            const format = S(inputs.format, 'hex');
            const bytes = new Uint8Array(length);
            crypto.getRandomValues(bytes);
            if (format === 'base64') return btoa(String.fromCharCode(...bytes));
            if (format === 'alphanumeric') {
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
                return Array.from(bytes, b => chars[b % chars.length]).join('');
            }
            return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
        }, { label: 'Random Key' }),
    },
    {
        id: 'password-strength',
        name: 'Password Strength',
        description: 'Check password strength (quick check)',
        category: 'generators',
        keywords: ['password', 'strength', 'check', 'security'],
        inputs: [{ name: 'password', type: 'textarea', label: 'Password', placeholder: 'Enter password to check...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const pwd = S(inputs.password);
            let score = 0;
            if (pwd.length >= 8) score++; if (pwd.length >= 12) score++; if (pwd.length >= 16) score++;
            if (/[a-z]/.test(pwd)) score++; if (/[A-Z]/.test(pwd)) score++;
            if (/[0-9]/.test(pwd)) score++; if (/[^a-zA-Z0-9]/.test(pwd)) score++;
            const strength = score <= 2 ? 'Weak' : score <= 4 ? 'Fair' : score <= 6 ? 'Strong' : 'Very Strong';
            return `Strength: ${strength} (${score}/7)\nLength: ${pwd.length}\nLowercase: ${/[a-z]/.test(pwd) ? '✓' : '✗'}\nUppercase: ${/[A-Z]/.test(pwd) ? '✓' : '✗'}\nNumbers: ${/[0-9]/.test(pwd) ? '✓' : '✗'}\nSymbols: ${/[^a-zA-Z0-9]/.test(pwd) ? '✓' : '✗'}`;
        }, { label: 'Password Strength' }),
    },
];
