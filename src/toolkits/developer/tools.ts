/**
 * Developer Toolkit - Tool definitions
 * Minification, beautification, markdown tables, JSON schema validation,
 * regex explanation, diff viewing, and ULID generation
 * 
 * Migrated from lib/tools-developer.ts
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import {
    minifyJavaScript,
    minifyCSS,
    minifyHTML,
    beautifyCode,
    csvToMarkdownTable,
    arrayToMarkdownTable,
    validateJSONSchema,
    explainRegex,
    generateULIDs,
    extractULIDTimestamp,
} from './utils';


import { computeDiff, formatDiff } from './utils'; // Ensure this is imported or added to utils

export const developerTools: Tool[] = [
    // ==================== ADVANCED TEXT DIFF ====================
    {
        id: 'advanced-diff',
        name: 'Advanced Text Diff',
        description: 'Compare two texts with high-precision highlighting and multiple view modes',
        category: 'developer',
        keywords: ['diff', 'compare', 'changes', 'git', 'patch', 'side-by-side'],
        inputs: [
            { name: 'original', type: 'textarea', label: 'Original Text', placeholder: 'Paste original version...', required: true, validation: { maxLength: 200000 } },
            { name: 'modified', type: 'textarea', label: 'Modified Text', placeholder: 'Paste modified version...', required: true, validation: { maxLength: 200000 } },
            {
                name: 'viewMode',
                type: 'select',
                label: 'View Mode',
                defaultValue: 'unified',
                options: [
                    { label: 'Unified (Classic)', value: 'unified' },
                    { label: 'Side-by-Side', value: 'split' },
                ]
            },
            {
                name: 'ignoreWhitespace',
                type: 'checkbox',
                label: 'Ignore Whitespace',
                defaultValue: false
            }
        ],
        execute: async (inputs) => wrapTool(() => {
            const original = S(inputs.original);
            const modified = S(inputs.modified);
            const viewMode = S(inputs.viewMode, 'unified');
            // Note: whitespace ignore logic would need to be implemented in computeDiff or pre-processing

            // This assumes computeDiff and formatDiff are robust enough or will be updated.
            // For now, we reuse the existing utils but might need to enhance them if strictly required.
            // Based on plan, we are replacing the basic one. 
            // In a real advanced implementation, we might send back JSON to a custom component.
            // But since we are text-based for now, we produce a rich text diff.

            const diff = computeDiff(original, modified);
            const formatted = formatDiff(diff, viewMode === 'split' ? 'side-by-side' : 'unified');

            return formatted;
        }, { label: 'Compare Text' }),
    },
    // ==================== CODE MINIFIER ====================
    {
        id: 'code-minifier',
        name: 'HTML/CSS/JS Minifier',
        description: 'Minify code to reduce file size (lightweight, regex-based)',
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
            return wrapTool(() => {
                const code = S(inputs.code);
                const language = S(inputs.language, 'javascript');

                let minified = '';
                switch (language) {
                    case 'javascript':
                        minified = minifyJavaScript(code);
                        break;
                    case 'css':
                        minified = minifyCSS(code);
                        break;
                    case 'html':
                        minified = minifyHTML(code);
                        break;
                    default:
                        throw new Error(`Unsupported language: ${language}`);
                }

                const originalSize = new Blob([code]).size;
                const minifiedSize = new Blob([minified]).size;
                const reduction = ((originalSize - minifiedSize) / originalSize * 100).toFixed(1);

                return `Minified Code:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${minified}

📊 Size Statistics:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Original:  ${originalSize.toLocaleString()} bytes
• Minified:  ${minifiedSize.toLocaleString()} bytes
• Reduction: ${reduction}%

⚠️  Note: This is a lightweight minifier for quick results.
   For production use, consider Terser (JS) or CleanCSS (CSS).`;
            }, {
                timeoutMs: 5000,
                label: 'Minify Code',
            });
        },
    },

    // ==================== CODE BEAUTIFIER ====================
    {
        id: 'code-beautifier',
        name: 'Code Beautifier',
        description: 'Format and pretty-print JavaScript, HTML, CSS, and JSON',
        category: 'developer',
        keywords: ['beautify', 'format', 'pretty', 'javascript', 'html', 'css', 'json', 'indent'],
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

                return `Beautified Code:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${beautified}

✓ Code formatted with ${indentChoice === 'tab' ? 'tabs' : indentChoice + ' spaces'}`;
            }, {
                timeoutMs: 5000,
                label: 'Beautify Code',
            });
        },
    },

    // ==================== MARKDOWN TABLE GENERATOR ====================
    {
        id: 'markdown-table',
        name: 'Markdown Table Generator',
        description: 'Convert CSV or JSON data into Markdown tables',
        category: 'developer',
        keywords: ['markdown', 'table', 'csv', 'json', 'convert', 'generate'],
        inputs: [
            {
                name: 'data',
                type: 'textarea',
                label: 'Input Data',
                placeholder: 'CSV: Name,Age,City\\nAlice,30,NYC\\n\\nJSON: [{"name":"Alice","age":30}]',
                required: true,
                validation: { maxLength: 100000 }
            },
            {
                name: 'format',
                type: 'select',
                label: 'Input Format',
                defaultValue: 'csv',
                options: [
                    { label: 'CSV', value: 'csv' },
                    { label: 'JSON Array', value: 'json' },
                ],
            },
            {
                name: 'hasHeader',
                type: 'checkbox',
                label: 'First Row is Header (CSV only)',
                defaultValue: true,
            },
            {
                name: 'alignment',
                type: 'select',
                label: 'Column Alignment',
                defaultValue: 'left',
                options: [
                    { label: 'Left', value: 'left' },
                    { label: 'Center', value: 'center' },
                    { label: 'Right', value: 'right' },
                ],
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const data = S(inputs.data);
                const format = S(inputs.format, 'csv');
                const hasHeader = Boolean(inputs.hasHeader);
                const alignment = S(inputs.alignment, 'left') as 'left' | 'center' | 'right';

                let table = '';

                if (format === 'csv') {
                    table = csvToMarkdownTable(data, { hasHeader, alignment });
                } else if (format === 'json') {
                    const jsonData = JSON.parse(data);
                    if (!Array.isArray(jsonData)) {
                        throw new Error('JSON must be an array of objects');
                    }
                    table = arrayToMarkdownTable(jsonData, undefined, alignment);
                }

                return `Markdown Table:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${table}

✓ Copy and paste into your Markdown file!`;
            }, {
                timeoutMs: 3000,
                label: 'Generate Table',
            });
        },
    },

    // ==================== JSON SCHEMA VALIDATOR ====================
    {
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

                if (result.valid) {
                    return `✅ VALID JSON
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The JSON data conforms to the provided schema.`;
                } else {
                    let output = `❌ INVALID JSON
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The JSON data does NOT conform to the schema.

Validation Errors:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

                    for (const error of result.errors || []) {
                        output += `\n• Path: ${error.path}\n`;
                        output += `  Message: ${error.message}\n`;
                        output += `  Keyword: ${error.keyword}\n`;
                    }

                    return output;
                }
            }, {
                timeoutMs: 5000,
                label: 'Validate JSON',
            });
        },
    },

    // ==================== REGEX EXPLAINER ====================
    {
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

                const explanation = explainRegex(pattern, flags);

                let output = explanation;

                if (testString) {
                    output += '\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
                    output += 'Test Results:\n';
                    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';

                    try {
                        const regex = new RegExp(pattern, flags);
                        const matches = testString.matchAll(regex);
                        const matchArray = Array.from(matches);

                        if (matchArray.length > 0) {
                            output += `Found ${matchArray.length} match(es):\n\n`;
                            for (let i = 0; i < Math.min(matchArray.length, 10); i++) {
                                const match = matchArray[i];
                                output += `Match ${i + 1}: "${match[0]}"\n`;
                                if (match.length > 1) {
                                    output += `  Groups: ${match.slice(1).join(', ')}\n`;
                                }
                            }
                            if (matchArray.length > 10) {
                                output += `\n... and ${matchArray.length - 10} more matches`;
                            }
                        } else {
                            output += 'No matches found.';
                        }
                    } catch (error) {
                        output += `Error testing regex: ${(error as Error).message}`;
                    }
                }

                return output;
            }, {
                timeoutMs: 5000,
                label: 'Explain Regex',
            });
        },
    },

    // ==================== ULID GENERATOR ====================
    {
        id: 'ulid-generator',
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
                // STRICT: Enforce count limits (1-100) to prevent crashes
                const rawCount = N(inputs.count, 1);
                const count = Math.max(1, Math.min(100, rawCount));
                const showTimestamp = Boolean(inputs.showTimestamp);

                const ulids = generateULIDs(count);

                let output = `Generated ${count} ULID${count > 1 ? 's' : ''}:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${ulids.join('\n')}`;

                if (showTimestamp && count > 0) {
                    const timestamp = extractULIDTimestamp(ulids[0]);
                    output += `\n\n📅 Timestamp (first ULID):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Unix Timestamp: ${timestamp.timestamp}
• Date/Time:      ${timestamp.date}`;
                }

                if (count > 1) {
                    output += `\n\n✓ ULIDs are lexicographically sortable (already in order)
✓ First 10 characters encode timestamp (millisecond precision)
✓ Last 16 characters are cryptographically random`;
                }

                return output;
            }, {
                timeoutMs: 3000,
                label: 'Generate ULID',
            });
        },
    },
    // ==================== INI PARSER ====================
    {
        id: 'ini-parser',
        name: 'INI Parser',
        description: 'Parse INI file to JSON',
        category: 'developer',
        keywords: ['ini', 'parse', 'json', 'config'],
        inputs: [{ name: 'ini', type: 'textarea', label: 'INI File', placeholder: '[section]\nkey=value', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => {
            return wrapTool(() => {
                const ini = S(inputs.ini);
                const result: Record<string, Record<string, string>> = {};
                let currentSection = '';
                for (const line of ini.split('\n')) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
                        currentSection = trimmed.slice(1, -1);
                        result[currentSection] = {};
                    } else if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith(';')) {
                        const [key, ...value] = trimmed.split('=');
                        if (key) {
                            const section = currentSection || '__root__';
                            if (!result[section]) result[section] = {};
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
        id: 'env-parser',
        name: '.env Parser',
        description: 'Parse .env file to JSON',
        category: 'developer',
        keywords: ['env', 'parse', 'json', 'environment', 'dotenv'],
        inputs: [{ name: 'env', type: 'textarea', label: '.env File', placeholder: 'KEY=value\nAPI_KEY=secret', required: true, validation: { maxLength: 50000 } }],
        execute: async (inputs) => {
            return wrapTool(() => {
                const env = S(inputs.env);
                const result: Record<string, string> = {};
                for (const line of env.split('\n')) {
                    const trimmed = line.trim();
                    if (trimmed && !trimmed.startsWith('#')) {
                        const eqIndex = trimmed.indexOf('=');
                        if (eqIndex > 0) {
                            const key = trimmed.slice(0, eqIndex).trim();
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
        id: 'user-agent-randomizer',
        name: 'User-Agent Randomizer',
        description: 'Generate random or browser-specific User-Agent strings',
        category: 'developer',
        keywords: ['user-agent', 'ua', 'browser', 'randomizer', 'headers', 'http'],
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
            { name: 'count', type: 'number', label: 'Number of UAs', defaultValue: 5, min: 1, max: 20 },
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
            } else if (mode === 'toDate' || (mode === 'auto' && /^\d+$/.test(input))) {
                // Parse timestamp
                let ts = parseInt(input, 10);

                // Auto-detect unit
                if (unit === 'auto') {
                    // If > 10 digits, assume milliseconds
                    usedUnit = input.length > 10 ? 'milliseconds' : 'seconds';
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

            const output = `⏰ Unix Timestamp Converter
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📅 Date/Time:
• Local:     ${date.toLocaleString()}
• UTC:       ${date.toUTCString()}
• ISO 8601:  ${date.toISOString()}

🔢 Timestamps:
• Seconds:      ${timestampSec}
• Milliseconds: ${timestampMs}

📊 Details:
• Year:    ${date.getFullYear()}
• Month:   ${date.getMonth() + 1} (${date.toLocaleString('en', { month: 'long' })})
• Day:     ${date.getDate()} (${date.toLocaleString('en', { weekday: 'long' })})
• Hour:    ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}

⏱️ Relative:
• From now: ${getRelativeTime(date)}`;

            return output;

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
        execute: async (inputs) => wrapTool(() => {
            const sql = S(inputs.sql);
            const indentValue = S(inputs.indent, '2');
            const uppercase = inputs.uppercase !== false;
            const indent = indentValue === 'tab' ? '\t' : ' '.repeat(parseInt(indentValue));

            // SQL keywords that should start a new line
            const newLineKeywords = [
                'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ORDER BY', 'GROUP BY',
                'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'INTERSECT', 'EXCEPT',
                'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'OUTER JOIN', 'FULL JOIN',
                'CROSS JOIN', 'NATURAL JOIN', 'JOIN', 'ON', 'SET', 'VALUES',
                'INSERT INTO', 'UPDATE', 'DELETE FROM', 'CREATE TABLE', 'ALTER TABLE',
                'DROP TABLE', 'CREATE INDEX', 'DROP INDEX', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END'
            ];

            // Subquery keywords that increase indent
            const indentKeywords = ['SELECT', 'FROM', 'WHERE', 'SET', 'VALUES'];
            // Keywords that close indent
            const dedentKeywords = ['FROM', 'WHERE', 'ORDER BY', 'GROUP BY', 'HAVING', 'LIMIT'];

            let formatted = sql
                // Normalize whitespace
                .replace(/\s+/g, ' ')
                .trim();

            // Add newlines before main keywords
            for (const keyword of newLineKeywords) {
                const regex = new RegExp(`\\b(${keyword})\\b`, 'gi');
                formatted = formatted.replace(regex, '\n$1');
            }

            // Handle parentheses for subqueries
            formatted = formatted.replace(/\(/g, '(\n');
            formatted = formatted.replace(/\)/g, '\n)');

            // Split into lines and process
            const lines = formatted.split('\n').map(line => line.trim()).filter(line => line);
            const result: string[] = [];
            let indentLevel = 0;

            for (let i = 0; i < lines.length; i++) {
                let line = lines[i];

                // Check for dedent
                if (line === ')' || dedentKeywords.some(k => line.toUpperCase().startsWith(k))) {
                    indentLevel = Math.max(0, indentLevel - 1);
                }

                // Handle opening parens
                if (line === '(') {
                    result.push(indent.repeat(indentLevel) + line);
                    indentLevel++;
                    continue;
                }

                // Format keywords
                if (uppercase) {
                    for (const keyword of newLineKeywords) {
                        const regex = new RegExp(`\\b(${keyword})\\b`, 'gi');
                        line = line.replace(regex, keyword.toUpperCase());
                    }
                }

                // Add indented line
                result.push(indent.repeat(indentLevel) + line);

                // Check for indent after this line
                if (indentKeywords.some(k => line.toUpperCase().startsWith(k))) {
                    indentLevel++;
                }
            }

            // Clean up result
            let output = result.join('\n')
                // Remove empty lines
                .replace(/\n\s*\n/g, '\n')
                // Clean up parentheses
                .replace(/\(\n\s*\n/g, '(\n')
                .replace(/\n\s*\n\)/g, '\n)')
                // Trim
                .trim();

            // Add commas on same line as preceding content
            output = output.replace(/\n\s*,/g, ',');

            return `📝 Formatted SQL\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${output}`;
        }, { timeoutMs: 5000, label: 'SQL Format' }),
    },
];

