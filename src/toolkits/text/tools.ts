/**
 * Text Toolkit - Tool definitions
 * String manipulation, slug generation, lorem ipsum, line sorting, and text analysis
 * 
 * Migrated from lib/tools-extended.ts stringTools and lib/tools.ts textTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { StringUtils } from './utils';
import { TextUtilities } from './text-utils';
import { ParseUtils } from '@/lib/parse';
import { computeDiff, formatDiff, getDiffStats } from '@/toolkits/developer/utils';

export const textTools: Tool[] = [
    {
        id: 'slug-generator',
        name: 'Slug Generator',
        description: 'Generate URL-safe slugs from text',
        category: 'text',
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
        category: 'text',
        keywords: ['lorem', 'ipsum', 'placeholder', 'dummy', 'text'],
        inputs: [
            { name: 'paragraphs', type: 'number', label: 'Paragraphs', defaultValue: 3, min: 1, max: 15 },
            { name: 'wordsPerParagraph', type: 'number', label: 'Words per Paragraph', defaultValue: 50, min: 10, max: 500 }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.generateLoremIpsum(N(inputs.paragraphs, 3), N(inputs.wordsPerParagraph, 50)), { timeoutMs: 2000, label: 'Lorem Ipsum' }),
    },
    {
        id: 'sort-lines',
        name: 'Sort Lines',
        description: 'Sort text lines in various orders (A-Z, Z-A, by length, random)',
        category: 'text',
        keywords: ['sort', 'lines', 'alphabetical', 'order', 'length', 'random'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'One line per entry', required: true },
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
    {
        id: 'reverse-lines',
        name: 'Reverse Lines',
        description: 'Reverse the order of lines',
        category: 'text',
        keywords: ['reverse', 'lines', 'flip'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'One line per entry', required: true }],
        execute: async (inputs) => wrapTool(() => StringUtils.reverseLines(S(inputs.text)), { timeoutMs: 2000, label: 'Reverse Lines' }),
    },
    {
        id: 'remove-duplicates',
        name: 'Remove Duplicate Lines',
        description: 'Remove duplicate lines from text',
        category: 'text',
        keywords: ['remove', 'duplicate', 'lines', 'unique'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'One line per entry', required: true },
            { name: 'caseSensitive', type: 'checkbox', label: 'Case Sensitive', defaultValue: true }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.removeDuplicateLines(S(inputs.text), inputs.caseSensitive !== false), { timeoutMs: 3000, label: 'Remove Duplicates' }),
    },
    {
        id: 'remove-empty-lines',
        name: 'Remove Empty Lines',
        description: 'Remove empty lines from text',
        category: 'text',
        keywords: ['remove', 'empty', 'lines', 'blank'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Text with empty lines', required: true },
            { name: 'trimLines', type: 'checkbox', label: 'Trim Whitespace', defaultValue: true }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.removeEmptyLines(S(inputs.text), inputs.trimLines !== false), { timeoutMs: 2000, label: 'Remove Empty' }),
    },
    {
        id: 'levenshtein-distance',
        name: 'Levenshtein Distance',
        description: 'Calculate edit distance between two strings',
        category: 'text',
        keywords: ['levenshtein', 'distance', 'similarity', 'diff'],
        inputs: [
            { name: 'string1', type: 'textarea', label: 'String 1', placeholder: 'First string', required: true },
            { name: 'string2', type: 'textarea', label: 'String 2', placeholder: 'Second string', required: true }
        ],
        execute: async (inputs) => wrapTool(() => {
            const distance = StringUtils.levenshteinDistance(S(inputs.string1), S(inputs.string2));
            const similarity = StringUtils.similarity(S(inputs.string1), S(inputs.string2));
            return `Distance: ${distance}\nSimilarity: ${similarity.toFixed(2)}%`;
        }, { timeoutMs: 5000, label: 'Levenshtein' }),
    },
    {
        id: 'line-numbers-add',
        name: 'Add Line Numbers',
        description: 'Add line numbers to text',
        category: 'text',
        keywords: ['line', 'numbers', 'add', 'prefix'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Text to number', required: true },
            { name: 'startFrom', type: 'number', label: 'Start From', defaultValue: 1, min: 0 }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.addLineNumbers(S(inputs.text), N(inputs.startFrom, 1)), { timeoutMs: 2000, label: 'Add Numbers' }),
    },
    // Additional tools from textTools
    {
        id: 'text-analyze',
        name: 'Text Analysis',
        description: 'Analyze text for statistics, word count, reading time, and character frequency',
        category: 'text',
        keywords: ['analyze', 'statistics', 'count', 'words', 'frequency'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to analyze...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const analysis = TextUtilities.analyzeText(S(inputs.text));
            return `📊 Text Analysis\n• Characters: ${analysis.characters}\n• Words: ${analysis.words}\n• Lines: ${analysis.lines}\n• Sentences: ${analysis.sentences}\n• Reading time: ${analysis.readingTime} min`;
        }, { label: 'Text Analyze' }),
    },
    {
        id: 'text-reverse',
        name: 'Reverse Text',
        description: 'Reverse the order of characters in text',
        category: 'text',
        keywords: ['reverse', 'backwards', 'flip'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to reverse...', required: true }],
        execute: async (inputs) => wrapTool(() => TextUtilities.reverseText(S(inputs.text)), { label: 'Text Reverse' }),
    },
    {
        id: 'run-length-encode',
        name: 'Run Length Encode',
        description: 'Compress text using run-length encoding',
        category: 'text',
        keywords: ['compress', 'rle', 'encoding', 'run-length'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true }],
        execute: async (inputs) => wrapTool(() => TextUtilities.runLengthEncode(S(inputs.text)), { label: 'RLE Encode' }),
    },
    {
        id: 'extract-emails',
        name: 'Extract Emails',
        description: 'Extract email addresses from text',
        category: 'text',
        keywords: ['extract', 'email', 'addresses', 'find'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text containing email addresses...', required: true },
            {
                name: 'outputDelimiter', type: 'select', label: 'Output Delimiter', defaultValue: '\n', options: [
                    { label: 'Newline', value: '\n' }, { label: 'Comma', value: ', ' }, { label: 'Space', value: ' ' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const emails = TextUtilities.extractEmails(S(inputs.text));
            return emails.length > 0 ? `Found ${emails.length} email(s):\n${emails.join(S(inputs.outputDelimiter, '\n'))}` : 'No email addresses found.';
        }, { label: 'Extract Emails' }),
    },
    {
        id: 'text-diff',
        name: 'Text Diff',
        description: 'Compare two texts with visual diff highlighting',
        category: 'text',
        keywords: ['diff', 'compare', 'changes', 'git', 'patch'],
        inputs: [
            { name: 'text1', type: 'textarea', label: 'Original Text', placeholder: 'First version...', required: true },
            { name: 'text2', type: 'textarea', label: 'Modified Text', placeholder: 'Second version...', required: true },
            {
                name: 'format', type: 'select', label: 'Display Format', defaultValue: 'unified', options: [
                    { label: 'Unified (Git-style)', value: 'unified' }, { label: 'Side-by-Side', value: 'side-by-side' }, { label: 'Inline', value: 'inline' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const diff = computeDiff(S(inputs.text1), S(inputs.text2));
            const stats = getDiffStats(diff);
            const formatted = formatDiff(diff, S(inputs.format, 'unified') as 'unified' | 'side-by-side' | 'inline');
            return `${formatted}\n\n📊 Stats: +${stats.added} -${stats.removed} ~${(stats.similarity * 100).toFixed(1)}% similar`;
        }, { label: 'Text Diff' }),
    },
    {
        id: 'json-format',
        name: 'JSON Format',
        description: 'Pretty-print JSON with configurable indentation',
        category: 'text',
        keywords: ['json', 'format', 'pretty', 'beautify'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON to format...', required: true },
            { name: 'indent', type: 'number', label: 'Indent Spaces', defaultValue: 2, min: 0, max: 10 },
        ],
        execute: async (inputs) => wrapTool(() => ParseUtils.formatJson(S(inputs.text), N(inputs.indent, 2)), { label: 'JSON Format' }),
    },
    {
        id: 'json-minify',
        name: 'JSON Minify',
        description: 'Minify JSON by removing whitespace',
        category: 'text',
        keywords: ['json', 'minify', 'compact'],
        inputs: [{ name: 'text', type: 'textarea', label: 'JSON Input', placeholder: 'Paste JSON to minify...', required: true }],
        execute: async (inputs) => wrapTool(() => ParseUtils.minifyJson(S(inputs.text)), { label: 'JSON Minify' }),
    },
    {
        id: 'xml-format',
        name: 'XML Format',
        description: 'Pretty-print XML',
        category: 'text',
        keywords: ['xml', 'format', 'pretty', 'beautify'],
        inputs: [{ name: 'text', type: 'textarea', label: 'XML Input', placeholder: 'Paste XML to format...', required: true }],
        execute: async (inputs) => wrapTool(() => ParseUtils.formatXml(S(inputs.text)), { label: 'XML Format' }),
    },
    {
        id: 'case-converter',
        name: 'Case Converter',
        description: 'Convert text to various cases',
        category: 'text',
        keywords: ['case', 'camel', 'snake', 'pascal', 'kebab', 'convert'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input', placeholder: 'hello world', required: true },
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
    {
        id: 'regex-tester',
        name: 'Regex Tester',
        description: 'Test a regular expression against input text',
        category: 'text',
        keywords: ['regex', 'regexp', 'regular expression', 'test'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to search...', required: true },
            { name: 'pattern', type: 'text', label: 'Pattern', placeholder: 'e.g. \\b[A-Za-z]+\\b', required: true },
            { name: 'flags', type: 'text', label: 'Flags', placeholder: 'gim', defaultValue: 'g' },
        ],
        execute: async (inputs) => wrapTool(() => {
            const regex = new RegExp(S(inputs.pattern), S(inputs.flags, 'g'));
            const matches = [...S(inputs.text).matchAll(regex)];
            if (matches.length === 0) return 'No matches found.';
            const lines = [`Matches found: ${matches.length}`];
            matches.forEach((m, i) => {
                lines.push(`${i + 1}. ${m[0]}`);
                if (m.length > 1) lines.push(`   groups: ${JSON.stringify(m.slice(1))}`);
            });
            return lines.join('\n');
        }, { timeoutMs: 5000, label: 'Regex Tester' }),
    },
];
