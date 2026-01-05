/**
 * Text Toolkit - Tool definitions
 * String manipulation, line sorting, and text analysis
 * 
 * Migrated from lib/tools-extended.ts stringTools and lib/tools.ts textTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { StringUtils } from './utils';
import { TextUtilities } from './text-utils';



export const textTools: Tool[] = [
    // ==================== CASE CONVERTER ====================
    {
        id: 'case-converter',
        name: 'Case Converter',
        description: 'Convert text to various cases',
        category: 'text',
        keywords: ['case', 'camel', 'snake', 'pascal', 'kebab', 'convert'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input', placeholder: 'hello world', required: true, validation: { maxLength: 100000 } },
            {
                name: 'caseType', type: 'select', label: 'Convert To', defaultValue: 'camel', options: [
                    { label: 'camelCase', value: 'camel' },
                    { label: 'PascalCase', value: 'pascal' },
                    { label: 'snake_case', value: 'snake' },
                    { label: 'kebab-case', value: 'kebab' },
                    { label: 'CONSTANT_CASE', value: 'screaming-snake' },
                    { label: 'Title Case', value: 'title' },
                    { label: 'UPPERCASE', value: 'upper' },
                    { label: 'lowercase', value: 'lower' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const caseType = S(inputs.caseType, 'lower');
            const words = text.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').toLowerCase().split(/\s+/).filter(Boolean);
            switch (caseType) {
                case 'camel': return words.map((w, i) => i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)).join('');
                case 'pascal': return words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
                case 'snake': return words.join('_');
                case 'kebab': return words.join('-');
                case 'screaming-snake': return words.join('_').toUpperCase();
                case 'title': return words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                case 'upper': return text.toUpperCase();
                default: return text.toLowerCase();
            }
        }, { label: 'Case Convert' }),
    },
    // ==================== TEXT ANALYSIS ====================
    {
        id: 'text-analyze',
        name: 'Text Analysis',
        description: 'Analyze text for statistics, word count, reading time, and character frequency',
        category: 'text',
        keywords: ['analyze', 'statistics', 'count', 'words', 'frequency'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to analyze...', required: true, validation: { maxLength: 200000 } }],
        execute: async (inputs) => wrapTool(() => {
            const analysis = TextUtilities.analyzeText(S(inputs.text));
            return `${analysis.characters},${analysis.words},${analysis.lines},${analysis.sentences},${analysis.readingTime}`;
        }, { label: 'Text Analyze' }),
    },

    // ==================== SORT LINES ====================
    {
        id: 'sort-lines',
        name: 'Sort Lines',
        description: 'Sort text lines in various orders (A-Z, Z-A, by length, random)',
        category: 'text',
        keywords: ['sort', 'lines', 'alphabetical', 'order', 'length', 'random'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'One line per entry', required: true, validation: { maxLength: 500000 } },
            {
                name: 'order', type: 'select', label: 'Sort Order', defaultValue: 'asc', options: [
                    { label: 'A-Z (Ascending)', value: 'asc' },
                    { label: 'Z-A (Descending)', value: 'desc' },
                    { label: 'By Length (Shortest First)', value: 'length' },
                    { label: 'Random', value: 'random' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const order = S(inputs.order, 'asc');
            const lines = text.split('\n');
            switch (order) {
                case 'desc': return lines.sort((a, b) => b.localeCompare(a)).join('\n');
                case 'length': return lines.sort((a, b) => a.length - b.length).join('\n');
                case 'random': return lines.sort(() => Math.random() - 0.5).join('\n');
                default: return lines.sort((a, b) => a.localeCompare(b)).join('\n');
            }
        }, { timeoutMs: 3000, label: 'Sort Lines' }),
    },
    // ==================== REMOVE DUPLICATES ====================
    {
        id: 'remove-duplicates',
        name: 'Remove Duplicate Lines',
        description: 'Remove duplicate lines from text',
        category: 'text',
        keywords: ['remove', 'duplicate', 'lines', 'unique'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'One line per entry', required: true, validation: { maxLength: 500000 } },
            { name: 'caseSensitive', type: 'checkbox', label: 'Case Sensitive', defaultValue: true }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.removeDuplicateLines(S(inputs.text), inputs.caseSensitive !== false), { timeoutMs: 3000, label: 'Remove Duplicates' }),
    },
    // ==================== REMOVE EMPTY LINES ====================
    {
        id: 'remove-empty-lines',
        name: 'Remove Empty Lines',
        description: 'Remove empty lines from text',
        category: 'text',
        keywords: ['remove', 'empty', 'lines', 'blank'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Text with empty lines', required: true, validation: { maxLength: 500000 } },
            { name: 'trimLines', type: 'checkbox', label: 'Trim Whitespace', defaultValue: true }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.removeEmptyLines(S(inputs.text), inputs.trimLines !== false), { timeoutMs: 2000, label: 'Remove Empty' }),
    },
    // ==================== EXTRACT EMAILS ====================
    {
        id: 'extract-emails',
        name: 'Extract Emails',
        description: 'Extract email addresses from text',
        category: 'text',
        keywords: ['extract', 'email', 'addresses', 'find'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text containing email addresses...', required: true, validation: { maxLength: 200000 } },
            {
                name: 'outputDelimiter', type: 'select', label: 'Output Delimiter', defaultValue: '\n', options: [
                    { label: 'Newline', value: '\n' }, { label: 'Comma', value: ', ' }, { label: 'Space', value: ' ' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const emails = TextUtilities.extractEmails(S(inputs.text));
            return emails.join(S(inputs.outputDelimiter, '\n'));
        }, { label: 'Extract Emails' }),
    },
    // ==================== REGEX TESTER ====================
    {
        id: 'regex-tester',
        name: 'Regex Tester',
        description: 'Test regular expressions with live matching, groups, and replace',
        category: 'text',
        keywords: ['regex', 'regexp', 'regular expression', 'test', 'match', 'replace', 'pattern'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to search...', required: true, validation: { maxLength: 100000 } },
            { name: 'pattern', type: 'text', label: 'Pattern', placeholder: 'e.g. \\b[A-Za-z]+\\b or (\\d{3})-(\\d{4})', required: true, validation: { maxLength: 1000 } },
            { name: 'flags', type: 'text', label: 'Flags', placeholder: 'g, i, m, s, u, y', defaultValue: 'gm' },
            { name: 'replace', type: 'text', label: 'Replace With (optional)', placeholder: 'Use $1, $2 for groups' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const pattern = S(inputs.pattern);
            const flags = S(inputs.flags, 'gm');
            const replaceWith = S(inputs.replace);

            let regex: RegExp;
            try {
                regex = new RegExp(pattern, flags);
            } catch (e) {
                throw new Error(`Invalid regex: ${(e as Error).message}`);
            }

            // Find all matches
            const globalRegex = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
            const matches = [...text.matchAll(globalRegex)];

            // If replace pattern provided, return replaced text
            if (replaceWith && matches.length > 0) {
                return text.replace(regex, replaceWith);
            }

            // Otherwise return matches
            if (matches.length === 0) {
                return '';
            }

            return matches.map(m => m[0]).join('\n');
        }, { timeoutMs: 5000, label: 'Regex Tester' }),
    },
    // ==================== ADD LINE NUMBERS ====================
    {
        id: 'line-numbers-add',
        name: 'Add Line Numbers',
        description: 'Add line numbers to text',
        category: 'text',
        keywords: ['line', 'numbers', 'add', 'prefix'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Text to number', required: true, validation: { maxLength: 500000 } },
            { name: 'startFrom', type: 'number', label: 'Start From', defaultValue: 1, min: 0, max: 999999, validation: { type: 'number', min: 0, max: 999999 } }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.addLineNumbers(S(inputs.text), N(inputs.startFrom, 1)), { timeoutMs: 2000, label: 'Add Numbers' }),
    },
    // ==================== REVERSE LINES ====================
    {
        id: 'reverse-lines',
        name: 'Reverse Lines',
        description: 'Reverse the order of lines',
        category: 'text',
        keywords: ['reverse', 'lines', 'flip'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'One line per entry', required: true, validation: { maxLength: 500000 } }],
        execute: async (inputs) => wrapTool(() => StringUtils.reverseLines(S(inputs.text)), { timeoutMs: 2000, label: 'Reverse Lines' }),
    },
    // ==================== REVERSE TEXT ====================
    {
        id: 'text-reverse',
        name: 'Reverse Text',
        description: 'Reverse the order of characters in text',
        category: 'text',
        keywords: ['reverse', 'backwards', 'flip'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to reverse...', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => wrapTool(() => TextUtilities.reverseText(S(inputs.text)), { label: 'Text Reverse' }),
    },
    // ==================== LEVENSHTEIN DISTANCE ====================
    {
        id: 'levenshtein-distance',
        name: 'Levenshtein Distance',
        description: 'Calculate edit distance between two strings',
        category: 'text',
        keywords: ['levenshtein', 'distance', 'similarity', 'diff'],
        inputs: [
            { name: 'string1', type: 'textarea', label: 'String 1', placeholder: 'First string', required: true, validation: { maxLength: 10000 } },
            { name: 'string2', type: 'textarea', label: 'String 2', placeholder: 'Second string', required: true, validation: { maxLength: 10000 } }
        ],
        execute: async (inputs) => wrapTool(() => {
            const distance = StringUtils.levenshteinDistance(S(inputs.string1), S(inputs.string2));
            const similarity = StringUtils.similarity(S(inputs.string1), S(inputs.string2));
            return `${distance},${similarity.toFixed(2)}`;
        }, { timeoutMs: 5000, label: 'Levenshtein' }),
    },
    // ==================== RUN LENGTH ENCODE ====================
    {
        id: 'run-length-encode',
        name: 'Run Length Encode',
        description: 'Compress text using run-length encoding',
        category: 'text',
        keywords: ['compress', 'rle', 'encoding', 'run-length'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => wrapTool(() => TextUtilities.runLengthEncode(S(inputs.text)), { label: 'RLE Encode' }),
    },
    // ==================== CTF FLAG EXTRACTOR ====================
    {
        id: 'flag-extractor',
        name: 'CTF Flag Extractor',
        description: 'Extract CTF flags (FLAG{}, CTF{}, HTB{}, etc.) from text',
        category: 'text',
        keywords: ['ctf', 'flag', 'extract', 'capture', 'htb', 'hackthebox', 'thm'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Paste text containing flags...', required: true, validation: { maxLength: 200000 } },
            { name: 'customPattern', type: 'text', label: 'Custom Pattern (optional)', placeholder: 'CUSTOM{...}' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const customPattern = S(inputs.customPattern);

            // Common CTF flag patterns
            const patterns = [
                /flag\{[^}]+\}/gi,
                /ctf\{[^}]+\}/gi,
                /htb\{[^}]+\}/gi,
                /thm\{[^}]+\}/gi,
                /picoctf\{[^}]+\}/gi,
                /cyctfs\{[^}]+\}/gi,
                /root\{[^}]+\}/gi,
                /user\{[^}]+\}/gi,
                /key\{[^}]+\}/gi,
                /secret\{[^}]+\}/gi,
                /password\{[^}]+\}/gi,
                /hash\{[^}]+\}/gi,
            ];

            // Add custom pattern if provided
            if (customPattern) {
                try {
                    const prefix = customPattern.replace(/\{.*$/, '');
                    const customRegex = new RegExp(`${prefix}\\{[^}]+\\}`, 'gi');
                    patterns.push(customRegex);
                } catch {
                    // Invalid pattern, skip
                }
            }

            const flags: string[] = [];
            const seen = new Set<string>();

            for (const pattern of patterns) {
                const matches = text.match(pattern);
                if (matches) {
                    for (const match of matches) {
                        if (!seen.has(match.toLowerCase())) {
                            seen.add(match.toLowerCase());
                            flags.push(match);
                        }
                    }
                }
            }

            // Also try to find base64-encoded flags
            const base64Pattern = /[A-Za-z0-9+/]{20,}={0,2}/g;
            const base64Matches = text.match(base64Pattern) || [];
            for (const b64 of base64Matches) {
                try {
                    const decoded = atob(b64);
                    for (const pattern of patterns) {
                        const innerMatches = decoded.match(pattern);
                        if (innerMatches) {
                            for (const match of innerMatches) {
                                if (!seen.has(match.toLowerCase())) {
                                    seen.add(match.toLowerCase());
                                    flags.push(`${match} (from Base64: ${b64.substring(0, 20)}...)`);
                                }
                            }
                        }
                    }
                } catch {
                    // Not valid base64, skip
                }
            }

            if (flags.length === 0) {
                return '';
            }

            return flags.join('\n');
        }, { label: 'Flag Extractor' }),
    },
];
