/**
 * Generators Toolkit - Tool definitions
 * Password generator, UUID generators, QR code generator
 */

import { Tool } from '@/core/types';
import { S, N } from '@/core/helpers';
import { Generators } from './utils';
import { analyzePasswordStrength } from './password-strength-analyzer';
import { inspectUUID, UUIDGeneratorData } from './uuid-inspector';
import { analyzeEntropy } from './entropy-analyzer';
import { generateCryptographicKey } from './key-generator-engine';
import { generatePasswordWithAnalysis } from './password-generator-engine';
import { generateTOTPWithAnalysis } from './totp-generator-engine';
import { generateCUID2WithAnalysis } from './cuid2-generator-engine';
import { generateSnowflakeWithAnalysis, SnowflakeEpochPreset } from './snowflake-generator-engine';
import { generateApiKeyWithAnalysis, ApiKeyFormat } from './api-key-generator-engine';
import { generateQRCodeWithAnalysis, ErrorCorrectionLevel } from './qr-generator-engine';

export const generatorsTools: Tool[] = [
    {
        execution: 'worker',
        id: 'password-generator',
        manualByDefault: true,
        name: 'Password Generator',
        description: 'Generate secure random passwords with customizable options',
        category: 'generators',
        keywords: ['password', 'generate', 'random', 'secure', 'generator'],
        recipeCompatible: false,
        inputs: [
            { name: 'length', type: 'number', label: 'Length', defaultValue: 16, min: 4, max: 128, required: true, validation: { min: 4, max: 128, type: 'number', required: true } },
            { name: 'count', type: 'number', label: 'Quantity (Count)', defaultValue: 1, min: 1, max: 50, validation: { min: 1, max: 50, type: 'number' } },
            { name: 'lowercase', type: 'checkbox', label: 'Lowercase (a-z)', defaultValue: true },
            { name: 'uppercase', type: 'checkbox', label: 'Uppercase (A-Z)', defaultValue: true },
            { name: 'numbers', type: 'checkbox', label: 'Numbers (0-9)', defaultValue: true },
            { name: 'symbols', type: 'checkbox', label: 'Symbols (!@#$...)', defaultValue: true },
            { name: 'excludeAmbiguous', type: 'checkbox', label: 'Exclude Ambiguous (0,O,1,l,I)', defaultValue: false },
        ],
        execute: async (inputs) => {
            try {
                const res = generatePasswordWithAnalysis({
                    length: N(inputs.length, 16),
                    count: N(inputs.count, 1),
                    lowercase: inputs.lowercase !== false,
                    uppercase: inputs.uppercase !== false,
                    numbers: inputs.numbers !== false,
                    symbols: inputs.symbols !== false,
                    excludeAmbiguous: inputs.excludeAmbiguous === true,
                });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        passwordData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Password generation failed',
                };
            }
        },
    },
    {
        primaryInput: 'name', inputKind: 'text',
        execution: 'worker',
        id: 'uuid-generator',
        manualByDefault: true,
        name: 'UUID Generator',
        description: 'Generate UUIDs (versions 1, 3, 4, 5, 6, 7) with customizable options',
        category: 'generators',
        keywords: ['uuid', 'guid', 'generate', 'identifier', 'random', 'v1', 'v3', 'v4', 'v5', 'v6', 'v7', 'timestamp', 'deterministic'],
        inputs: [
            {
                name: 'version',
                type: 'select',
                label: 'UUID Version',
                defaultValue: 'v4',
                options: [
                    { label: 'v1 (Timestamp + Node)', value: 'v1' },
                    { label: 'v3 (MD5 deterministic)', value: 'v3' },
                    { label: 'v4 (Random - most common)', value: 'v4' },
                    { label: 'v5 (SHA-1 deterministic)', value: 'v5' },
                    { label: 'v6 (Sortable timestamp)', value: 'v6' },
                    { label: 'v7 (Unix ms + random)', value: 'v7' },
                ],
            },
            {
                name: 'count',
                type: 'number',
                label: 'Number of UUIDs',
                defaultValue: 1,
                min: 1,
                max: 100,
                required: true,
                validation: { min: 1, max: 100, type: 'number', required: true }
            },
            {
                name: 'name',
                type: 'text',
                label: 'Name (for v3/v5 only)',
                placeholder: 'Enter a name to generate deterministic UUID...',
            },
            {
                name: 'namespace',
                type: 'select',
                label: 'Namespace (for v3/v5 only)',
                defaultValue: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
                options: [
                    { label: 'DNS', value: '6ba7b810-9dad-11d1-80b4-00c04fd430c8' },
                    { label: 'URL', value: '6ba7b811-9dad-11d1-80b4-00c04fd430c8' },
                    { label: 'OID', value: '6ba7b812-9dad-11d1-80b4-00c04fd430c8' },
                    { label: 'X500', value: '6ba7b814-9dad-11d1-80b4-00c04fd430c8' },
                ],
            },
            {
                name: 'uppercase',
                type: 'checkbox',
                label: 'Uppercase',
                defaultValue: false,
            },
        ],
        execute: async (inputs) => {
            try {
                const version = S(inputs.version, 'v4');
                const rawCount = N(inputs.count, 1);
                const count = Math.max(1, Math.min(100, rawCount));
                const uppercase = inputs.uppercase === true;
                const name = S(inputs.name);
                const namespace = S(inputs.namespace, '6ba7b810-9dad-11d1-80b4-00c04fd430c8');

                const uuids: string[] = [];

                for (let i = 0; i < count; i++) {
                    let uuid: string;

                    switch (version) {
                        case 'v1':
                            uuid = Generators.generateUUIDv1();
                            break;
                        case 'v3':
                            if (!name) throw new Error('Name is required for UUID v3');
                            uuid = await Generators.generateUUIDv3(count > 1 ? `${name}-${i + 1}` : name, namespace);
                            break;
                        case 'v5':
                            if (!name) throw new Error('Name is required for UUID v5');
                            uuid = await Generators.generateUUIDv5(count > 1 ? `${name}-${i + 1}` : name, namespace);
                            break;
                        case 'v6':
                            uuid = Generators.generateUUIDv6();
                            break;
                        case 'v7':
                            uuid = Generators.generateUUIDv7();
                            break;
                        default: // v4
                            uuid = Generators.generateUUIDv4();
                    }

                    uuids.push(uppercase ? uuid.toUpperCase() : uuid);
                }

                const primaryUuid = uuids[0];
                const primaryInspection = inspectUUID(primaryUuid);
                const uuidData: UUIDGeneratorData = {
                    uuids,
                    count,
                    versionRequested: version,
                    primary: primaryInspection,
                    batch: uuids.map((u, i) => ({ index: i + 1, uuid: u })),
                };

                const outputText = uuids.join('\n');

                return {
                    success: true,
                    output: outputText,
                    metadata: {
                        uuidData,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'UUID generation failed',
                };
            }
        },
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'main',
        id: 'qr-encode',
        name: 'QR Code Generator',
        description: 'ISO/IEC 18004 QR code generator with Reed-Solomon error correction and matrix inspector',
        category: 'generators',
        keywords: ['qr', 'qrcode', 'encode', 'matrix', 'reed-solomon', 'iso18004'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Payload to Encode', placeholder: 'Enter URL, text message, WiFi credentials, vCard, or custom data...', defaultValue: 'https://keysec.in', required: true, validation: { maxLength: 7000 } },
            {
                name: 'errorCorrection',
                type: 'select',
                label: 'Error Correction Level',
                defaultValue: 'M',
                options: [
                    { label: 'Level L (~7% Codeword Recovery - Maximum Data Capacity)', value: 'L' },
                    { label: 'Level M (~15% Codeword Recovery - Standard Default)', value: 'M' },
                    { label: 'Level Q (~25% Codeword Recovery - High Reliability)', value: 'Q' },
                    { label: 'Level H (~30% Codeword Recovery - Maximum Resilience)', value: 'H' },
                ],
            },
            { name: 'size', type: 'number', label: 'Output Pixel Size', defaultValue: 300, min: 128, max: 1024, validation: { min: 128, max: 1024, type: 'number' } },
            { name: 'margin', type: 'number', label: 'Quiet Zone Margin (Modules)', defaultValue: 2, min: 0, max: 10, validation: { min: 0, max: 10, type: 'number' } },
            { name: 'darkColor', type: 'color', label: 'Foreground Color (Dark Modules)', defaultValue: '#000000' },
            { name: 'lightColor', type: 'color', label: 'Background Color (Light Modules)', defaultValue: '#ffffff' },
        ],
        execute: async (inputs) => {
            try {
                const text = S(inputs.text);
                if (!text.trim()) {
                    return { success: false, error: 'QR Code payload text cannot be empty' };
                }
                const res = await generateQRCodeWithAnalysis({
                    text,
                    errorCorrectionLevel: (S(inputs.errorCorrection, 'M') as ErrorCorrectionLevel),
                    size: N(inputs.size, 300),
                    margin: N(inputs.margin, 2),
                    darkColor: S(inputs.darkColor, '#000000'),
                    lightColor: S(inputs.lightColor, '#ffffff'),
                });
                return {
                    success: true,
                    output: [
                        `Payload: ${text}`,
                        `Version: ${res.data.version}`,
                        `Error correction: ${res.data.errorCorrectionLevel}`,
                        `Size: ${N(inputs.size, 300)} x ${N(inputs.size, 300)}`,
                    ].join('\n'),
                    metadata: {
                        qrData: res.data,
                        image: { dataUrl: res.data.dataUrl, filename: 'qr-code.png' },
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'QR code generation failed',
                };
            }
        },
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'entropy-calculator',
        name: 'Entropy Calculator',
        description: 'Calculate Shannon entropy, information density, and compression limits',
        category: 'generators',
        keywords: ['entropy', 'calculate', 'shannon', 'randomness', 'information', 'density'],
        recipeCompatible: true,
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to calculate entropy...', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => {
            try {
                const res = analyzeEntropy(S(inputs.text));
                const d = res.data;
                return {
                    success: true,
                    output: [
                        `Length: ${d.length} characters (${d.byteLength} bytes)`,
                        `Shannon entropy: ${d.shannonEntropy.toFixed(2)} bits/character (${d.randomnessTier})`,
                        `Total information: ${d.totalInformationBits.toFixed(1)} bits (min ${d.theoreticalMinBytes} bytes)`,
                        `Unique characters: ${d.uniqueChars}`,
                    ].join('\n'),
                    metadata: {
                        entropyData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Entropy calculation failed',
                };
            }
        },
    },
    {
        execution: 'worker',
        id: 'random-key-generator',
        manualByDefault: true,
        name: 'Random Key Generator',
        description: 'Generate cryptographically secure random keys/tokens',
        category: 'generators',
        keywords: ['random', 'key', 'token', 'generate', 'secret'],
        inputs: [
            { name: 'length', type: 'number', label: 'Length', defaultValue: 32, min: 8, max: 256, required: true, validation: { min: 8, max: 256, type: 'number', required: true } },
            {
                name: 'format', type: 'select', label: 'Format', defaultValue: 'hex', options: [
                    { label: 'Hexadecimal', value: 'hex' },
                    { label: 'Base64', value: 'base64' },
                    { label: 'Alphanumeric', value: 'alphanumeric' },
                ]
            },
        ],
        execute: async (inputs) => {
            try {
                const res = generateCryptographicKey({
                    length: N(inputs.length, 32),
                    format: S(inputs.format, 'hex'),
                });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        keyData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Cryptographic key generation failed',
                };
            }
        },
    },
    {
        primaryInput: 'password', inputKind: 'text',
        execution: 'worker',
        id: 'password-strength',
        name: 'Password Strength',
        description: 'Evaluate password complexity, Shannon entropy, and brute-force resistance',
        category: 'generators',
        keywords: ['password', 'strength', 'check', 'security', 'entropy', 'audit'],
        inputs: [{ sensitive: true, name: 'password', type: 'textarea', label: 'Password', placeholder: 'Enter password to analyze...', required: true, validation: { maxLength: 1000 } }],
        execute: async (inputs) => {
            try {
                const res = analyzePasswordStrength(S(inputs.password));
                const d = res.data;
                return {
                    success: true,
                    output: [
                        `Grade: ${d.grade} (score ${d.score}/100)`,
                        `Entropy: ${Math.round(d.entropyBits)} bits`,
                        `Length: ${d.length} (lower ${d.lowercaseCount}, upper ${d.uppercaseCount}, digits ${d.digitCount}, symbols ${d.symbolCount})`,
                        ...d.warnings.map((w) => `Warning: ${w}`),
                        ...d.suggestions.map((s) => `Suggestion: ${s}`),
                    ].join('\n'),
                    metadata: {
                        passwordStrength: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Password strength audit failed',
                };
            }
        },
    },
    {
        primaryInput: 'secret', inputKind: 'text',
        execution: 'worker',
        id: 'totp-generator',
        manualByDefault: true,
        name: 'TOTP Generator',
        description: 'Generate Time-based One-Time Passwords (2FA codes) with RFC 6238 timing analysis',
        category: 'generators',
        keywords: ['totp', 'otp', '2fa', 'authenticator', 'two-factor', 'token', 'google', 'rfc6238'],
        inputs: [
            { sensitive: true, name: 'secret', type: 'text', label: 'Secret Key (Base32, leave empty to generate)', placeholder: 'JBSWY3DPEHPK3PXP' },
            {
                name: 'algorithm', type: 'select', label: 'HMAC Algorithm', defaultValue: 'SHA-1', options: [
                    { label: 'SHA-1 (Default / Authenticator Apps)', value: 'SHA-1' },
                    { label: 'SHA-256', value: 'SHA-256' },
                    { label: 'SHA-512', value: 'SHA-512' },
                ]
            },
            {
                name: 'digits', type: 'select', label: 'Digits', defaultValue: '6', options: [
                    { label: '6 digits', value: '6' },
                    { label: '8 digits', value: '8' },
                ]
            },
            { name: 'period', type: 'number', label: 'Period (seconds)', defaultValue: 30, min: 15, max: 60, validation: { min: 15, max: 60, type: 'number' } },
            { name: 'issuer', type: 'text', label: 'Issuer Service', defaultValue: 'Keyora', placeholder: 'Keyora' },
            { name: 'account', type: 'text', label: 'Account Name / Email', defaultValue: 'user@example.com', placeholder: 'user@example.com' },
        ],
        execute: async (inputs) => {
            try {
                const res = await generateTOTPWithAnalysis({
                    secret: S(inputs.secret),
                    algorithm: S(inputs.algorithm, 'SHA-1') as 'SHA-1' | 'SHA-256' | 'SHA-512',
                    digits: parseInt(S(inputs.digits, '6'), 10) as 6 | 8,
                    period: N(inputs.period, 30),
                    issuer: S(inputs.issuer, 'Keyora'),
                    account: S(inputs.account, 'user@example.com'),
                });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        totpData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'TOTP generation failed',
                };
            }
        },
    },
    // ==================== API KEY GENERATOR ====================
    {
        primaryInput: 'prefix', inputKind: 'text',
        execution: 'worker',
        id: 'api-key-generator',
        manualByDefault: true,
        name: 'API Key Generator',
        description: 'Generate secure, configurable API keys',
        category: 'generators',
        keywords: ['api', 'key', 'token', 'generate', 'secret', 'auth', 'authentication'],
        inputs: [
            {
                name: 'format', type: 'select', label: 'Format Architecture', defaultValue: 'prefixed', options: [
                    { label: 'Stripe Prefixed (sk_live_...)', value: 'prefixed' },
                    { label: 'GitHub Checksummed (ghp_...CRC32)', value: 'checksummed' },
                    { label: 'Hexadecimal (CSPRNG)', value: 'hex' },
                    { label: 'Base62 (Alphanumeric)', value: 'base62' },
                    { label: 'Mock JWT (xxx.yyy.zzz)', value: 'jwt_mock' },
                ]
            },
            { name: 'prefix', type: 'text', label: 'Prefix (for prefixed / checksummed)', placeholder: 'sk_live', defaultValue: 'sk_live' },
            { name: 'length', type: 'number', label: 'Key Length (chars)', defaultValue: 32, min: 16, max: 128, validation: { min: 16, max: 128, type: 'number' } },
            { name: 'count', type: 'number', label: 'Number of Keys', defaultValue: 1, min: 1, max: 50, validation: { min: 1, max: 50, type: 'number' } },
        ],
        execute: async (inputs) => {
            try {
                const format = S(inputs.format, 'prefixed') as ApiKeyFormat;
                const prefix = S(inputs.prefix, 'sk_live');
                const length = Math.max(16, Math.min(128, N(inputs.length, 32)));
                const count = Math.max(1, Math.min(50, N(inputs.count, 1)));
                const res = generateApiKeyWithAnalysis({ format, prefix, length, count });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        apiKeyData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'API key generation failed',
                };
            }
        },
    },
    // ==================== CUID2 GENERATOR ====================
    {
        execution: 'worker',
        id: 'cuid2-generator',
        manualByDefault: true,
        name: 'CUID2 Generator',
        description: 'Generate collision-resistant, sortable CUID2 identifiers',
        category: 'generators',
        keywords: ['cuid', 'cuid2', 'id', 'identifier', 'collision', 'resistant', 'sortable'],
        inputs: [
            { name: 'count', type: 'number', label: 'Number of CUIDs', defaultValue: 1, min: 1, max: 100, validation: { min: 1, max: 100, type: 'number' } },
            { name: 'length', type: 'number', label: 'Length (chars)', defaultValue: 24, min: 4, max: 32, validation: { min: 4, max: 32, type: 'number' } },
        ],
        execute: async (inputs) => {
            try {
                const count = Math.max(1, Math.min(100, N(inputs.count, 1)));
                const length = Math.max(4, Math.min(32, N(inputs.length, 24)));
                const res = generateCUID2WithAnalysis({ count, length });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        cuid2Data: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'CUID2 generation failed',
                };
            }
        },
    },
    // ==================== SNOWFLAKE ID GENERATOR ====================
    {
        execution: 'worker',
        id: 'snowflake-id-generator',
        manualByDefault: true,
        name: 'Snowflake ID Generator',
        description: 'Generate Twitter-style Snowflake IDs (64-bit distributed IDs)',
        category: 'generators',
        keywords: ['snowflake', 'id', 'twitter', 'distributed', 'unique', '64bit'],
        inputs: [
            {
                name: 'epoch',
                type: 'select',
                label: 'Epoch Standard',
                defaultValue: 'twitter',
                options: [
                    { label: 'Twitter Snowflake (Nov 2010)', value: 'twitter' },
                    { label: 'Discord Snowflake (Jan 2015)', value: 'discord' },
                    { label: 'Instagram Snowflake (Aug 2011)', value: 'instagram' },
                    { label: 'Mastodon Snowflake (Apr 2017)', value: 'mastodon' },
                ]
            },
            { name: 'count', type: 'number', label: 'Number of IDs', defaultValue: 1, min: 1, max: 100, validation: { min: 1, max: 100, type: 'number' } },
            { name: 'workerId', type: 'number', label: 'Worker ID (0-31)', defaultValue: 1, min: 0, max: 31, validation: { min: 0, max: 31, type: 'number' } },
            { name: 'datacenterId', type: 'number', label: 'Datacenter ID (0-31)', defaultValue: 1, min: 0, max: 31, validation: { min: 0, max: 31, type: 'number' } },
        ],
        execute: async (inputs) => {
            try {
                const count = Math.max(1, Math.min(100, N(inputs.count, 1)));
                const workerId = Math.max(0, Math.min(31, N(inputs.workerId, 1)));
                const datacenterId = Math.max(0, Math.min(31, N(inputs.datacenterId, 1)));
                const epoch = S(inputs.epoch, 'twitter') as SnowflakeEpochPreset;
                const res = generateSnowflakeWithAnalysis({ count, workerId, datacenterId, epoch });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        snowflakeData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Snowflake ID generation failed',
                };
            }
        },
    },
];
