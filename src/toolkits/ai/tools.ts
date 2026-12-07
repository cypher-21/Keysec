import { artifactResult } from '@/core/presentation';
/**
 * AI Toolkit - Tool definitions
 * Modern token counting, TOON format, prompt cleaning, log analysis, YARA rules
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import {
    countTokensForModel,
    jsonToTOON,
    toonToJSON,
    cleanPrompt,
    analyzeLog,
    LOG_PATTERNS,
    generateYARARule,
} from './utils';

export const aiTools: Tool[] = [

    // ==================== TOON TO JSON ====================
    {
        primaryInput: 'toon', inputKind: 'text',
        execution: 'worker',
        id: 'toon-to-json',
        outputFormat: 'code',
        outputLanguage: 'json',
        name: 'TOON → JSON',
        description: 'Convert Token-Oriented Object Notation to JSON',
        category: 'ai',
        keywords: ['toon', 'json', 'convert', 'parse', 'llm', 'token'],
        recipeCompatible: true,
        inputs: [
            {
                name: 'toon',
                type: 'textarea',
                label: 'TOON Input',
                placeholder: `users[2]{id,name,email}:\n  1,Alice,alice@example.com\n  2,Bob,bob@example.com`,
                required: true,
                validation: { maxLength: 200000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const toon = S(inputs.toon);
                const json = toonToJSON(toon);
                return json;
            }, {
                timeoutMs: 3000,
                label: 'TOON to JSON',
            });
        },
    },

    // ==================== JSON TO TOON ====================
    {
        primaryInput: 'json', inputKind: 'text',
        execution: 'worker',
        id: 'json-to-toon',
        name: 'JSON → TOON',
        description: 'Convert JSON to Token-Oriented Object Notation and compare token counts',
        category: 'ai',
        keywords: ['json', 'toon', 'convert', 'compact', 'llm', 'token', 'optimize'],
        recipeCompatible: true,
        inputs: [
            {
                name: 'json',
                type: 'textarea',
                label: 'JSON Input',
                placeholder: 'Enter JSON to convert to TOON format...',
                required: true,
                validation: { maxLength: 500000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const jsonStr = S(inputs.json);
                const toon = jsonToTOON(jsonStr);

                const jsonTokens = await countTokensForModel(jsonStr, 'gpt-4o');
                const toonTokens = await countTokensForModel(toon, 'gpt-4o');
                const change = jsonTokens ? (toonTokens - jsonTokens) / jsonTokens * 100 : 0;

                return artifactResult(toon, 'TOON', {
                    'JSON tokens (estimate)': jsonTokens,
                    'TOON tokens (estimate)': toonTokens,
                    'Token change': change === 0 ? 'No change' : `${Math.abs(change).toFixed(1)}% ${change < 0 ? 'fewer' : 'more'}`,
                });
            }, {
                timeoutMs: 5000,
                label: 'JSON to TOON',
            });
        },
    },

    // ==================== PROMPT CLEANER ====================
    {
        primaryInput: 'prompt', inputKind: 'text',
        execution: 'worker',
        id: 'prompt-cleaner',
        name: 'Prompt Cleaner',
        description: 'Clean and normalize prompts for LLM usage (remove excess whitespace, dedent)',
        category: 'ai',
        keywords: ['prompt', 'clean', 'normalize', 'llm', 'whitespace', 'format'],
        recipeCompatible: true,
        inputs: [
            {
                name: 'prompt',
                type: 'textarea',
                label: 'Prompt Text',
                placeholder: 'Enter messy prompt text to clean...',
                required: true,
                validation: { maxLength: 200000 }
            },
            {
                name: 'preserveCodeBlocks',
                type: 'checkbox',
                label: 'Preserve Code Blocks',
                defaultValue: true,
            },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const prompt = S(inputs.prompt);
                const preserveCodeBlocks = inputs.preserveCodeBlocks !== false;

                const originalTokens = await countTokensForModel(prompt, 'gpt-4o');
                const cleaned = cleanPrompt(prompt, { preserveCodeBlocks });
                const cleanedTokens = await countTokensForModel(cleaned, 'gpt-4o');

                const charSavings = [...prompt].length - [...cleaned].length;
                const tokenSavings = originalTokens - cleanedTokens;

                return artifactResult(cleaned, 'Cleaned prompt', {
                    'Characters removed': charSavings,
                    'Tokens removed (estimate)': tokenSavings,
                    'Preserve code blocks': preserveCodeBlocks,
                });
            }, {
                timeoutMs: 5000,
                label: 'Prompt Clean',
            });
        },
    },

    // ==================== LOG ANALYZER ====================
    {
        primaryInput: 'log', inputKind: 'text',
        execution: 'worker',
        id: 'log-analyzer',
        outputFormat: 'code',
        outputLanguage: 'json',
        name: 'Log Analyzer',
        description: 'Analyze logs using regex patterns (extract IPs, timestamps, errors, URLs)',
        category: 'ai',
        keywords: ['log', 'analyze', 'regex', 'pattern', 'parse', 'error', 'ip', 'timestamp'],
        recipeCompatible: true,
        inputs: [
            {
                name: 'log',
                type: 'textarea',
                label: 'Log Text',
                placeholder: 'Paste your log file contents here...',
                required: true,
                validation: { maxLength: 500000 }
            },
            {
                name: 'patterns',
                type: 'select',
                label: 'Analysis Type',
                defaultValue: 'all',
                options: [
                    { label: 'All Patterns', value: 'all' },
                    { label: 'IPv4 Addresses Only', value: 'ipv4' },
                    { label: 'Timestamps Only', value: 'timestamp' },
                    { label: 'HTTP Status Codes', value: 'httpStatus' },
                    { label: 'URLs Only', value: 'url' },
                    { label: 'Emails Only', value: 'email' },
                    { label: 'Error Keywords', value: 'errorKeyword' },
                ],
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const log = S(inputs.log);
                const patternType = S(inputs.patterns, 'all');

                const results = analyzeLog(log, patternType === 'all' ? 'all' : [LOG_PATTERNS[patternType]]);

                return artifactResult(JSON.stringify(results, null, 2), 'Log analysis', {
                    Matches: results.reduce((sum, result) => sum + result.count, 0),
                    'Omitted matches': results.reduce((sum, result) => sum + result.omittedMatches, 0),
                });
            }, {
                timeoutMs: 8000,
                label: 'Log Analysis',
            });
        },
    },

    // ==================== YARA RULE HELPER ====================
    {
        primaryInput: 'ruleName', inputKind: 'text',
        execution: 'worker',
        id: 'yara-helper',
        outputFormat: 'code',
        name: 'YARA Rule Helper',
        description: 'Draft YARA detection rules from strings, hex bytes, and a condition',
        category: 'ai',
        keywords: ['yara', 'rule', 'malware', 'scan', 'pattern', 'security', 'detection'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'ruleName',
                type: 'text',
                label: 'Rule Name',
                placeholder: 'MalwareDetector',
                required: true,
                validation: { maxLength: 128, required: true, type: 'string', pattern: '^[a-zA-Z_][a-zA-Z0-9_]*$' }
            },
            {
                name: 'description',
                type: 'text',
                label: 'Description',
                placeholder: 'Detects suspicious behavior...',
                validation: { maxLength: 500 }
            },
            {
                name: 'author',
                type: 'text',
                label: 'Author',
                defaultValue: 'Security Team',
                validation: { maxLength: 100 }
            },
            {
                name: 'stringPatterns',
                type: 'textarea',
                label: 'String Patterns (one per line)',
                placeholder: 'malware.exe\nsuspicious_function\nC:\\Windows\\Temp',
                validation: { maxLength: 50000 }
            },
            {
                name: 'hexPatterns',
                type: 'textarea',
                label: 'Hex Patterns (one per line)',
                placeholder: '4D 5A ?? 00\nFF154C',
                validation: { maxLength: 50000 }
            },
            {
                name: 'condition',
                type: 'text',
                label: 'Condition',
                defaultValue: 'any of them',
                placeholder: 'any of them',
                validation: { maxLength: 200 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const ruleName = S(inputs.ruleName);
                const description = S(inputs.description);
                const author = S(inputs.author, 'Security Team');
                const stringPatternsRaw = S(inputs.stringPatterns);
                const hexPatternsRaw = S(inputs.hexPatterns);
                const condition = S(inputs.condition, 'any of them');

                const stringPatterns = stringPatternsRaw
                    .split('\n')
                    .map(s => s.trim())
                    .filter(s => s.length > 0);

                const hexPatterns = hexPatternsRaw
                    .split('\n')
                    .map(s => s.trim())
                    .filter(s => s.length > 0);

                if (stringPatterns.length === 0 && hexPatterns.length === 0) {
                    throw new Error('At least one string or hex pattern is required');
                }

                const rule = generateYARARule({
                    ruleName,
                    description,
                    author,
                    stringPatterns,
                    hexPatterns,
                    condition,
                });

                return rule;
            }, {
                timeoutMs: 3000,
                label: 'YARA Generate',
            });
        },
    },
];
