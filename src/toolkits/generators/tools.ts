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
import { generateSlugWithAnalysis } from './slug-generator-engine';
import { generateLoremIpsumWithAnalysis } from './lorem-ipsum-engine';
import { generateTOTPWithAnalysis } from './totp-generator-engine';
import { generateFakeDataWithAnalysis, FakeDataType } from './fake-data-generator-engine';
import { generateCUID2WithAnalysis } from './cuid2-generator-engine';
import { generateSnowflakeWithAnalysis, SnowflakeEpochPreset } from './snowflake-generator-engine';
import { generateApiKeyWithAnalysis, ApiKeyFormat } from './api-key-generator-engine';
import { generateQRCodeWithAnalysis, ErrorCorrectionLevel } from './qr-generator-engine';
import { generateBarcodeWithAnalysis, BarcodeSymbology } from './barcode-generator-engine';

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
        keywords: ['qr', 'qrcode', 'barcode', 'encode', 'matrix', 'reed-solomon', 'iso18004'],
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
                    output: res.output,
                    metadata: {
                        qrData: res.data,
                        image: { dataUrl: res.data.dataUrl, filename: 'qr-code.png' },
                        isImage: true,
                        preview: text.length > 80 ? text.substring(0, 80) + '...' : text,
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
                return {
                    success: true,
                    output: res.output,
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
                return {
                    success: true,
                    output: res.output,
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
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'slug-generator',
        name: 'Slug Generator',
        description: 'Generate URL-safe slugs from text with SEO analysis and format variants',
        category: 'generators',
        keywords: ['slug', 'url', 'safe', 'generate', 'seo', 'kebab', 'permalink'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'My Awesome Article Title!', required: true, validation: { maxLength: 10000 } },
            {
                name: 'separator', type: 'select', label: 'Separator', defaultValue: '-', options: [
                    { label: 'Hyphen (-)', value: '-' },
                    { label: 'Underscore (_)', value: '_' },
                    { label: 'Dot (.)', value: '.' },
                    { label: 'Slash (/)', value: '/' },
                ]
            },
            {
                name: 'casing', type: 'select', label: 'Casing', defaultValue: 'lower', options: [
                    { label: 'Lowercase', value: 'lower' },
                    { label: 'Uppercase', value: 'upper' },
                    { label: 'Preserve Case', value: 'preserve' },
                ]
            },
            { name: 'removeStopwords', type: 'checkbox', label: 'Remove Stop Words (SEO Clean)', defaultValue: false },
            { name: 'maxLength', type: 'number', label: 'Max Length (0 = Unlimited)', defaultValue: 0, min: 0, max: 200, validation: { min: 0, max: 200, type: 'number' } },
        ],
        execute: async (inputs) => {
            try {
                const res = generateSlugWithAnalysis({
                    text: S(inputs.text),
                    separator: S(inputs.separator, '-'),
                    casing: S(inputs.casing, 'lower') as 'lower' | 'upper' | 'preserve',
                    removeStopwords: inputs.removeStopwords === true,
                    maxLength: N(inputs.maxLength, 0),
                });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        slugData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Slug generation failed',
                };
            }
        },
    },
    {
        execution: 'worker',
        id: 'lorem-ipsum',
        manualByDefault: true,
        name: 'Lorem Ipsum Generator',
        description: 'Generate classical Latin placeholder text with typesetting and readability analysis',
        category: 'generators',
        keywords: ['lorem', 'ipsum', 'placeholder', 'dummy', 'text', 'typesetting', 'cicero'],
        inputs: [
            {
                name: 'unit', type: 'select', label: 'Generation Unit', defaultValue: 'paragraphs', options: [
                    { label: 'Paragraphs', value: 'paragraphs' },
                    { label: 'Sentences', value: 'sentences' },
                    { label: 'Words', value: 'words' },
                    { label: 'Bytes', value: 'bytes' },
                ]
            },
            { name: 'count', type: 'number', label: 'Count (Quantity)', defaultValue: 3, min: 1, max: 1000, required: true, validation: { min: 1, max: 1000, type: 'number', required: true } },
            { name: 'startWithLorem', type: 'checkbox', label: 'Start with "Lorem ipsum..."', defaultValue: true },
            {
                name: 'format', type: 'select', label: 'Output Format', defaultValue: 'plain', options: [
                    { label: 'Plain Text', value: 'plain' },
                    { label: 'HTML Paragraphs (<p>)', value: 'html' },
                    { label: 'Markdown', value: 'markdown' },
                    { label: 'JSON Array', value: 'json' },
                ]
            },
        ],
        execute: async (inputs) => {
            try {
                const res = generateLoremIpsumWithAnalysis({
                    unit: S(inputs.unit, 'paragraphs') as 'paragraphs' | 'sentences' | 'words' | 'bytes',
                    count: N(inputs.count, 3),
                    startWithLorem: inputs.startWithLorem !== false,
                    format: S(inputs.format, 'plain') as 'plain' | 'html' | 'markdown' | 'json',
                });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        loremData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Lorem Ipsum generation failed',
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
    {
        execution: 'worker',
        id: 'fake-data-generator',
        manualByDefault: true,
        name: 'Fake Data Generator',
        description: 'Generate realistic test data (names, emails, addresses, etc.)',
        category: 'generators',
        keywords: ['fake', 'data', 'mock', 'test', 'name', 'email', 'address', 'phone', 'faker'],
        inputs: [
            {
                name: 'type', type: 'select', label: 'Data Type', defaultValue: 'person', options: [
                    { label: 'Full Person', value: 'person' },
                    { label: 'Names Only', value: 'names' },
                    { label: 'Emails Only', value: 'emails' },
                    { label: 'Addresses Only', value: 'addresses' },
                    { label: 'Phone Numbers', value: 'phones' },
                    { label: 'Credit Cards (Fake)', value: 'cards' },
                    { label: 'Companies', value: 'companies' },
                    { label: 'Dates', value: 'dates' },
                ]
            },
            { name: 'count', type: 'number', label: 'Count', defaultValue: 5, min: 1, max: 50, validation: { min: 1, max: 50, type: 'number' } },
        ],
        execute: async (inputs) => {
            try {
                const type = S(inputs.type, 'person') as FakeDataType;
                const count = Math.max(1, Math.min(50, N(inputs.count, 5)));
                const res = generateFakeDataWithAnalysis({ type, count });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        fakeData: res.data,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Fake data generation failed',
                };
            }
        },
    },
    // ==================== BARCODE GENERATOR ====================
    {
        primaryInput: 'data', inputKind: 'text',
        execution: 'worker',
        id: 'barcode-generator',
        name: 'Barcode Generator',
        description: 'Generate Code 128, EAN-13, UPC-A, Code 39, and ITF-14 barcodes with check digit validation',
        category: 'generators',
        keywords: ['barcode', 'code128', 'ean', 'ean13', 'upc', 'upca', 'code39', 'itf14', 'symbology', 'gtin'],
        inputs: [
            { name: 'data', type: 'text', label: 'Barcode Payload Data', placeholder: 'Enter numbers or text to encode...', defaultValue: 'Keyora-2026', required: true, validation: { maxLength: 100 } },
            {
                name: 'symbology',
                type: 'select',
                label: 'Symbology Standard',
                defaultValue: 'code128',
                options: [
                    { label: 'Code 128 (ISO/IEC 15417 - Alphanumeric with Modulo 103)', value: 'code128' },
                    { label: 'EAN-13 (ISO/IEC 15420 - 12-13 Digits with Modulo 10)', value: 'ean13' },
                    { label: 'UPC-A (Universal Product Code - 11-12 Digits Retail)', value: 'upca' },
                    { label: 'Code 39 (ISO/IEC 16388 - 3 of 9 Industrial Alphanumeric)', value: 'code39' },
                    { label: 'ITF-14 (Interleaved 2 of 5 - GS1 Outer Packaging)', value: 'itf14' },
                ],
            },
            { name: 'barHeight', type: 'number', label: 'Bar Height (px)', defaultValue: 100, min: 40, max: 250, validation: { min: 40, max: 250, type: 'number' } },
            { name: 'barWidth', type: 'number', label: 'Module Width (px)', defaultValue: 2, min: 1, max: 5, validation: { min: 1, max: 5, type: 'number' } },
            { name: 'showText', type: 'checkbox', label: 'Show Human-Readable Text', defaultValue: true },
            { name: 'darkColor', type: 'color', label: 'Bar Color', defaultValue: '#000000' },
            { name: 'lightColor', type: 'color', label: 'Background Color', defaultValue: '#ffffff' },
        ],
        execute: async (inputs) => {
            try {
                const data = S(inputs.data);
                if (!data.trim()) {
                    return { success: false, error: 'Barcode input data cannot be empty' };
                }
                const res = await generateBarcodeWithAnalysis({
                    data,
                    symbology: (S(inputs.symbology, 'code128') as BarcodeSymbology),
                    barHeight: N(inputs.barHeight, 100),
                    barWidth: N(inputs.barWidth, 2),
                    showText: inputs.showText !== false,
                    darkColor: S(inputs.darkColor, '#000000'),
                    lightColor: S(inputs.lightColor, '#ffffff'),
                });
                return {
                    success: true,
                    output: res.output,
                    metadata: {
                        barcodeData: res.data,
                        image: { dataUrl: res.data.dataUrl, filename: 'barcode.svg' },
                        isImage: true,
                        preview: `${res.data.symbology.toUpperCase()}: ${res.data.displayText}`,
                    },
                };
            } catch (err: unknown) {
                return {
                    success: false,
                    error: err instanceof Error ? err.message : 'Barcode generation failed',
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
