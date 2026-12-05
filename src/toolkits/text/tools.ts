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
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'text-analyze',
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
                const chars = text.length;
                const charsNoSpaces = text.replace(/\s/g, '').length;
                
                // Extract actual words (letters & digits, optionally with apostrophes/hyphens inside, e.g. "what's", "well-known")
                // Strips isolated punctuation like "." and separates trailing punctuation like "????????????"
                const rawWords = text.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || [];
                const words = rawWords.map(w => w.toLowerCase());
                const wordCount = words.length;

                const lines = text.split('\n');
                const lineCount = lines.length;
                const nonEmptyLines = lines.filter(l => l.trim().length > 0).length;
                const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;
                const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0 && /[\p{L}\p{N}]/u.test(s)).length;

                // Character breakdown
                const letters = (text.match(/[\p{L}]/gu) || []).length;
                const digits = (text.match(/\d/g) || []).length;
                const spaces = (text.match(/\s/g) || []).length;
                const punctuation = (text.match(/[\p{P}]/gu) || []).length;
                const special = Math.max(0, charsNoSpaces - letters - digits - punctuation);
                const uppercase = (text.match(/[\p{Lu}]/gu) || []).length;
                const lowercase = (text.match(/[\p{Ll}]/gu) || []).length;

                // Word analysis
                const avgWordLength = wordCount > 0 ? (words.reduce((sum, w) => sum + w.length, 0) / wordCount) : 0;
                const longestWord = rawWords.reduce((longest, current) => current.length > longest.length ? current : longest, rawWords[0] || '');
                const shortestWord = rawWords.reduce((shortest, current) => current.length < shortest.length ? current : shortest, rawWords[0] || '');

                // Word frequency
                const wordFreq: Record<string, number> = {};
                words.forEach(w => {
                    wordFreq[w] = (wordFreq[w] || 0) + 1;
                });
                const uniqueWords = Object.keys(wordFreq).length;
                const topWords = Object.entries(wordFreq)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 10)
                    .map(([word, count]) => `${word} (${count})`);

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

                // Build clean text output (uses dynamic \n\n separators)
                const output: string[] = [];

                const addSection = (title: string, content: string[]) => {
                    output.push('');
                    output.push(title);
                    content.forEach(line => output.push(line));
                };

                // Header without static space padding
                output.push('TEXT ANALYSIS');

                // Basic Statistics
                addSection('BASIC STATISTICS', [
                    `  Characters (with spaces):  ${chars.toLocaleString()}`,
                    `  Characters (no spaces):    ${charsNoSpaces.toLocaleString()}`,
                    `  Words:                     ${wordCount.toLocaleString()}`,
                    `  Unique Words:              ${uniqueWords.toLocaleString()}`,
                    `  Sentences:                 ${sentences.toLocaleString()}`,
                    `  Paragraphs:                ${paragraphs.toLocaleString()}`,
                    `  Lines (total):             ${lineCount.toLocaleString()}`,
                    `  Lines (non-empty):         ${nonEmptyLines.toLocaleString()}`,
                ]);

                // Reading & Speaking Time
                addSection('READING & SPEAKING TIME', [
                    `  Reading Time (200 wpm):    ${readingTimeMin} min`,
                    `  Speaking Time (150 wpm):   ${speakingTimeMin} min`,
                ]);

                // Text Complexity & Density
                addSection('TEXT COMPLEXITY & DENSITY', [
                    `  Complexity Rating:    ${complexityLevel}`,
                    `  Lexical Diversity:    ${lexicalDiversity.toFixed(1)}% unique vocabulary`,
                    `  Avg Word Length:      ${avgWordLength.toFixed(1)} characters`,
                    `  Avg Sentence Length:  ${avgSentenceLength.toFixed(1)} words`,
                    `  Avg Syllables/Word:   ${avgSyllablesPerWord.toFixed(2)}`,
                ]);

                // Character Breakdown
                addSection('CHARACTER BREAKDOWN', [
                    `  Letters:      ${letters.toLocaleString()} (${((letters / chars) * 100).toFixed(1)}%)  [A-Z: ${uppercase}, a-z: ${lowercase}]`,
                    `  Digits:       ${digits.toLocaleString()} (${((digits / chars) * 100).toFixed(1)}%)`,
                    `  Spaces:       ${spaces.toLocaleString()} (${((spaces / chars) * 100).toFixed(1)}%)`,
                    `  Punctuation:  ${punctuation.toLocaleString()} (${((punctuation / chars) * 100).toFixed(1)}%)`,
                    `  Special:      ${special.toLocaleString()} (${((special / chars) * 100).toFixed(1)}%)`,
                ]);

                // Word Analysis
                addSection('WORD ANALYSIS', [
                    `  Longest Word:   "${longestWord}" (${longestWord.length} chars)`,
                    `  Shortest Word:  "${shortestWord}" (${shortestWord.length} chars)`,
                ]);

                // Top Words
                const topWordsContent = topWords.map((w, i) => `  ${(i + 1).toString().padStart(2)}. ${w}`);
                addSection('TOP 10 MOST FREQUENT WORDS', topWordsContent);

                output.push('');

                return {
                    success: true,
                    output: output.join('\n'),
                    metadata: {
                        textAnalysis: {
                            chars,
                            charsNoSpaces,
                            wordCount,
                            uniqueWords,
                            sentences,
                            paragraphs,
                            lineCount,
                            nonEmptyLines,
                            readingTimeMin,
                            speakingTimeMin,
                            avgWordLength,
                            avgSentenceLength,
                            avgSyllablesPerWord,
                            lexicalDiversity,
                            complexityLevel,
                            letters,
                            uppercase,
                            lowercase,
                            digits,
                            spaces,
                            punctuation,
                            special,
                            longestWord,
                            shortestWord,
                            topWords: Object.entries(wordFreq)
                                .sort((a, b) => b[1] - a[1])
                                .slice(0, 10)
                                .map(([word, count]) => ({ word, count })),
                        }
                    }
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
            { name: 'trimLines', type: 'checkbox', label: 'Trim Whitespace', defaultValue: true }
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
            const distance = StringUtils.levenshteinDistance(S(inputs.string1), S(inputs.string2));
            const similarity = StringUtils.similarity(S(inputs.string1), S(inputs.string2));
            return `${distance},${similarity.toFixed(2)}`;
        }, { timeoutMs: 5000, label: 'Levenshtein' }),
    },
    // ==================== RUN LENGTH ENCODE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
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
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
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
            { name: 'replace', type: 'text', label: 'Replace With', placeholder: 'Replacement (use $1, $2 for groups)', defaultValue: '' },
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

            const result = text.replace(searchPattern, replaceWith);
            return result;
        }, { timeoutMs: 5000, label: 'Find & Replace' }),
    },
    // ==================== CHARACTER SET DETECTION ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'charset-detect',
        name: 'Character Set Detection',
        description: 'Detect character encoding and analyze Unicode properties of text',
        category: 'text',
        keywords: ['charset', 'encoding', 'unicode', 'utf8', 'ascii', 'detect', 'characters'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to analyze...', required: true, validation: { maxLength: 100000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            if (!text) throw new Error('Input text is required');

            // Character analysis
            let asciiCount = 0;
            let extendedAsciiCount = 0;
            let unicodeCount = 0;
            let controlCharCount = 0;
            let whitespaceCount = 0;

            // Unicode range detection
            const ranges: Record<string, number> = {
                'Basic Latin (ASCII)': 0,
                'Latin-1 Supplement': 0,
                'Latin Extended-A': 0,
                'Latin Extended-B': 0,
                'Greek and Coptic': 0,
                'Cyrillic': 0,
                'Arabic': 0,
                'Hebrew': 0,
                'CJK Unified Ideographs': 0,
                'Hiragana': 0,
                'Katakana': 0,
                'Hangul Syllables': 0,
                'Emoji': 0,
                'Other': 0,
            };

            for (const char of text) {
                const code = char.codePointAt(0) || 0;

                if (code < 32) {
                    controlCharCount++;
                } else if (code === 32 || code === 9 || code === 10 || code === 13) {
                    whitespaceCount++;
                }

                if (code < 128) {
                    asciiCount++;
                    ranges['Basic Latin (ASCII)']++;
                } else if (code < 256) {
                    extendedAsciiCount++;
                    ranges['Latin-1 Supplement']++;
                } else {
                    unicodeCount++;

                    // Classify unicode ranges
                    if (code >= 0x0100 && code <= 0x017F) ranges['Latin Extended-A']++;
                    else if (code >= 0x0180 && code <= 0x024F) ranges['Latin Extended-B']++;
                    else if (code >= 0x0370 && code <= 0x03FF) ranges['Greek and Coptic']++;
                    else if (code >= 0x0400 && code <= 0x04FF) ranges['Cyrillic']++;
                    else if (code >= 0x0600 && code <= 0x06FF) ranges['Arabic']++;
                    else if (code >= 0x0590 && code <= 0x05FF) ranges['Hebrew']++;
                    else if (code >= 0x4E00 && code <= 0x9FFF) ranges['CJK Unified Ideographs']++;
                    else if (code >= 0x3040 && code <= 0x309F) ranges['Hiragana']++;
                    else if (code >= 0x30A0 && code <= 0x30FF) ranges['Katakana']++;
                    else if (code >= 0xAC00 && code <= 0xD7AF) ranges['Hangul Syllables']++;
                    else if ((code >= 0x1F600 && code <= 0x1F64F) || (code >= 0x1F300 && code <= 0x1F5FF) ||
                        (code >= 0x1F680 && code <= 0x1F6FF) || (code >= 0x2600 && code <= 0x26FF)) ranges['Emoji']++;
                    else ranges['Other']++;
                }
            }

            // Determine likely encoding
            let detectedEncoding = 'ASCII';
            if (unicodeCount > 0 || extendedAsciiCount > 0) {
                detectedEncoding = 'UTF-8';
            }

            // Check for BOM markers in raw text
            let bomDetected = 'None';
            if (text.charCodeAt(0) === 0xFEFF) bomDetected = 'UTF-8 BOM';
            else if (text.charCodeAt(0) === 0xFFFE) bomDetected = 'UTF-16 LE BOM';

            const totalChars = text.length;
            const output: string[] = [];

            const addSection = (title: string, content: string[]) => {
                output.push('');
                output.push(title);
                content.forEach(line => output.push(line));
            };

            // Header
            output.push('CHARACTER SET DETECTION');
            output.push('');
            output.push(`  Detected Encoding: ${detectedEncoding}`);
            output.push(`  BOM Detected: ${bomDetected}`);
            output.push(`  Total Characters: ${totalChars}`);

            // Character Breakdown
            addSection('CHARACTER BREAKDOWN', [
                `  ASCII (0-127): ${asciiCount} (${((asciiCount / totalChars) * 100).toFixed(1)}%)`,
                `  Extended ASCII (128-255): ${extendedAsciiCount} (${((extendedAsciiCount / totalChars) * 100).toFixed(1)}%)`,
                `  Unicode (256+): ${unicodeCount} (${((unicodeCount / totalChars) * 100).toFixed(1)}%)`,
                `  Control Characters: ${controlCharCount}`,
                `  Whitespace: ${whitespaceCount}`,
            ]);

            // Unicode Ranges
            const detectedRanges = Object.entries(ranges)
                .filter(([, count]) => count > 0)
                .map(([range, count]) => `  ${range}: ${count}`);
            if (detectedRanges.length > 0) {
                addSection('UNICODE RANGES DETECTED', detectedRanges);
            }

            output.push('');

            return output.join('\n');
        }, { label: 'Charset Detection' }),
    },
];
