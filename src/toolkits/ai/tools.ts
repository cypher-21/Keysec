/**
 * AI Toolkit - Tool definitions
 * Token counting, TOON format, prompt cleaning, log analysis, YARA rules
 * 
 * Migrated from lib/tools-ai.ts
 */

import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import {
    countTokensGPT,
    countTokensClaude,
    countTokensGemini,
    estimateCost,
    jsonToTOON,
    toonToJSON,
    cleanPrompt,
    analyzeLog,
    LOG_PATTERNS,
    generateYARARule,
} from './utils';

export const aiTools: Tool[] = [
    // ==================== TOKEN COUNTER ====================
    {
        id: 'token-counter',
        name: 'Token Counter',
        description: 'Count tokens for GPT, Claude, and Gemini models (LLM cost estimator)',
        category: 'ai',
        keywords: ['token', 'count', 'gpt', 'claude', 'gemini', 'llm', 'cost', 'openai', 'anthropic', 'google'],
        heavy: true,
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Text to Tokenize',
                placeholder: 'Enter your prompt or text to count tokens...',
                required: true,
                validation: { maxLength: 200000 }
            },
            {
                name: 'model',
                type: 'select',
                label: 'Model',
                defaultValue: 'gpt-4o',
                options: [
                    { label: 'GPT-4o (Latest)', value: 'gpt-4o' },
                    { label: 'GPT-4 Turbo', value: 'gpt-4-turbo' },
                    { label: 'GPT-4', value: 'gpt-4' },
                    { label: 'GPT-3.5 Turbo', value: 'gpt-3.5-turbo' },
                    { label: 'Claude 3.5 Sonnet', value: 'claude-3.5-sonnet' },
                    { label: 'Claude 3 Opus', value: 'claude-3-opus' },
                    { label: 'Gemini 1.5 Pro', value: 'gemini-1.5-pro' },
                    { label: 'Gemini 1.5 Flash', value: 'gemini-1.5-flash' },
                ],
            },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                const text = S(inputs.text);
                const model = S(inputs.model, 'gpt-4o');

                let tokens = 0;
                let method = '';

                // Determine which tokenizer to use
                if (model.startsWith('gpt-')) {
                    tokens = await countTokensGPT(text);
                    method = 'gpt-tokenizer (accurate)';
                } else if (model.startsWith('claude-')) {
                    tokens = countTokensClaude(text);
                    method = 'Estimation (~4 chars/token)';
                } else if (model.startsWith('gemini-')) {
                    tokens = countTokensGemini(text);
                    method = 'Estimation (~4 chars/token)';
                }

                const cost = estimateCost(tokens, model);
                const chars = text.length;

                return `═══════════════════════════════════
TOKEN COUNT RESULTS
═══════════════════════════════════

Model: ${model}
Method: ${method}

📊 Statistics:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Tokens: ${tokens.toLocaleString()}
• Characters: ${chars.toLocaleString()}
• Ratio: ${(chars / tokens).toFixed(2)} chars/token

💰 Estimated Cost (USD):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Input:  $${cost.input.toFixed(6)}
• Output: $${cost.output.toFixed(6)}

📝 For 1,000 tokens:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Input:  $${(cost.input * 1000 / tokens).toFixed(6)}
• Output: $${(cost.output * 1000 / tokens).toFixed(6)}

Note: Costs are approximate and based on current pricing.
GPT models use accurate tokenization, others use estimation.`;
            }, {
                timeoutMs: 5000,
                label: 'Token Count',
            });
        },
    },

    // ==================== TOON TO JSON ====================
    {
        id: 'toon-to-json',
        name: 'TOON → JSON',
        description: 'Convert Token-Oriented Object Notation to JSON',
        category: 'ai',
        keywords: ['toon', 'json', 'convert', 'parse', 'llm', 'token'],
        inputs: [
            {
                name: 'toon',
                type: 'textarea',
                label: 'TOON Input',
                placeholder: `Example TOON format:
users[2]
{id,name,email}:
1,Alice,alice@example.com
2,Bob,bob@example.com`,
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
        id: 'json-to-toon',
        name: 'JSON → TOON',
        description: 'Convert JSON to TOON format (30-60% token savings for LLMs)',
        category: 'ai',
        keywords: ['json', 'toon', 'convert', 'compact', 'llm', 'token', 'optimize'],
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

                // Calculate token savings
                const jsonTokens = await countTokensGPT(jsonStr);
                const toonTokens = await countTokensGPT(toon);
                const savings = ((jsonTokens - toonTokens) / jsonTokens * 100).toFixed(1);

                return `TOON Format Output:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${toon}

📊 Token Savings:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• JSON:    ${jsonTokens} tokens
• TOON:    ${toonTokens} tokens
• Savings: ${savings}% reduction

💡 Use TOON format in LLM prompts to save tokens and reduce costs!`;
            }, {
                timeoutMs: 5000,
                label: 'JSON to TOON',
            });
        },
    },

    // ==================== PROMPT CLEANER ====================
    {
        id: 'prompt-cleaner',
        name: 'Prompt Cleaner',
        description: 'Clean and normalize prompts for LLM usage (remove excess whitespace, dedent)',
        category: 'ai',
        keywords: ['prompt', 'clean', 'normalize', 'llm', 'whitespace', 'format'],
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

                const originalTokens = await countTokensGPT(prompt);
                const cleaned = cleanPrompt(prompt, { preserveCodeBlocks });
                const cleanedTokens = await countTokensGPT(cleaned);

                const charSavings = prompt.length - cleaned.length;
                const tokenSavings = originalTokens - cleanedTokens;

                return `Cleaned Prompt:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${cleaned}

📊 Cleaning Statistics:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Original: ${prompt.length} chars, ${originalTokens} tokens
• Cleaned:  ${cleaned.length} chars, ${cleanedTokens} tokens
• Removed:  ${charSavings} chars, ${tokenSavings} tokens

${preserveCodeBlocks ? '✓ Code blocks preserved' : '✗ Code blocks not preserved'}`;
            }, {
                timeoutMs: 5000,
                label: 'Prompt Clean',
            });
        },
    },

    // ==================== LOG ANALYZER ====================
    {
        id: 'log-analyzer',
        name: 'Log Analyzer',
        description: 'Analyze logs using regex patterns (extract IPs, timestamps, errors, URLs)',
        category: 'security-analysis',
        keywords: ['log', 'analyze', 'regex', 'pattern', 'parse', 'error', 'ip', 'timestamp'],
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

                let output = 'LOG ANALYSIS RESULTS\n';
                output += '═══════════════════════════════════\n\n';

                for (const result of results) {
                    output += `📋 ${result.pattern}\n`;
                    output += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
                    output += `Total matches: ${result.count}\n\n`;

                    if (result.matches.length > 0) {
                        // Show first 10 matches
                        const displayMatches = result.matches.slice(0, 10);
                        for (const match of displayMatches) {
                            output += `Line ${match.line}: ${match.match}\n`;
                            output += `   ${match.context.trim()}\n\n`;
                        }

                        if (result.matches.length > 10) {
                            output += `... and ${result.matches.length - 10} more matches\n`;
                        }
                    }

                    output += '\n';
                }

                return output;
            }, {
                timeoutMs: 8000,
                label: 'Log Analysis',
            });
        },
    },

    // ==================== YARA RULE HELPER ====================
    {
        id: 'yara-helper',
        name: 'YARA Rule Helper',
        description: 'Generate YARA rules for malware scanning and pattern matching',
        category: 'security-analysis',
        keywords: ['yara', 'rule', 'malware', 'scan', 'pattern', 'security', 'detection'],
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
            },
            {
                name: 'author',
                type: 'text',
                label: 'Author',
                defaultValue: 'Security Team',
            },
            {
                name: 'stringPatterns',
                type: 'textarea',
                label: 'String Patterns (one per line)',
                placeholder: 'malware.exe\nsuspicious_function\nC:\\Windows\\Temp',
            },
            {
                name: 'hexPatterns',
                type: 'textarea',
                label: 'Hex Patterns (one per line)',
                placeholder: '4D5A90000300000004\nFF154C',
            },
            {
                name: 'condition',
                type: 'text',
                label: 'Condition',
                defaultValue: 'any of them',
                placeholder: 'any of them',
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

                return `Generated YARA Rule:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${rule}

💡 Usage:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Save this rule to a .yar file and use it with:
  yara rule.yar target_file
  yara -r rule.yar target_directory

📚 Documentation:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• String patterns are case-sensitive by default
• Hex patterns support wildcards with ?
• Conditions can use: and, or, not, any of, all of
• Example: "all of them" or "$str1 and $hex1"`;
            }, {
                timeoutMs: 3000,
                label: 'YARA Generate',
            });
        },
    },
];
