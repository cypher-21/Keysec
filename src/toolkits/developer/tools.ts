/**
 * Developer Toolkit - Tool definitions
 * Minification, beautification, markdown tables, JSON schema validation,
 * regex explanation, diff viewing, and ULID generation
 * 
 * Migrated from lib/tools-developer.ts
 */

import { artifactResult, reportResult } from '@/core/presentation';
import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import {
    minifyJavaScript,
    minifyCSS,
    minifyHTML,
    beautifyCode,
    validateJSONSchema,
    explainRegex,
    generateULIDs,
    extractULIDTimestamp,
    validateLuhn,
    validateIban,
    parseDateTime,
} from './utils';


export const developerTools: Tool[] = [
    // ==================== ADVANCED TEXT DIFF ====================
    {
        execution: 'worker',
        id: 'advanced-diff',
        name: 'Text Difference',
        description: 'Compare two texts with high-precision highlighting and multiple view modes',
        category: 'developer',
        keywords: ['diff', 'compare', 'changes', 'git', 'patch', 'side-by-side'],
        recipeCompatible: false,
        customComponent: 'diff-viewer',
        inputs: [],
        execute: async () => ({ success: true, output: '' }),
    },
    // ==================== CODE MINIFIER ====================
    {
        primaryInput: 'code', inputKind: 'text',
        execution: 'worker',
        id: 'code-minifier',
        outputFormat: 'code',
        name: 'HTML/CSS/JS Minifier',
        description: 'Minify JavaScript and CSS, or remove HTML comments without rewriting content',
        category: 'developer',
        keywords: ['minify', 'compress', 'javascript', 'css', 'html', 'reduce', 'size'],
        inputs: [
            {
                name: 'code',
                type: 'textarea',
                label: 'Code to Minify',
                placeholder: 'Paste your code here...',
                required: true,
                validation: { maxLength: 500000 }
            },
            {
                name: 'language',
                type: 'select',
                label: 'Language',
                defaultValue: 'javascript',
                options: [
                    { label: 'JavaScript', value: 'javascript' },
                    { label: 'CSS', value: 'css' },
                    { label: 'HTML', value: 'html' },
                ],
            },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const code = S(inputs.code);
                if (!code.trim()) throw new Error('Enter code to minify');
                const language = S(inputs.language, 'javascript');
                const minifiers = { javascript: minifyJavaScript, css: minifyCSS, html: minifyHTML };
                if (!Object.hasOwn(minifiers, language)) throw new Error('Unsupported language');
                const minified = await minifiers[language as keyof typeof minifiers](code);
                const originalSize = new Blob([code]).size;
                const minifiedSize = new Blob([minified]).size;
                return artifactResult(minified, 'Minification', {
                    'Original bytes': originalSize,
                    'Result bytes': minifiedSize,
                    'Size reduction': `${((1 - minifiedSize / originalSize) * 100).toFixed(1)}%`,
                });
            }, {
                timeoutMs: 5000,
                label: 'Minify Code',
            });
        },
    },

    // ==================== CODE BEAUTIFIER ====================
    {
        primaryInput: 'code', inputKind: 'text',
        execution: 'worker',
        id: 'code-beautifier',
        outputFormat: 'code',
        name: 'Code Beautifier',
        description: 'Format and pretty-print JavaScript, HTML, CSS, and JSON',
        category: 'developer',
        keywords: ['beautify', 'format', 'pretty', 'javascript', 'html', 'css', 'json', 'indent'],
        recipeCompatible: true,
        inputs: [
            {
                name: 'code',
                type: 'textarea',
                label: 'Code to Beautify',
                placeholder: 'Paste your minified or messy code here...',
                required: true,
                validation: { maxLength: 500000 }
            },
            {
                name: 'language',
                type: 'select',
                label: 'Language',
                defaultValue: 'javascript',
                options: [
                    { label: 'JavaScript', value: 'javascript' },
                    { label: 'HTML', value: 'html' },
                    { label: 'CSS', value: 'css' },
                    { label: 'JSON', value: 'json' },
                ],
            },
            {
                name: 'indentSize',
                type: 'select',
                label: 'Indent Size',
                defaultValue: '2',
                options: [
                    { label: '2 spaces', value: '2' },
                    { label: '4 spaces', value: '4' },
                    { label: 'Tab', value: 'tab' },
                ],
            },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const code = S(inputs.code);
                const language = S(inputs.language, 'javascript') as 'javascript' | 'html' | 'css' | 'json';
                const indentChoice = S(inputs.indentSize, '2');

                const options = {
                    indentSize: indentChoice === 'tab' ? 2 : parseInt(indentChoice, 10),
                    indentWithTabs: indentChoice === 'tab',
                    preserveNewlines: true,
                };

                const beautified = await beautifyCode(code, language, options);

                return `${beautified}`;
            },
                {
                    timeoutMs: 5000,
                    label: 'Beautify Code',
                });
        },
    },

    // ==================== MARKDOWN TABLE GENERATOR ====================

    // ==================== JSON SCHEMA VALIDATOR ====================
    {
        primaryInput: 'data', inputKind: 'text',
        execution: 'worker',
        id: 'json-schema-validator',
        name: 'JSON Schema Validator',
        description: 'Validate JSON data against JSON Schema (AJV)',
        category: 'developer',
        keywords: ['json', 'schema', 'validate', 'ajv', 'validate', 'validation'],
        inputs: [
            {
                name: 'data',
                type: 'textarea',
                label: 'JSON Data',
                placeholder: '{"name":"Alice","age":30,"email":"alice@example.com"}',
                required: true,
                validation: { maxLength: 500000 }
            },
            {
                name: 'schema',
                type: 'textarea',
                label: 'JSON Schema',
                placeholder: '{"type":"object","properties":{"name":{"type":"string"},"age":{"type":"number"}},"required":["name"]}',
                required: true,
                validation: { maxLength: 100000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const data = S(inputs.data);
                const schema = S(inputs.schema);

                const result = validateJSONSchema(data, schema);

                return reportResult('JSON Schema validation', {
                    Result: result.valid ? 'Valid' : 'Invalid',
                    ...Object.fromEntries((result.errors ?? []).map((error, index) => [
                        `Error ${index + 1}`, `${error.path}: ${error.message} (${error.keyword})`,
                    ])),
                });
            }, {
                timeoutMs: 5000,
                label: 'Validate JSON',
            });
        },
    },

    // ==================== REGEX EXPLAINER ====================
    {
        primaryInput: 'pattern', inputKind: 'text',
        execution: 'worker',
        id: 'regex-explainer',
        name: 'Regex Explainer',
        description: 'Explain JavaScript regular expressions in plain English',
        category: 'developer',
        keywords: ['regex', 'regexp', 'explain', 'pattern', 'javascript', 'regular', 'expression'],
        inputs: [
            {
                name: 'pattern',
                type: 'text',
                label: 'Regex Pattern',
                placeholder: '^\\d{3}-\\d{4}$',
                required: true,
                validation: { maxLength: 1000, message: 'Regex pattern too long' }
            },
            {
                name: 'flags',
                type: 'text',
                label: 'Flags (optional)',
                placeholder: 'gi',
            },
            {
                name: 'testString',
                type: 'textarea',
                label: 'Test String (optional)',
                placeholder: 'Text to test the regex against...',
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const pattern = S(inputs.pattern);
                const flags = S(inputs.flags);
                const testString = S(inputs.testString);

                const regex = new RegExp(pattern, flags);
                const explanation = explainRegex(pattern, flags);
                if (!testString) return explanation;
                const matches = regex.global ? testString.matchAll(regex) : [regex.exec(testString)].filter(match => match !== null);
                const examples: string[] = [];
                let count = 0;
                for (const match of matches) {
                    count++;
                    if (count <= 10) {
                        const groups = match.length > 1 ? ` (groups: ${JSON.stringify(match.slice(1))})` : '';
                        examples.push(`Match ${count}: ${JSON.stringify(match[0])}${groups}`);
                    }
                }
                return [explanation.trimEnd(), `Matches: ${count}`, ...examples].join('\n');
            }, {
                timeoutMs: 5000,
                label: 'Explain Regex',
            });
        },
    },

    // ==================== ULID GENERATOR ====================
    {
        execution: 'worker',
        id: 'ulid-generator',
        manualByDefault: true,
        name: 'ULID Generator',
        description: 'Generate ULIDs (Universally Unique Lexicographically Sortable IDs)',
        category: 'generators',
        keywords: ['ulid', 'uuid', 'id', 'unique', 'sortable', 'lexicographic', 'timestamp'],
        inputs: [
            {
                name: 'count',
                type: 'number',
                label: 'Number of ULIDs',
                defaultValue: 1,
                min: 1,
                max: 100,
                required: true,
                validation: { min: 1, max: 100, type: 'number', required: true }
            },
            {
                name: 'showTimestamp',
                type: 'checkbox',
                label: 'Show Timestamp Breakdown',
                defaultValue: true,
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const count = N(inputs.count, 1);
                if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error('Enter a whole count from 1 to 100');
                const ulids = generateULIDs(count);
                const timestamp = extractULIDTimestamp(ulids[0]);
                return artifactResult(ulids.join('\n'), 'Generated ULIDs', {
                    Count: count,
                    ...(inputs.showTimestamp !== false ? { 'First ULID timestamp': timestamp.date, 'Unix milliseconds': timestamp.timestamp } : {}),
                });
            }, {
                timeoutMs: 3000,
                label: 'Generate ULID',
            });
        },
    },
    // ==================== INI PARSER ====================
    {
        primaryInput: 'ini', inputKind: 'text',
        execution: 'worker',
        id: 'ini-parser',
        name: 'INI Parser',
        description: 'Parse INI file to JSON',
        category: 'developer',
        keywords: ['ini', 'parse', 'json', 'config'],
        inputs: [{ name: 'ini', type: 'textarea', label: 'INI File', placeholder: '[section]\nkey=value', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => {
            return wrapTool(() => {
                const ini = S(inputs.ini);
                const result: Record<string, Record<string, string>> = Object.create(null);
                let currentSection = '';
                for (const line of ini.split('\n')) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
                        currentSection = trimmed.slice(1, -1);
                        result[currentSection] ??= Object.create(null);
                    } else if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith(';')) {
                        const [key, ...value] = trimmed.split('=');
                        if (key) {
                            const section = currentSection || '__root__';
                            result[section] ??= Object.create(null);
                            result[section][key.trim()] = value.join('=').trim();
                        }
                    }
                }
                return JSON.stringify(result, null, 2);
            }, { timeoutMs: 3000, label: 'Parse INI' });
        },
    },
    // ==================== ENV PARSER ====================
    {
        primaryInput: 'env', inputKind: 'text',
        execution: 'worker',
        id: 'env-parser',
        name: '.env Parser',
        description: 'Parse .env file to JSON',
        category: 'developer',
        keywords: ['env', 'parse', 'json', 'environment', 'dotenv'],
        inputs: [{ sensitive: true, name: 'env', type: 'textarea', label: '.env File', placeholder: 'KEY=value\nAPI_KEY=secret', required: true, validation: { maxLength: 50000 } }],
        execute: async (inputs) => {
            return wrapTool(() => {
                const env = S(inputs.env);
                const result: Record<string, string> = Object.create(null);
                for (const line of env.split('\n')) {
                    const trimmed = line.trim();
                    if (trimmed && !trimmed.startsWith('#')) {
                        const eqIndex = trimmed.indexOf('=');
                        if (eqIndex > 0) {
                            const key = trimmed.slice(0, eqIndex).trim().replace(/^export\s+/, '');
                            let value = trimmed.slice(eqIndex + 1).trim();
                            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
                                value = value.slice(1, -1);
                            }
                            result[key] = value;
                        }
                    }
                }
                return JSON.stringify(result, null, 2);
            }, { timeoutMs: 2000, label: 'Parse .env' });
        },
    },
    // ==================== USER-AGENT RANDOMIZER ====================
    {
        execution: 'worker',
        id: 'user-agent-randomizer',
        manualByDefault: true,
        name: 'User-Agent Randomizer',
        description: 'Generate random or browser-specific User-Agent strings',
        category: 'developer',
        keywords: ['user-agent', 'ua', 'browser', 'randomizer', 'headers', 'http'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'browserType', type: 'select', label: 'Browser Type', defaultValue: 'chrome', options: [
                    { value: 'chrome', label: 'Chrome (Desktop)' },
                    { value: 'firefox', label: 'Firefox (Desktop)' },
                    { value: 'safari', label: 'Safari (Desktop/Mobile)' },
                    { value: 'edge', label: 'Microsoft Edge' },
                    { value: 'mobile', label: 'Mobile (Random)' },
                ],
            },
            { name: 'count', type: 'number', label: 'Number of UAs', defaultValue: 5, min: 1, max: 20, validation: { min: 1, max: 20, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const browserType = S(inputs.browserType, 'chrome');
            const count = Math.min(Math.max(N(inputs.count, 5), 1), 20);
            const userAgents: Record<string, string[]> = {
                chrome: [
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                ],
                firefox: [
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
                    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:121.0) Gecko/20100101 Firefox/121.0',
                ],
                safari: [
                    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
                    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
                ],
                edge: ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0'],
                mobile: [
                    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
                    'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.43 Mobile Safari/537.36',
                ],
            };
            const agents = userAgents[browserType] || userAgents.chrome;
            return Array.from({ length: count }, () => agents[Math.floor(Math.random() * agents.length)]).join('\n\n');
        }, { timeoutMs: 3000, label: 'User-Agent Generation' }),
    },
    // ==================== UNIX TIMESTAMP CONVERTER ====================
    {
        primaryInput: 'input', inputKind: 'text',
        execution: 'worker',
        id: 'unix-timestamp',
        name: 'Unix Timestamp Converter',
        description: 'Convert between Unix timestamps and human-readable dates',
        category: 'developer',
        keywords: ['unix', 'timestamp', 'epoch', 'date', 'time', 'convert', 'seconds', 'milliseconds'],
        inputs: [
            { name: 'input', type: 'text', label: 'Input (timestamp or date)', placeholder: '1704067200 or 2024-01-01' },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'auto', options: [
                    { label: 'Auto Detect', value: 'auto' },
                    { label: 'Timestamp → Date', value: 'toDate' },
                    { label: 'Date → Timestamp', value: 'toTimestamp' },
                    { label: 'Current Time', value: 'now' },
                ]
            },
            {
                name: 'unit', type: 'select', label: 'Timestamp Unit', defaultValue: 'auto', options: [
                    { label: 'Auto Detect', value: 'auto' },
                    { label: 'Seconds', value: 'seconds' },
                    { label: 'Milliseconds', value: 'milliseconds' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const input = S(inputs.input).trim();
            const mode = S(inputs.mode, 'auto');
            const unit = S(inputs.unit, 'auto');

            let date: Date;
            let timestamp: number;
            let usedUnit: string;

            if (mode === 'now' || (mode === 'auto' && !input)) {
                date = new Date();
                timestamp = date.getTime();
                usedUnit = 'milliseconds';
            } else if (mode === 'toDate' || (mode === 'auto' && /^[+-]?\d+$/.test(input))) {
                // Parse timestamp
                if (!/^[+-]?\d+$/.test(input)) throw new Error('Enter a whole Unix timestamp');
                let ts = Number(input);

                // Auto-detect unit
                if (unit === 'auto') {
                    // If > 10 digits, assume milliseconds
                    usedUnit = input.replace(/^[+-]/, '').length > 10 ? 'milliseconds' : 'seconds';
                } else {
                    usedUnit = unit;
                }

                if (usedUnit === 'seconds') {
                    ts = ts * 1000;
                }

                timestamp = ts;
                date = new Date(timestamp);
            } else {
                // Parse date string
                date = new Date(input);
                if (isNaN(date.getTime())) {
                    throw new Error('Invalid date format. Try: 2024-01-01, Jan 1 2024, or ISO 8601');
                }
                timestamp = date.getTime();
                usedUnit = 'milliseconds';
            }

            const timestampSec = Math.floor(timestamp / 1000);
            const timestampMs = timestamp;

            if (!Number.isFinite(date.getTime())) throw new Error('Timestamp is outside the supported date range');
            return reportResult('Unix timestamp', {
                'ISO 8601': date.toISOString(),
                Local: date.toLocaleString(),
                UTC: date.toUTCString(),
                Seconds: timestampSec,
                Milliseconds: timestampMs,
                'Relative time': getRelativeTime(date),
            });

            function getRelativeTime(d: Date): string {
                const now = Date.now();
                const diff = d.getTime() - now;
                const absDiff = Math.abs(diff);
                const isPast = diff < 0;

                const seconds = Math.floor(absDiff / 1000);
                const minutes = Math.floor(seconds / 60);
                const hours = Math.floor(minutes / 60);
                const days = Math.floor(hours / 24);
                const years = Math.floor(days / 365);

                let str: string;
                if (years > 0) str = `${years} year${years > 1 ? 's' : ''}`;
                else if (days > 0) str = `${days} day${days > 1 ? 's' : ''}`;
                else if (hours > 0) str = `${hours} hour${hours > 1 ? 's' : ''}`;
                else if (minutes > 0) str = `${minutes} minute${minutes > 1 ? 's' : ''}`;
                else str = `${seconds} second${seconds > 1 ? 's' : ''}`;

                return isPast ? `${str} ago` : `in ${str}`;
            }
        }, { timeoutMs: 3000, label: 'Unix Timestamp' }),
    },

    // ==================== SQL FORMATTER ====================
    {
        primaryInput: 'sql', inputKind: 'text',
        execution: 'worker',
        id: 'sql-formatter',
        name: 'SQL Formatter',
        description: 'Format and beautify SQL queries with customizable indentation',
        category: 'developer',
        keywords: ['sql', 'format', 'beautify', 'query', 'database', 'mysql', 'postgres', 'sqlite'],
        recipeCompatible: true,
        inputs: [
            {
                name: 'sql',
                type: 'textarea',
                label: 'SQL Query',
                placeholder: 'SELECT * FROM users WHERE id = 1 AND status = "active"',
                required: true,
                validation: { maxLength: 200000 }
            },
            {
                name: 'dialect', type: 'select', label: 'SQL Dialect', defaultValue: 'sql',
                options: [
                    { label: 'Standard SQL', value: 'sql' },
                    { label: 'PostgreSQL', value: 'postgresql' },
                    { label: 'MySQL', value: 'mysql' },
                    { label: 'SQLite', value: 'sqlite' },
                ],
            },
            {
                name: 'indent',
                type: 'select',
                label: 'Indentation',
                defaultValue: '2',
                options: [
                    { label: '2 spaces', value: '2' },
                    { label: '4 spaces', value: '4' },
                    { label: 'Tab', value: 'tab' },
                ]
            },
            {
                name: 'uppercase',
                type: 'checkbox',
                label: 'Uppercase Keywords',
                defaultValue: true
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const { format } = await import('sql-formatter');
            const indent = S(inputs.indent, '2');
            const language = S(inputs.dialect, 'sql');
            if (language !== 'sql' && language !== 'postgresql' && language !== 'mysql' && language !== 'sqlite') {
                throw new Error('Choose a supported SQL dialect');
            }
            return format(S(inputs.sql), {
                language,
                useTabs: indent === 'tab',
                tabWidth: indent === '4' ? 4 : 2,
                keywordCase: inputs.uppercase === false ? 'preserve' : 'upper',
            });
        }, { timeoutMs: 5000, label: 'SQL Format' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'luhn-validator',
        name: 'Credit Card (Luhn) Validator',
        description: 'Validate a payment-card number with the Luhn checksum and detect its brand (format check only, no network authorization)',
        category: 'developer',
        keywords: ['luhn', 'credit card', 'card', 'visa', 'mastercard', 'amex', 'validate', 'checksum'],
        recipeCompatible: false,
        inputs: [{ sensitive: true, name: 'text', type: 'text', label: 'Card Number', placeholder: '4111 1111 1111 1111', required: true, validation: { maxLength: 32 } }],
        execute: async (inputs) => wrapTool(() => {
            const result = validateLuhn(S(inputs.text));
            return result.valid
                ? reportResult('Valid card number', { Brand: result.brand })
                : reportResult('Invalid card number', { Brand: result.brand, Reason: result.reason ?? 'Checksum failed' });
        }, { timeoutMs: 5000, label: 'Luhn Validator' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'iban-validator',
        name: 'IBAN Validator',
        description: 'Validate IBAN structure, country length, and MOD-97 checksum (format check only, account existence is not checked)',
        category: 'developer',
        keywords: ['iban', 'bank', 'swift', 'mod97', 'validate', 'account'],
        recipeCompatible: false,
        inputs: [{ sensitive: true, name: 'text', type: 'text', label: 'IBAN', placeholder: 'GB29 NWBK 6016 1331 9268 19', required: true, validation: { maxLength: 46 } }],
        execute: async (inputs) => wrapTool(() => {
            const result = validateIban(S(inputs.text));
            return result.valid
                ? reportResult('Valid IBAN', { Country: result.country, ...(result.expectedLength ? { 'Expected Length': result.expectedLength } : {}) })
                : reportResult('Invalid IBAN', { Country: result.country, ...(result.expectedLength ? { 'Expected Length': result.expectedLength } : {}), Reason: result.reason ?? 'Checksum failed' });
        }, { timeoutMs: 5000, label: 'IBAN Validator' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'datetime-parser',
        name: 'Date/Time Parser',
        description: 'Parse a human date/time string (ISO 8601, RFC 2822, log formats, slash dates — interpreted as UTC) into epoch and ISO forms',
        category: 'developer',
        keywords: ['date', 'time', 'datetime', 'epoch', 'timestamp', 'parse', 'log', 'rfc2822'],
        inputs: [{ name: 'text', type: 'text', label: 'Date/Time String', placeholder: '2024-01-15T10:30:00Z or 15/Jan/2024:10:30:00', required: true, validation: { maxLength: 200 } }],
        execute: async (inputs) => wrapTool(() => {
            const result = parseDateTime(S(inputs.text));
            return reportResult('Parsed date/time (UTC)', {
                'Matched Format': result.format,
                'Unix (seconds)': result.epochSeconds,
                'Unix (milliseconds)': result.epochMs,
                'ISO 8601 (UTC)': result.iso,
                'RFC 2822 (UTC)': result.rfc2822,
            });
        }, { timeoutMs: 5000, label: 'Date/Time Parser' }),
    },
];

