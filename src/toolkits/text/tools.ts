/**
 * Text Toolkit - Tool definitions
 * String manipulation, line sorting, and text analysis
 * 
 * Migrated from lib/tools-extended.ts stringTools and lib/tools.ts textTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { editDistance, graphemes, splitLines, StringUtils } from './utils';
import { artifactResult, reportResult } from '@/core/presentation';
import { TextUtilities } from './text-utils';

export const textTools: Tool[] = [
    // ==================== CASE CONVERTER ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'case-converter',
        name: 'Case Converter',
        description: 'Convert text to various cases',
        category: 'text',
        keywords: ['case', 'camel', 'snake', 'pascal', 'kebab', 'convert'],
        recipeCompatible: true,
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
            const caseType = S(inputs.caseType, 'camel');
            if (caseType === 'upper') return text.toUpperCase();
            if (caseType === 'lower') return text.toLowerCase();
            const words = text
                .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
                .replace(/([\p{Ll}\p{N}\p{M}])(\p{Lu})/gu, '$1 $2')
                .split(/[\s_-]+/u).filter(Boolean).map(word => word.toLowerCase());
            const capitalize = (word: string) => word.replace(/^./u, character => character.toUpperCase());
            switch (caseType) {
                case 'camel': return words.map((word, index) => index === 0 ? word : capitalize(word)).join('');
                case 'pascal': return words.map(capitalize).join('');
                case 'snake': return words.join('_');
                case 'kebab': return words.join('-');
                case 'screaming-snake': return words.join('_').toUpperCase();
                case 'title': return words.map(capitalize).join(' ');
                default: throw new Error('Choose a supported case');
            }
        }, { label: 'Case Convert' }),
    },
    // ==================== TEXT ANALYSIS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'text-analyze',
        outputLanguage: 'json',
        name: 'Text Analysis',
        description: 'Comprehensive text analysis: statistics, readability, character breakdown, and word frequency',
        category: 'text',
        keywords: ['analyze', 'statistics', 'count', 'words', 'frequency', 'readability', 'characters'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to analyze...', required: true, validation: { maxLength: 200000 } }],
        execute: async (inputs) => {
            try {
                const text = S(inputs.text);
                if (!text.trim()) throw new Error('Please enter some text to analyze');

                // Basic counts
                const chars = [...text].length;
                const charsNoSpaces = [...text.replace(/\s/g, '')].length;
                
                // Extract actual words (letters & digits, optionally with apostrophes/hyphens inside, e.g. "what's", "well-known")
                // Strips isolated punctuation like "." and separates trailing punctuation like "????????????"
                const rawWords = text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’\-][\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*/gu) ?? [];
                const words = rawWords.map(word => word.normalize('NFC').toLowerCase());
                const wordCount = words.length;

                const { lines } = splitLines(text);
                const lineCount = lines.length;
                const nonEmptyLines = lines.filter(l => l.trim().length > 0).length;
                const paragraphs = lines.join('\n').split(/\n\s*\n/).filter(p => p.trim().length > 0).length;
                const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0 && /[\p{L}\p{N}]/u.test(s)).length;

                // Character breakdown
                const letters = (text.match(/[\p{L}]/gu) || []).length;
                const digits = (text.match(/\p{Nd}/gu) || []).length;
                const spaces = (text.match(/\s/g) || []).length;
                const punctuation = (text.match(/[\p{P}]/gu) || []).length;
                const special = Math.max(0, charsNoSpaces - letters - digits - punctuation);
                const uppercase = (text.match(/[\p{Lu}]/gu) || []).length;
                const lowercase = (text.match(/[\p{Ll}]/gu) || []).length;

                // Word analysis
                const avgWordLength = wordCount > 0 ? (words.reduce((sum, w) => sum + [...w].length, 0) / wordCount) : 0;
                const longestWord = rawWords.reduce((longest, current) => [...current].length > [...longest].length ? current : longest, rawWords[0] || '');
                const shortestWord = rawWords.reduce((shortest, current) => [...current].length < [...shortest].length ? current : shortest, rawWords[0] || '');

                // Word frequency
                const wordFreq: Record<string, number> = Object.create(null);
                words.forEach(w => {
                    wordFreq[w] = (wordFreq[w] || 0) + 1;
                });
                const uniqueWords = Object.keys(wordFreq).length;
                const topWords = Object.entries(wordFreq)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 10)
                    .map(([word, count]) => ({ word, count }));

                // Text Structure & Complexity
                const avgSentenceLength = sentences > 0 ? wordCount / sentences : 0;
                const readingTimeMin = Math.ceil(wordCount / 200); // avg reading speed
                const speakingTimeMin = Math.ceil(wordCount / 150); // avg speaking speed

                // Syllable count approximation
                const countSyllables = (word: string): number => {
                    word = word.toLowerCase().replace(/[^a-z]/g, '');
                    if (word.length <= 3) return 1;
                    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
                    word = word.replace(/^y/, '');
                    const matches = word.match(/[aeiouy]{1,2}/g);
                    return matches ? matches.length : 1;
                };
                const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
                const avgSyllablesPerWord = wordCount > 0 ? totalSyllables / wordCount : 0;

                // Lexical Diversity & Complexity Analysis
                const lexicalDiversity = wordCount > 0 ? (uniqueWords / wordCount) * 100 : 0;

                const getComplexityLevel = (avgWordLen: number, avgSentLen: number): string => {
                    if (wordCount === 0) return 'Empty';
                    if (avgWordLen <= 4.8 && avgSentLen <= 15) return 'Simple';
                    if (avgWordLen <= 6.2 && avgSentLen <= 25) return 'Moderate';
                    if (avgWordLen <= 8.5 && avgSentLen <= 35) return 'Complex';
                    return 'Technical / Dense';
                };

                const complexityLevel = getComplexityLevel(avgWordLength, avgSentenceLength);

                const analysis = {
                    chars, charsNoSpaces, wordCount, uniqueWords, sentences, paragraphs, lineCount, nonEmptyLines,
                    readingTimeMin, speakingTimeMin, avgWordLength, avgSentenceLength, avgSyllablesPerWord,
                    lexicalDiversity, complexityLevel, letters, uppercase, lowercase, digits, spaces, punctuation,
                    special, longestWord, shortestWord, topWords,
                };
                return {
                    success: true,
                    output: JSON.stringify({ characterUnit: 'Unicode code points', ...analysis }, null, 2),
                    metadata: { textAnalysis: analysis },
                };
            } catch (error) {
                return { success: false, error: (error as Error).message };
            }
        },
    },

    // ==================== SORT LINES ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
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
            const { lines, join } = splitLines(text);
            if (order === 'random') {
                for (let index = lines.length - 1; index > 0; index--) {
                    const other = Math.floor(Math.random() * (index + 1));
                    [lines[index], lines[other]] = [lines[other], lines[index]];
                }
                return join(lines);
            }
            if (order === 'length') {
                return join(lines.map(line => ({ line, length: [...line].length }))
                    .sort((left, right) => left.length - right.length).map(item => item.line));
            }
            const collator = new Intl.Collator('en');
            return join(lines.sort((left, right) => order === 'desc' ? collator.compare(right, left) : collator.compare(left, right)));
        }, { timeoutMs: 3000, label: 'Sort Lines' }),
    },
    // ==================== REMOVE DUPLICATES ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'remove-duplicates',
        name: 'Remove Duplicate Lines',
        description: 'Remove duplicate lines from text',
        category: 'text',
        keywords: ['remove', 'duplicate', 'lines', 'unique'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'One line per entry', required: true, validation: { maxLength: 500000 } },
            { name: 'caseSensitive', type: 'checkbox', label: 'Case Sensitive', defaultValue: true }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.removeDuplicateLines(S(inputs.text), inputs.caseSensitive !== false), { timeoutMs: 3000, label: 'Remove Duplicates' }),
    },
    // ==================== REMOVE EMPTY LINES ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'remove-empty-lines',
        name: 'Remove Empty Lines',
        description: 'Remove empty lines from text',
        category: 'text',
        keywords: ['remove', 'empty', 'lines', 'blank'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Text with empty lines', required: true, validation: { maxLength: 500000 } },
            { name: 'trimLines', type: 'checkbox', label: 'Treat whitespace-only lines as empty', defaultValue: true }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.removeEmptyLines(S(inputs.text), inputs.trimLines !== false), { timeoutMs: 2000, label: 'Remove Empty' }),
    },
    // ==================== EXTRACT EMAILS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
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
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'regex-tester',
        name: 'Regex Tester',
        description: 'Test regular expressions with live matching, groups, and replace',
        category: 'text',
        keywords: ['regex', 'regexp', 'regular expression', 'test', 'match', 'replace', 'pattern'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to search...', required: true, validation: { maxLength: 100000 } },
            { name: 'pattern', type: 'text', label: 'Pattern', placeholder: 'e.g. \\b[A-Za-z]+\\b or (\\d{3})-(\\d{4})', required: true, validation: { maxLength: 1000 } },
            { name: 'flags', type: 'text', label: 'Flags', placeholder: 'g, i, m, s, u, y', defaultValue: 'gm' },
            { name: 'replace', type: 'text', label: 'Replace With (optional)', placeholder: 'Use $1, $2 for groups', validation: { maxLength: 10000 } },
            { name: 'replaceMatches', type: 'checkbox', label: 'Replace matches even if replacement is empty', defaultValue: false },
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

            if (inputs.replaceMatches === true || replaceWith) return text.replace(regex, replaceWith);
            const matches = regex.global ? text.matchAll(regex) : [regex.exec(text)].filter(match => match !== null);
            const values: string[] = [];
            const fields: Record<string, string | number> = {};
            for (const match of matches) {
                values.push(match[0]);
                if (values.length <= 10 && match.length > 1) {
                    fields[`Groups for match ${values.length}`] = JSON.stringify(match.slice(1));
                }
            }
            const output = values.join('\n');
            return artifactResult(output, 'Regex matches', { Matches: values.length, ...fields });
        }, { timeoutMs: 5000, label: 'Regex Tester' }),
    },
    // ==================== ADD LINE NUMBERS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'line-numbers-add',
        name: 'Add Line Numbers',
        description: 'Add line numbers to text',
        category: 'text',
        keywords: ['line', 'numbers', 'add', 'prefix'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Text to number', required: true, validation: { maxLength: 500000 } },
            { name: 'startFrom', type: 'number', label: 'Start From', defaultValue: 1, min: 0, max: 999999, validation: { required: true, type: 'number', min: 0, max: 999999 } }
        ],
        execute: async (inputs) => wrapTool(() => StringUtils.addLineNumbers(S(inputs.text), N(inputs.startFrom, 1)), { timeoutMs: 2000, label: 'Add Numbers' }),
    },
    // ==================== REVERSE LINES ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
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
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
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
        primaryInput: 'string1', inputKind: 'text',
        execution: 'worker',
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
            const left = graphemes(S(inputs.string1).normalize('NFC'));
            const right = graphemes(S(inputs.string2).normalize('NFC'));
            const distance = editDistance(left, right);
            const length = Math.max(left.length, right.length);
            const similarity = length === 0 ? 100 : (1 - distance / length) * 100;
            return reportResult('Text comparison', { 'Edit distance': distance, Similarity: `${similarity.toFixed(2)}%`, Unit: 'Grapheme clusters' });
        }, { timeoutMs: 5000, label: 'Levenshtein' }),
    },
    // ==================== RUN LENGTH ENCODE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'run-length-encode',
        outputFormat: 'code',
        outputLanguage: 'json',
        name: 'Run Length Encode',
        description: 'Encode runs of Unicode code points as unambiguous JSON pairs',
        category: 'text',
        keywords: ['compress', 'rle', 'encoding', 'run-length'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to compress...', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => wrapTool(() => TextUtilities.runLengthEncode(S(inputs.text)), { label: 'RLE Encode' }),
    },
    // ==================== CTF FLAG EXTRACTOR ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'flag-extractor',
        name: 'CTF Flag Extractor',
        description: 'Extract CTF flags (FLAG{}, CTF{}, HTB{}, etc.) from text',
        category: 'text',
        keywords: ['ctf', 'flag', 'extract', 'capture', 'htb', 'hackthebox', 'thm'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Paste text containing flags...', required: true, validation: { maxLength: 200000 } },
            { name: 'customPattern', type: 'text', label: 'Custom flag prefix (optional)', placeholder: 'CUSTOM{...}' },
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

            if (customPattern.trim()) {
                const prefix = customPattern.trim().replace(/\{.*$/, '');
                if (!prefix) throw new Error('Enter a custom flag prefix');
                const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                patterns.push(new RegExp(`${escaped}\\{[^}]+\\}`, 'gi'));
            }

            const flags: string[] = [];
            const seen = new Set<string>();

            for (const pattern of patterns) {
                const matches = text.match(pattern);
                if (matches) {
                    for (const match of matches) {
                        if (!seen.has(match)) {
                            seen.add(match);
                            flags.push(match);
                        }
                    }
                }
            }

            // Also try to find base64-encoded flags
            const base64Pattern = /[A-Za-z0-9+/]{8,}={0,2}/g;
            const base64Matches = text.match(base64Pattern) || [];
            for (const b64 of base64Matches) {
                try {
                    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(b64), char => char.charCodeAt(0)));
                    for (const pattern of patterns) {
                        const innerMatches = decoded.match(pattern);
                        if (innerMatches) {
                            for (const match of innerMatches) {
                                if (!seen.has(match)) {
                                    seen.add(match);
                                    flags.push(match);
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
    // ==================== FIND & REPLACE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'find-replace',
        name: 'Find & Replace',
        description: 'Search and replace text with support for regex and capture groups',
        category: 'text',
        keywords: ['find', 'replace', 'search', 'substitute', 'regex', 'sed'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to search...', required: true, validation: { maxLength: 500000 } },
            { name: 'find', type: 'text', label: 'Find', placeholder: 'Text or pattern to find', required: true, validation: { maxLength: 1000 } },
            { name: 'replace', type: 'text', label: 'Replace With', placeholder: 'Use $1 or $2 in regex mode', defaultValue: '', validation: { maxLength: 10000 } },
            { name: 'useRegex', type: 'checkbox', label: 'Use Regular Expression', defaultValue: false },
            { name: 'caseSensitive', type: 'checkbox', label: 'Case Sensitive', defaultValue: true },
            { name: 'replaceAll', type: 'checkbox', label: 'Replace All Occurrences', defaultValue: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const findPattern = S(inputs.find);
            const replaceWith = S(inputs.replace);
            const useRegex = inputs.useRegex === true;
            const caseSensitive = inputs.caseSensitive !== false;
            const replaceAll = inputs.replaceAll !== false;

            if (!findPattern) throw new Error('Find pattern is required');

            let searchPattern: string | RegExp;

            if (useRegex) {
                try {
                    const flags = (replaceAll ? 'g' : '') + (caseSensitive ? '' : 'i');
                    searchPattern = new RegExp(findPattern, flags);
                } catch (e) {
                    throw new Error(`Invalid regex: ${(e as Error).message}`);
                }
            } else {
                // For plain text, escape regex special characters
                const escapedPattern = findPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const flags = (replaceAll ? 'g' : '') + (caseSensitive ? '' : 'i');
                searchPattern = new RegExp(escapedPattern, flags);
            }

            const result = useRegex ? text.replace(searchPattern, replaceWith) : text.replace(searchPattern, () => replaceWith);
            return result;
        }, { timeoutMs: 5000, label: 'Find & Replace' }),
    },
    // ==================== CHARACTER SET DETECTION ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'charset-detect',
        name: 'Unicode Character Analysis',
        description: 'Analyze pasted text by Unicode code point and calculate its UTF-8 size',
        category: 'text',
        keywords: ['charset', 'encoding', 'unicode', 'utf8', 'ascii', 'detect', 'characters'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to analyze...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            if (!text) throw new Error('Input text is required');

            let ascii = 0;
            let latin1 = 0;
            let other = 0;
            let controls = 0;
            let whitespace = 0;
            let pictographs = 0;
            const blocks = [
                ['Latin Extended-A', 0x0100, 0x017F], ['Latin Extended-B', 0x0180, 0x024F],
                ['Greek and Coptic', 0x0370, 0x03FF], ['Cyrillic', 0x0400, 0x04FF],
                ['Hebrew', 0x0590, 0x05FF], ['Arabic', 0x0600, 0x06FF],
                ['Hiragana', 0x3040, 0x309F], ['Katakana', 0x30A0, 0x30FF],
                ['CJK Unified Ideographs', 0x4E00, 0x9FFF], ['Hangul Syllables', 0xAC00, 0xD7AF],
            ] as const;
            const blockCounts: Record<string, number> = {};
            for (const character of text) {
                const code = character.codePointAt(0)!;
                if (code < 128) ascii++;
                else if (code < 256) latin1++;
                else other++;
                if (/\p{Cc}/u.test(character)) controls++;
                if (/\p{White_Space}/u.test(character)) whitespace++;
                if (/\p{Extended_Pictographic}/u.test(character)) pictographs++;
                if (code > 255) {
                    const block = blocks.find(([, first, last]) => code >= first && code <= last);
                    if (block) blockCounts[block[0]] = (blockCounts[block[0]] ?? 0) + 1;
                }
            }
            return reportResult('Unicode character analysis', {
                'Code points': ascii + latin1 + other,
                'UTF-16 code units': text.length,
                'Bytes as UTF-8': new TextEncoder().encode(text).length,
                ASCII: ascii,
                'Latin-1 range U+0080–U+00FF': latin1,
                'Above U+00FF': other,
                'Control code points': controls,
                'Whitespace code points': whitespace,
                'Extended pictographs': pictographs,
                ...blockCounts,
                ...(text.startsWith('\uFEFF') ? { 'Leading code point': 'U+FEFF' } : {}),
            });
        }, { label: 'Charset Detection' }),
    },
];
