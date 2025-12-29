/**
 * Generators Toolkit - Tool definitions
 * Password generator, UUID generators, QR code generator
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { Generators } from './utils';
import { QRBarcode } from './qr-barcode';
import { StringUtils } from '@/toolkits/text/utils';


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
                required: true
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
        execute: async (inputs) => wrapTool(async () => {
            const version = S(inputs.version, 'v4');
            // STRICT: Enforce count limits (1-100)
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

            const versionLabels: Record<string, string> = {
                'v1': 'v1 (Timestamp + Node)',
                'v3': 'v3 (MD5 Deterministic)',
                'v4': 'v4 (Random)',
                'v5': 'v5 (SHA-1 Deterministic)',
                'v6': 'v6 (Sortable Timestamp)',
                'v7': 'v7 (Unix ms + Random)',
            };

            const versionInfo: Record<string, string> = {
                'v1': '📅 Encodes timestamp and node (MAC-like)',
                'v3': '🔐 MD5 hash of namespace + name (deterministic)',
                'v4': '🎲 Cryptographically random (most common)',
                'v5': '🔐 SHA-1 hash of namespace + name (deterministic)',
                'v6': '📊 Reordered timestamp for database sortability',
                'v7': '⏱️ Unix timestamp (ms) + random - modern & sortable',
            };

            let info = `\n\n${versionInfo[version] || ''}`;
            if ((version === 'v3' || version === 'v5') && name) {
                info += `\n   Name: "${name}"\n   Namespace: ${namespace}`;
            }

            return `🆔 Generated ${count} UUID${count > 1 ? 's' : ''} (${versionLabels[version]}):\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${uuids.join('\n')}${info}`;
        }, { label: 'UUID Generator' }),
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
    {
        id: 'slug-generator',
        name: 'Slug Generator',
        description: 'Generate URL-safe slugs from text',
        category: 'generators',
        keywords: ['slug', 'url', 'safe', 'generate'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'My Awesome Title!', required: true },
            { name: 'separator', type: 'text', label: 'Separator', defaultValue: '-', placeholder: '-' }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.toSlug(S(inputs.text), S(inputs.separator, '-')), { timeoutMs: 2000, label: 'Slug' }),
    },
    {
        id: 'lorem-ipsum',
        name: 'Lorem Ipsum Generator',
        description: 'Generate Lorem Ipsum placeholder text',
        category: 'generators',
        keywords: ['lorem', 'ipsum', 'placeholder', 'dummy', 'text'],
        inputs: [
            { name: 'paragraphs', type: 'number', label: 'Paragraphs', defaultValue: 3, min: 1, max: 15, validation: { type: 'number', min: 1, max: 15 } },
            { name: 'wordsPerParagraph', type: 'number', label: 'Words per Paragraph', defaultValue: 50, min: 10, max: 500, validation: { type: 'number', min: 10, max: 500 } }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.generateLoremIpsum(N(inputs.paragraphs, 3), N(inputs.wordsPerParagraph, 50)), { timeoutMs: 2000, label: 'Lorem Ipsum' }),
    },
    {
        id: 'totp-generator',
        name: 'TOTP Generator',
        description: 'Generate Time-based One-Time Passwords (2FA codes)',
        category: 'generators',
        keywords: ['totp', 'otp', '2fa', 'authenticator', 'two-factor', 'token', 'google'],
        inputs: [
            { name: 'secret', type: 'text', label: 'Secret Key (Base32)', placeholder: 'JBSWY3DPEHPK3PXP', required: true },
            {
                name: 'digits', type: 'select', label: 'Digits', defaultValue: '6', options: [
                    { label: '6 digits', value: '6' },
                    { label: '8 digits', value: '8' },
                ]
            },
            { name: 'period', type: 'number', label: 'Period (seconds)', defaultValue: 30, min: 15, max: 60 },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const secret = S(inputs.secret).replace(/\s/g, '').toUpperCase();
            const digits = parseInt(S(inputs.digits, '6'), 10);
            const period = N(inputs.period, 30);

            // Base32 decode
            const base32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
            let bits = '';
            for (const char of secret) {
                const val = base32Chars.indexOf(char);
                if (val === -1) throw new Error('Invalid Base32 character: ' + char);
                bits += val.toString(2).padStart(5, '0');
            }
            const keyBytes = new Uint8Array(Math.floor(bits.length / 8));
            for (let i = 0; i < keyBytes.length; i++) {
                keyBytes[i] = parseInt(bits.slice(i * 8, (i + 1) * 8), 2);
            }

            // Calculate time counter
            const now = Math.floor(Date.now() / 1000);
            const counter = Math.floor(now / period);
            const timeRemaining = period - (now % period);

            // Counter to bytes (8 bytes, big-endian)
            const counterBytes = new Uint8Array(8);
            let temp = counter;
            for (let i = 7; i >= 0; i--) {
                counterBytes[i] = temp & 0xff;
                temp = Math.floor(temp / 256);
            }

            // HMAC-SHA1
            const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
            const signature = await crypto.subtle.sign('HMAC', key, counterBytes);
            const hmac = new Uint8Array(signature);

            // Dynamic truncation
            const offset = hmac[hmac.length - 1] & 0x0f;
            const binary = ((hmac[offset] & 0x7f) << 24) |
                ((hmac[offset + 1] & 0xff) << 16) |
                ((hmac[offset + 2] & 0xff) << 8) |
                (hmac[offset + 3] & 0xff);
            const otp = (binary % Math.pow(10, digits)).toString().padStart(digits, '0');

            // Calculate next code
            const nextCounter = counter + 1;
            const nextCounterBytes = new Uint8Array(8);
            let nextTemp = nextCounter;
            for (let i = 7; i >= 0; i--) {
                nextCounterBytes[i] = nextTemp & 0xff;
                nextTemp = Math.floor(nextTemp / 256);
            }
            const nextSignature = await crypto.subtle.sign('HMAC', key, nextCounterBytes);
            const nextHmac = new Uint8Array(nextSignature);
            const nextOffset = nextHmac[nextHmac.length - 1] & 0x0f;
            const nextBinary = ((nextHmac[nextOffset] & 0x7f) << 24) |
                ((nextHmac[nextOffset + 1] & 0xff) << 16) |
                ((nextHmac[nextOffset + 2] & 0xff) << 8) |
                (nextHmac[nextOffset + 3] & 0xff);
            const nextOtp = (nextBinary % Math.pow(10, digits)).toString().padStart(digits, '0');

            return `🔐 TOTP Code\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n📍 Current Code: ${otp}\n⏱️ Expires in: ${timeRemaining} seconds\n\n📍 Next Code: ${nextOtp}\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n⚙️ Settings: ${digits} digits, ${period}s period`;
        }, { timeoutMs: 5000, label: 'TOTP Generator' }),
    },
    {
        id: 'fake-data-generator',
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
            { name: 'count', type: 'number', label: 'Count', defaultValue: 5, min: 1, max: 50 },
        ],
        execute: async (inputs) => wrapTool(() => {
            const type = S(inputs.type, 'person');
            const count = Math.max(1, Math.min(50, N(inputs.count, 5)));

            const firstNames = ['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen'];
            const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];
            const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'example.com', 'test.org', 'mail.net', 'company.io'];
            const streets = ['Main St', 'Oak Ave', 'Maple Dr', 'Cedar Ln', 'Pine Rd', 'Elm St', 'Washington Blvd', 'Park Ave', 'Lake Dr', 'Hill Rd'];
            const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'Austin'];
            const states = ['NY', 'CA', 'TX', 'FL', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI'];
            const companyTypes = ['Inc', 'LLC', 'Corp', 'Ltd', 'Group', 'Solutions', 'Technologies', 'Industries'];
            const companyWords = ['Global', 'Prime', 'Elite', 'Tech', 'Data', 'Cloud', 'Digital', 'Smart', 'Next', 'Future'];

            const rand = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
            const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

            const generateLuhn = () => {
                const prefix = ['4', '5' + randInt(1, 5), '37', '6011'][randInt(0, 3)];
                let num = prefix;
                while (num.length < 15) num += randInt(0, 9);
                let sum = 0;
                for (let i = 0; i < num.length; i++) {
                    let d = parseInt(num[num.length - 1 - i], 10);
                    if (i % 2 === 1) d *= 2;
                    if (d > 9) d -= 9;
                    sum += d;
                }
                const check = (10 - (sum % 10)) % 10;
                return num + check;
            };

            const results: string[] = [];

            for (let i = 0; i < count; i++) {
                const first = rand(firstNames);
                const last = rand(lastNames);
                const email = `${first.toLowerCase()}.${last.toLowerCase()}${randInt(1, 99)}@${rand(domains)}`;
                const phone = `(${randInt(200, 999)}) ${randInt(200, 999)}-${randInt(1000, 9999)}`;
                const address = `${randInt(100, 9999)} ${rand(streets)}, ${rand(cities)}, ${rand(states)} ${randInt(10000, 99999)}`;
                const company = `${rand(companyWords)} ${rand(companyWords)} ${rand(companyTypes)}`;

                switch (type) {
                    case 'names':
                        results.push(`${first} ${last}`);
                        break;
                    case 'emails':
                        results.push(email);
                        break;
                    case 'addresses':
                        results.push(address);
                        break;
                    case 'phones':
                        results.push(phone);
                        break;
                    case 'cards':
                        results.push(`${generateLuhn()} (Exp: ${String(randInt(1, 12)).padStart(2, '0')}/${randInt(25, 30)} CVV: ${randInt(100, 999)})`);
                        break;
                    case 'companies':
                        results.push(company);
                        break;
                    case 'dates':
                        const date = new Date(randInt(1970, 2030), randInt(0, 11), randInt(1, 28));
                        results.push(date.toISOString().split('T')[0]);
                        break;
                    default:
                        results.push(`📋 ${first} ${last}\n   📧 ${email}\n   📱 ${phone}\n   📍 ${address}`);
                }
            }

            return `🎲 Generated ${count} ${type === 'person' ? 'Person Profile(s)' : type}:\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${results.join('\n\n')}`;
        }, { timeoutMs: 3000, label: 'Fake Data' }),
    },
    // ==================== BARCODE GENERATOR ====================
    {
        id: 'barcode-generator',
        name: 'Barcode Generator',
        description: 'Generate Code128 and EAN-13 barcodes as SVG',
        category: 'generators',
        keywords: ['barcode', 'code128', 'ean', 'ean13', 'generate', 'product', 'upc'],
        inputs: [
            { name: 'data', type: 'text', label: 'Data', placeholder: 'Enter text or numbers', required: true },
            {
                name: 'format', type: 'select', label: 'Format', defaultValue: 'code128', options: [
                    { label: 'Code 128 (any text)', value: 'code128' },
                    { label: 'EAN-13 (12-13 digits)', value: 'ean13' },
                ]
            },
            { name: 'height', type: 'number', label: 'Height (px)', defaultValue: 80, min: 30, max: 200 },
            { name: 'showText', type: 'checkbox', label: 'Show Text Below', defaultValue: true },
        ],
        execute: async (inputs) => {
            const data = S(inputs.data).trim();
            const format = S(inputs.format, 'code128');
            const height = N(inputs.height, 80);
            const showText = inputs.showText !== false;

            if (!data) throw new Error('Data is required');

            let bars: string = '';
            let displayText = data;

            if (format === 'ean13') {
                // EAN-13 encoding
                let digits = data.replace(/\D/g, '');
                if (digits.length === 12) {
                    // Calculate check digit
                    let sum = 0;
                    for (let i = 0; i < 12; i++) {
                        sum += parseInt(digits[i], 10) * (i % 2 === 0 ? 1 : 3);
                    }
                    digits += (10 - (sum % 10)) % 10;
                }
                if (digits.length !== 13) {
                    throw new Error('EAN-13 requires exactly 12 or 13 digits');
                }

                displayText = digits;
                const patterns: Record<string, string> = {
                    'L0': '0001101', 'L1': '0011001', 'L2': '0010011', 'L3': '0111101', 'L4': '0100011',
                    'L5': '0110001', 'L6': '0101111', 'L7': '0111011', 'L8': '0110111', 'L9': '0001011',
                    'G0': '0100111', 'G1': '0110011', 'G2': '0011011', 'G3': '0100001', 'G4': '0011101',
                    'G5': '0111001', 'G6': '0000101', 'G7': '0010001', 'G8': '0001001', 'G9': '0010111',
                    'R0': '1110010', 'R1': '1100110', 'R2': '1101100', 'R3': '1000010', 'R4': '1011100',
                    'R5': '1001110', 'R6': '1010000', 'R7': '1000100', 'R8': '1001000', 'R9': '1110100',
                };
                const parities = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
                const parity = parities[parseInt(digits[0], 10)];

                bars = '101'; // Start
                for (let i = 1; i <= 6; i++) {
                    bars += patterns[parity[i - 1] + digits[i]];
                }
                bars += '01010'; // Middle
                for (let i = 7; i <= 12; i++) {
                    bars += patterns['R' + digits[i]];
                }
                bars += '101'; // End
            } else {
                // Code 128 encoding
                const code128: Record<string, string> = {
                    ' ': '212222', '!': '222122', '"': '222221', '#': '121223', '$': '121322', '%': '131222',
                    '&': '122213', "'": '122312', '(': '132212', ')': '221213', '*': '221312', '+': '231212',
                    ',': '112232', '-': '122132', '.': '122231', '/': '113222', '0': '123122', '1': '123221',
                    '2': '223211', '3': '221132', '4': '221231', '5': '213212', '6': '223112', '7': '312131',
                    '8': '311222', '9': '321122', ':': '321221', ';': '312212', '<': '322112', '=': '322211',
                    '>': '212123', '?': '212321', '@': '232121', 'A': '111323', 'B': '131123', 'C': '131321',
                    'D': '112313', 'E': '132113', 'F': '132311', 'G': '211313', 'H': '231113', 'I': '231311',
                    'J': '112133', 'K': '112331', 'L': '132131', 'M': '113123', 'N': '113321', 'O': '133121',
                    'P': '313121', 'Q': '211331', 'R': '231131', 'S': '213113', 'T': '213311', 'U': '213131',
                    'V': '311123', 'W': '311321', 'X': '331121', 'Y': '312113', 'Z': '312311', '[': '332111',
                    '\\': '314111', ']': '221411', '^': '431111', '_': '111224', '`': '111422', 'a': '121124',
                    'b': '121421', 'c': '141122', 'd': '141221', 'e': '112214', 'f': '112412', 'g': '122114',
                    'h': '122411', 'i': '142112', 'j': '142211', 'k': '241211', 'l': '221114', 'm': '413111',
                    'n': '241112', 'o': '134111', 'p': '111242', 'q': '121142', 'r': '121241', 's': '114212',
                    't': '124112', 'u': '124211', 'v': '411212', 'w': '421112', 'x': '421211', 'y': '212141',
                    'z': '214121', '{': '412121', '|': '111143', '}': '111341', '~': '131141',
                };

                const startCode = '211412'; // Start Code B
                const stopCode = '2331112'; // Stop
                let checksum = 104; // Start B value

                bars = startCode;
                for (let i = 0; i < data.length; i++) {
                    const char = data[i];
                    const pattern = code128[char];
                    if (!pattern) throw new Error(`Character '${char}' not supported in Code 128`);
                    bars += pattern;
                    checksum += (i + 1) * (char.charCodeAt(0) - 32);
                }
                // Add checksum character
                const checksumChar = String.fromCharCode((checksum % 103) + 32);
                bars += code128[checksumChar] || code128[' '];
                bars += stopCode;
            }

            // Generate SVG
            const barWidth = 2;
            const width = bars.split('').reduce((sum, b) => sum + parseInt(b, 10), 0) * barWidth + 20;
            let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height + (showText ? 20 : 0)}">`;
            svg += `<rect width="100%" height="100%" fill="white"/>`;

            let x = 10;
            let isBar = true;
            for (const char of bars) {
                const w = parseInt(char, 10) * barWidth;
                if (isBar) {
                    svg += `<rect x="${x}" y="5" width="${w}" height="${height - 10}" fill="black"/>`;
                }
                x += w;
                isBar = !isBar;
            }

            if (showText) {
                svg += `<text x="${width / 2}" y="${height + 12}" text-anchor="middle" font-family="monospace" font-size="12">${displayText}</text>`;
            }
            svg += '</svg>';

            // Convert to data URL
            const dataUrl = 'data:image/svg+xml;base64,' + btoa(svg);
            return { success: true, output: dataUrl, metadata: { isImage: true, preview: `${format.toUpperCase()}: ${displayText}` } };
        },
    },
    // ==================== API KEY GENERATOR ====================
    {
        id: 'api-key-generator',
        name: 'API Key Generator',
        description: 'Generate secure, configurable API keys',
        category: 'generators',
        keywords: ['api', 'key', 'token', 'generate', 'secret', 'auth', 'authentication'],
        inputs: [
            {
                name: 'format', type: 'select', label: 'Format', defaultValue: 'random', options: [
                    { label: 'Random (hex)', value: 'random' },
                    { label: 'UUID-based', value: 'uuid' },
                    { label: 'Prefixed (sk_live_...)', value: 'prefixed' },
                    { label: 'Base62 (alphanumeric)', value: 'base62' },
                    { label: 'JWT-like (xxx.yyy.zzz)', value: 'jwt' },
                ]
            },
            { name: 'prefix', type: 'text', label: 'Prefix (for prefixed format)', placeholder: 'sk_live', defaultValue: 'sk_live' },
            { name: 'length', type: 'number', label: 'Length (chars)', defaultValue: 32, min: 16, max: 128 },
            { name: 'count', type: 'number', label: 'Number of Keys', defaultValue: 1, min: 1, max: 20 },
        ],
        execute: async (inputs) => wrapTool(() => {
            const format = S(inputs.format, 'random');
            const prefix = S(inputs.prefix, 'sk_live');
            const length = Math.max(16, Math.min(128, N(inputs.length, 32)));
            const count = Math.max(1, Math.min(20, N(inputs.count, 1)));

            const randomHex = (len: number) => {
                const arr = new Uint8Array(Math.ceil(len / 2));
                crypto.getRandomValues(arr);
                return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, len);
            };

            const randomBase62 = (len: number) => {
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
                const arr = new Uint8Array(len);
                crypto.getRandomValues(arr);
                return Array.from(arr).map(b => chars[b % chars.length]).join('');
            };

            const generateKey = (): string => {
                switch (format) {
                    case 'random':
                        return randomHex(length);
                    case 'uuid':
                        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
                            const r = Math.random() * 16 | 0;
                            return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
                        });
                    case 'prefixed':
                        return `${prefix}_${randomBase62(length - prefix.length - 1)}`;
                    case 'base62':
                        return randomBase62(length);
                    case 'jwt':
                        const header = randomBase62(20);
                        const payload = randomBase62(40);
                        const signature = randomBase62(30);
                        return `${header}.${payload}.${signature}`;
                    default:
                        return randomHex(length);
                }
            };

            const keys = Array.from({ length: count }, generateKey);

            let output = `🔑 API Key Generator\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nFormat: ${format}\n`;
            if (format === 'prefixed') output += `Prefix: ${prefix}\n`;
            output += `Length: ${format === 'uuid' ? '36 (UUID)' : format === 'jwt' ? '~93 (JWT-like)' : length}\n\n`;

            output += `Generated Key${count > 1 ? 's' : ''}:\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
            keys.forEach((key, i) => {
                output += count > 1 ? `${i + 1}. ${key}\n` : `${key}`;
            });

            output += `\n\n⚠️ Store these keys securely. They cannot be recovered after you leave this page.`;

            return output;
        }, { timeoutMs: 3000, label: 'API Key Generator' }),
    },
];
