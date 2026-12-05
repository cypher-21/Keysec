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

const SEPARATOR = '────────────────────────────────────────────────────────────';

export const aiTools: Tool[] = [

    // ==================== TOON TO JSON ====================
    {
        primaryInput: 'toon', inputKind: 'text',
        execution: 'worker',
        id: 'toon-to-json',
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
                placeholder: `Example TOON format:\nusers[2]\n{id,name,email}:\n1,Alice,alice@example.com\n2,Bob,bob@example.com`,
                required: true,
                validation: { maxLength: 200000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const toon = S(inputs.toon);
                const json = toonToJSON(toon);
                return `Converted TOON to JSON:\n\n${json}`;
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
        description: 'Convert JSON to TOON format (30-60% token savings for LLMs)',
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
                const savings = jsonTokens > 0
                    ? (((jsonTokens - toonTokens) / jsonTokens) * 100).toFixed(1)
                    : '0.0';

                return `TOON FORMAT OUTPUT\n${SEPARATOR}\n\n${toon}\n\n${SEPARATOR}\nToken Savings\n${SEPARATOR}\n• JSON:    ${jsonTokens.toLocaleString()} tokens\n• TOON:    ${toonTokens.toLocaleString()} tokens\n• Savings: ${savings}% reduction\n\n${SEPARATOR}\nUse TOON format in LLM prompts to save context space and reduce API costs.`;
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
                const preserveCodeBlocks = Boolean(inputs.preserveCodeBlocks);

                const originalTokens = await countTokensForModel(prompt, 'gpt-4o');
                const cleaned = cleanPrompt(prompt, { preserveCodeBlocks });
                const cleanedTokens = await countTokensForModel(cleaned, 'gpt-4o');

                const charSavings = prompt.length - cleaned.length;
                const tokenSavings = originalTokens - cleanedTokens;

                return `CLEANED PROMPT\n${SEPARATOR}\n\n${cleaned}\n\n${SEPARATOR}\nCleaning Statistics\n${SEPARATOR}\n• Original: ${prompt.length} chars, ${originalTokens} tokens\n• Cleaned:  ${cleaned.length} chars, ${cleanedTokens} tokens\n• Removed:  ${charSavings} chars, ${tokenSavings} tokens\n\n${SEPARATOR}\n${preserveCodeBlocks ? 'Code blocks preserved' : 'Code blocks not preserved'}`;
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

                if (results.length === 0) {
                    return 'No matches found for the selected patterns.';
                }

                let output = `Log Analysis Results\n\n`;
                for (let i = 0; i < results.length; i++) {
                    const result = results[i];
                    output += `${result.pattern} (${result.count} matches):\n`;
                    if (result.matches.length > 0) {
                        for (const match of result.matches) {
                            output += `  Line ${match.line}: ${match.match}\n`;
                        }
                    }
                    if (i < results.length - 1) {
                        output += '\n\n';
                    }
                }
                return output.trim() + '\n';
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
        name: 'YARA Rule Helper',
        description: 'Generate YARA rules for malware scanning and pattern matching',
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
                validation: { required: true, type: 'string', pattern: '^[a-zA-Z_][a-zA-Z0-9_]*$' }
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
                placeholder: '4D5A90000300000004\nFF154C',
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

                return `GENERATED YARA RULE\n${SEPARATOR}\n\n${rule}\n\n${SEPARATOR}\nUsage Instructions:\nSave this rule to a .yar file and run:\n  yara rule.yar target_file\n  yara -r rule.yar target_directory`;
            }, {
                timeoutMs: 3000,
                label: 'YARA Generate',
            });
        },
    },
];
