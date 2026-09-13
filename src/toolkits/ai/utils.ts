/**
 * AI Toolkit - Utility functions
 * Token counting, model pricing, TOON format, prompt cleaning, log analysis, and YARA rules
 */

// ==================== MODEL REGISTRY & PRICING (2025/2026) ====================

export interface ModelMetadata {
    id: string;
    name: string;
    provider: 'OpenAI' | 'Anthropic' | 'Google' | 'DeepSeek' | 'Meta' | 'Mistral';
    contextLimit: number;
    maxOutputTokens: number;
    inputPricePerM: number;
    cachedInputPricePerM: number;
    outputPricePerM: number;
    family: 'o200k' | 'cl100k' | 'claude' | 'gemini' | 'deepseek' | 'llama' | 'mistral';
    description: string;
}

export const AI_MODELS: Record<string, ModelMetadata> = {
    'gpt-4o': {
        id: 'gpt-4o',
        name: 'GPT-4o (Flagship Omni)',
        provider: 'OpenAI',
        contextLimit: 128000,
        maxOutputTokens: 16384,
        inputPricePerM: 2.50,
        cachedInputPricePerM: 1.25,
        outputPricePerM: 10.00,
        family: 'o200k',
        description: 'OpenAI flagship multimodal intelligence',
    },
    'gpt-4o-mini': {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        provider: 'OpenAI',
        contextLimit: 128000,
        maxOutputTokens: 16384,
        inputPricePerM: 0.15,
        cachedInputPricePerM: 0.075,
        outputPricePerM: 0.60,
        family: 'o200k',
        description: 'Fast, high-efficiency affordable model',
    },
    'o1': {
        id: 'o1',
        name: 'OpenAI o1',
        provider: 'OpenAI',
        contextLimit: 200000,
        maxOutputTokens: 100000,
        inputPricePerM: 15.00,
        cachedInputPricePerM: 7.50,
        outputPricePerM: 60.00,
        family: 'o200k',
        description: 'Advanced reasoning model for complex STEM/code',
    },
    'o3-mini': {
        id: 'o3-mini',
        name: 'OpenAI o3-mini',
        provider: 'OpenAI',
        contextLimit: 200000,
        maxOutputTokens: 100000,
        inputPricePerM: 1.10,
        cachedInputPricePerM: 0.55,
        outputPricePerM: 4.40,
        family: 'o200k',
        description: 'Fast reasoning model optimized for coding & math',
    },
    'claude-3-7-sonnet': {
        id: 'claude-3-7-sonnet',
        name: 'Claude 3.7 Sonnet',
        provider: 'Anthropic',
        contextLimit: 200000,
        maxOutputTokens: 64000,
        inputPricePerM: 3.00,
        cachedInputPricePerM: 0.30,
        outputPricePerM: 15.00,
        family: 'claude',
        description: 'Hybrid reasoning and high-precision agentic coding',
    },
    'claude-3-5-sonnet': {
        id: 'claude-3-5-sonnet',
        name: 'Claude 3.5 Sonnet',
        provider: 'Anthropic',
        contextLimit: 200000,
        maxOutputTokens: 8192,
        inputPricePerM: 3.00,
        cachedInputPricePerM: 0.30,
        outputPricePerM: 15.00,
        family: 'claude',
        description: 'Top-tier code generation and document analysis',
    },
    'claude-3-5-haiku': {
        id: 'claude-3-5-haiku',
        name: 'Claude 3.5 Haiku',
        provider: 'Anthropic',
        contextLimit: 200000,
        maxOutputTokens: 8192,
        inputPricePerM: 0.80,
        cachedInputPricePerM: 0.08,
        outputPricePerM: 4.00,
        family: 'claude',
        description: 'Sub-agent speed with high reasoning accuracy',
    },
    'gemini-2-0-flash': {
        id: 'gemini-2-0-flash',
        name: 'Gemini 2.0 Flash',
        provider: 'Google',
        contextLimit: 1048576,
        maxOutputTokens: 8192,
        inputPricePerM: 0.10,
        cachedInputPricePerM: 0.025,
        outputPricePerM: 0.40,
        family: 'gemini',
        description: 'Next-gen multimodal speed with 1M context',
    },
    'gemini-1-5-pro': {
        id: 'gemini-1-5-pro',
        name: 'Gemini 1.5 Pro',
        provider: 'Google',
        contextLimit: 2097152,
        maxOutputTokens: 8192,
        inputPricePerM: 1.25,
        cachedInputPricePerM: 0.3125,
        outputPricePerM: 5.00,
        family: 'gemini',
        description: 'Massive 2M token context for whole codebases',
    },
    'deepseek-v3': {
        id: 'deepseek-v3',
        name: 'DeepSeek-V3',
        provider: 'DeepSeek',
        contextLimit: 64000,
        maxOutputTokens: 8192,
        inputPricePerM: 0.14,
        cachedInputPricePerM: 0.014,
        outputPricePerM: 0.28,
        family: 'deepseek',
        description: 'State-of-the-art 671B MoE open architecture',
    },
    'deepseek-r1': {
        id: 'deepseek-r1',
        name: 'DeepSeek-R1',
        provider: 'DeepSeek',
        contextLimit: 64000,
        maxOutputTokens: 8192,
        inputPricePerM: 0.55,
        cachedInputPricePerM: 0.14,
        outputPricePerM: 2.19,
        family: 'deepseek',
        description: 'Open reasoning model with chain-of-thought tokens',
    },
    'llama-3-3-70b': {
        id: 'llama-3-3-70b',
        name: 'Llama 3.3 70B',
        provider: 'Meta',
        contextLimit: 128000,
        maxOutputTokens: 8192,
        inputPricePerM: 0.13,
        cachedInputPricePerM: 0.13,
        outputPricePerM: 0.40,
        family: 'llama',
        description: 'Meta open-weights flagship LLM',
    },
    'mistral-large': {
        id: 'mistral-large',
        name: 'Mistral Large 2',
        provider: 'Mistral',
        contextLimit: 128000,
        maxOutputTokens: 8192,
        inputPricePerM: 2.00,
        cachedInputPricePerM: 2.00,
        outputPricePerM: 6.00,
        family: 'mistral',
        description: 'Top-tier multilingual open/commercial model',
    },
    'gpt-4-turbo': {
        id: 'gpt-4-turbo',
        name: 'GPT-4 Turbo',
        provider: 'OpenAI',
        contextLimit: 128000,
        maxOutputTokens: 4096,
        inputPricePerM: 10.00,
        cachedInputPricePerM: 5.00,
        outputPricePerM: 30.00,
        family: 'cl100k',
        description: 'Legacy GPT-4 Turbo model',
    },
    'gpt-3-5-turbo': {
        id: 'gpt-3-5-turbo',
        name: 'GPT-3.5 Turbo',
        provider: 'OpenAI',
        contextLimit: 16385,
        maxOutputTokens: 4096,
        inputPricePerM: 0.50,
        cachedInputPricePerM: 0.50,
        outputPricePerM: 1.50,
        family: 'cl100k',
        description: 'Legacy conversational model',
    },
};

// ==================== TOKEN COUNTING ====================

/**
 * Accurately count tokens using gpt-tokenizer for OpenAI o200k/cl100k
 */
export async function countTokensGPT(text: string, model: string = 'gpt-4o'): Promise<number> {
    if (!text) return 0;
    try {
        if (model === 'gpt-4' || model === 'gpt-3.5-turbo' || model === 'gpt-4-turbo') {
            const mod = await import('gpt-tokenizer/model/gpt-4');
            return mod.countTokens(text);
        }
        // Default: o200k tokenizer (gpt-4o, gpt-4o-mini, o1, o3-mini)
        const mod = await import('gpt-tokenizer/model/gpt-4o');
        return mod.countTokens(text);
    } catch {
        // Fallback to base gpt-tokenizer
        try {
            const { countTokens } = await import('gpt-tokenizer');
            return countTokens(text);
        } catch {
            return Math.ceil(text.length / 3.8);
        }
    }
}

/**
 * Calibrated token count for Claude (Anthropic BPE tokenizer)
 * Accounts for code, markdown, punctuation, and whitespace density
 */
export function countTokensClaude(text: string): number {
    if (!text) return 0;
    const tokens = text.match(/\s*[\p{L}\p{N}]+|[^\s\p{L}\p{N}]+|\s+/gu);
    if (!tokens) return Math.ceil(text.length / 3.7);

    let count = 0;
    for (const token of tokens) {
        const trimmed = token.trim();
        if (trimmed.length === 0) {
            count += Math.ceil(token.length / 4);
        } else if (trimmed.length <= 10) {
            count += 1;
        } else {
            count += Math.ceil(trimmed.length / 4.4);
        }
    }
    return Math.max(1, count);
}

/**
 * Calibrated token count for Gemini (SentencePiece 256k vocab)
 */
export function countTokensGemini(text: string): number {
    if (!text) return 0;
    const tokens = text.match(/\s*[\p{L}\p{N}]+|[^\s\p{L}\p{N}]+|\s+/gu);
    if (!tokens) return Math.ceil(text.length / 3.7);

    let count = 0;
    for (const token of tokens) {
        const trimmed = token.trim();
        if (trimmed.length === 0) {
            count += Math.ceil(token.length / 4);
        } else if (trimmed.length <= 10) {
            count += 1;
        } else {
            count += Math.ceil(trimmed.length / 4.5);
        }
    }
    return Math.max(1, count);
}

/**
 * Calibrated token count for DeepSeek (128k byte-level BPE)
 */
export function countTokensDeepSeek(text: string): number {
    if (!text) return 0;
    const tokens = text.match(/\s*[\p{L}\p{N}]+|[^\s\p{L}\p{N}]+|\s+/gu);
    if (!tokens) return Math.ceil(text.length / 3.6);

    let count = 0;
    for (const token of tokens) {
        const trimmed = token.trim();
        if (trimmed.length === 0) {
            count += Math.ceil(token.length / 4);
        } else if (trimmed.length <= 10) {
            count += 1;
        } else {
            count += Math.ceil(trimmed.length / 4.3);
        }
    }
    return Math.max(1, count);
}

/**
 * Unified token counter for any supported model
 */
export async function countTokensForModel(text: string, modelId: string): Promise<number> {
    if (!text) return 0;
    const model = AI_MODELS[modelId] || AI_MODELS['gpt-4o'];

    switch (model.family) {
        case 'o200k':
        case 'cl100k':
            return await countTokensGPT(text, modelId);
        case 'claude':
            return countTokensClaude(text);
        case 'gemini':
            return countTokensGemini(text);
        case 'deepseek':
            return countTokensDeepSeek(text);
        case 'llama':
        case 'mistral':
            return countTokensDeepSeek(text); // Similar 128k BPE profile
        default:
            return Math.ceil(text.length / 3.8);
    }
}

/**
 * Get estimated cost breakdown for token usage
 */
export function estimateCost(tokens: number, modelId: string): {
    input: number;
    cachedInput: number;
    output: number;
    perThousandInput: number;
    perThousandOutput: number;
} {
    const model = AI_MODELS[modelId] || AI_MODELS['gpt-4o'];
    const input = (tokens / 1_000_000) * model.inputPricePerM;
    const cachedInput = (tokens / 1_000_000) * model.cachedInputPricePerM;
    const output = (tokens / 1_000_000) * model.outputPricePerM;

    return {
        input,
        cachedInput,
        output,
        perThousandInput: model.inputPricePerM / 1000,
        perThousandOutput: model.outputPricePerM / 1000,
    };
}

// ==================== TOON FORMAT ====================

/**
 * Convert JSON to TOON (Token-Oriented Object Notation) format
 * Reduces token usage by 30-60% for LLM prompts
 */
export function jsonToTOON(jsonStr: string): string {
    try {
        const obj = JSON.parse(jsonStr);
        return objectToTOON(obj);
    } catch (error) {
        throw new Error(`Invalid JSON: ${(error as Error).message}`);
    }
}

function objectToTOON(obj: unknown, indent: string = ''): string {
    if (Array.isArray(obj)) {
        return arrayToTOON(obj, indent);
    } else if (obj && typeof obj === 'object') {
        const entries = Object.entries(obj);
        let result = '';
        for (const [key, value] of entries) {
            if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object') {
                // Array of objects - use table format
                result += `${indent}${key}[${value.length}]\n`;
                result += objectToTOON(value, indent);
            } else {
                result += `${indent}${key}:${valueToTOON(value)}\n`;
            }
        }
        return result;
    }
    return String(obj);
}

function arrayToTOON(arr: unknown[], indent: string = ''): string {
    if (arr.length === 0) return '';

    if (arr.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
        const firstObj = arr[0] as Record<string, unknown>;
        const keys = Object.keys(firstObj);
        let result = `${indent}{${keys.join(',')}}:\n`;
        for (const item of arr) {
            const obj = item as Record<string, unknown>;
            const values = keys.map(k => valueToTOON(obj[k]));
            result += `${indent}${values.join(',')}\n`;
        }
        return result;
    }

    return arr.map(item => `${indent}- ${valueToTOON(item)}`).join('\n') + '\n';
}

function valueToTOON(val: unknown): string {
    if (val === null) return 'null';
    if (val === undefined) return '';
    if (typeof val === 'string') {
        if (val.includes(',') || val.includes('\n')) {
            return `"${val.replace(/"/g, '\\"')}"`;
        }
        return val;
    }
    return String(val);
}

/**
 * Convert TOON format back to JSON
 */
export function toonToJSON(toonStr: string): string {
    const lines = toonStr.split('\n').filter(l => l.trim().length > 0);
    const result: Record<string, unknown> = {};

    let i = 0;
    while (i < lines.length) {
        const line = lines[i].trim();

        // Check for table header: key[N] followed by {field1,field2}:
        const tableMatch = line.match(/^(\w+)\[\d+\]$/);
        if (tableMatch && i + 1 < lines.length) {
            const name = tableMatch[1];
            i++;
            const headerLine = lines[i].trim();
            const headerMatch = headerLine.match(/^\{([^}]+)\}:$/);
            if (!headerMatch) { i++; continue; }

            const fields = headerMatch[1].split(',').map(f => f.trim());
            const arr: Record<string, unknown>[] = [];
            i++;

            while (i < lines.length && !lines[i].includes(':') && lines[i].includes(',')) {
                const dataLine = lines[i].trim();
                i++;
                const values = dataLine.split(',').map(v => parseTOONValue(v.trim()));
                const obj: Record<string, unknown> = {};
                fields.forEach((field, idx) => {
                    obj[field] = values[idx];
                });
                arr.push(obj);
            }

            result[name] = arr;
            continue;
        }

        // Check for key: value pair
        const kvMatch = line.match(/^(\w+):(.*)$/);
        if (kvMatch) {
            const [, key, value] = kvMatch;
            result[key] = parseTOONValue(value.trim());
            i++;
            continue;
        }

        i++;
    }

    return JSON.stringify(result, null, 2);
}

function parseTOONValue(value: string): unknown {
    if (value === 'null') return null;
    if (value === 'undefined') return undefined;
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (/^-?\d+$/.test(value)) return parseInt(value, 10);
    if (/^-?\d+\.\d+$/.test(value)) return parseFloat(value);
    return value.replace(/^"(.*)"$/, '$1').replace(/\\,/g, ',');
}

// ==================== PROMPT CLEANING ====================

export function cleanPrompt(text: string, options: {
    preserveCodeBlocks?: boolean;
    maxLineLength?: number;
} = {}): string {
    const { preserveCodeBlocks = true, maxLineLength = 0 } = options;

    let cleaned = text.replace(/\r\n/g, '\n');
    cleaned = cleaned.split('\n').map(line => line.trimEnd()).join('\n');

    if (preserveCodeBlocks) {
        const parts: string[] = [];
        const codeBlockRegex = /```[\s\S]*?```/g;
        let lastIndex = 0;
        let match;

        while ((match = codeBlockRegex.exec(cleaned)) !== null) {
            const textBefore = cleaned.slice(lastIndex, match.index);
            parts.push(cleanTextSection(textBefore));
            parts.push(match[0]);
            lastIndex = codeBlockRegex.lastIndex;
        }

        parts.push(cleanTextSection(cleaned.slice(lastIndex)));
        cleaned = parts.join('');
    } else {
        cleaned = cleanTextSection(cleaned);
    }

    cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim();

    if (maxLineLength > 0) {
        cleaned = wrapLines(cleaned, maxLineLength);
    }

    return cleaned;
}

function cleanTextSection(text: string): string {
    return text.replace(/ {2,}/g, ' ');
}

function wrapLines(text: string, maxLength: number): string {
    return text.split('\n').map(line => {
        if (line.length <= maxLength) return line;
        const words = line.split(' ');
        const wrapped: string[] = [];
        let current = '';

        for (const word of words) {
            if ((current + ' ' + word).length <= maxLength) {
                current += (current ? ' ' : '') + word;
            } else {
                if (current) wrapped.push(current);
                current = word;
            }
        }
        if (current) wrapped.push(current);
        return wrapped.join('\n');
    }).join('\n');
}

// ==================== LOG ANALYSIS ====================

export interface LogPattern {
    name: string;
    regex: RegExp;
    description: string;
}

export const LOG_PATTERNS: Record<string, LogPattern> = {
    ipv4: {
        name: 'IPv4 Address',
        regex: /\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/g,
        description: 'IPv4 addresses',
    },
    timestamp: {
        name: 'Timestamp',
        regex: /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:?\d{2})?/g,
        description: 'ISO 8601 timestamps',
    },
    httpStatus: {
        name: 'HTTP Status Code',
        regex: /\b[1-5]\d{2}\b/g,
        description: 'HTTP status codes (100-599)',
    },
    url: {
        name: 'URL',
        regex: /https?:\/\/[^\s"'>]+/g,
        description: 'HTTP/HTTPS URLs',
    },
    email: {
        name: 'Email',
        regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
        description: 'Email addresses',
    },
    errorKeyword: {
        name: 'Error Keyword',
        regex: /\b(error|fail|exception|fatal|critical|alert)\b/gi,
        description: 'Common error keywords',
    },
};

export function analyzeLog(
    logText: string,
    patterns: LogPattern[] | string = 'all'
): {
    pattern: string;
    matches: Array<{ match: string; line: number; context: string }>;
    count: number;
}[] {
    const selectedPatterns = patterns === 'all'
        ? Object.values(LOG_PATTERNS)
        : Array.isArray(patterns)
            ? patterns
            : [LOG_PATTERNS[patterns]].filter(Boolean);

    const lines = logText.split('\n');
    const results = selectedPatterns.map(pattern => {
        const matches: Array<{ match: string; line: number; context: string }> = [];

        lines.forEach((line, lineIndex) => {
            const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
            let match;

            while ((match = regex.exec(line)) !== null) {
                matches.push({
                    match: match[0],
                    line: lineIndex + 1,
                    context: line,
                });
            }
        });

        return {
            pattern: pattern.name,
            matches,
            count: matches.length,
        };
    });

    return results.filter(r => r.count > 0);
}

// ==================== YARA RULES ====================

export interface YARARuleOptions {
    ruleName: string;
    description?: string;
    author?: string;
    stringPatterns?: string[];
    hexPatterns?: string[];
    condition?: string;
}

export function generateYARARule(options: YARARuleOptions): string {
    const {
        ruleName,
        description = '',
        author = 'Security Team',
        stringPatterns = [],
        hexPatterns = [],
        condition = 'any of them',
    } = options;

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(ruleName)) {
        throw new Error('Invalid rule name. Must start with letter/underscore and contain only alphanumeric/underscore characters.');
    }

    let rule = `rule ${ruleName} {\n`;
    rule += '    meta:\n';
    if (description) {
        rule += `        description = "${escapeString(description)}"\n`;
    }
    rule += `        author = "${escapeString(author)}"\n`;
    rule += `        date = "${new Date().toISOString().split('T')[0]}"\n`;

    if (stringPatterns.length > 0 || hexPatterns.length > 0) {
        rule += '\n    strings:\n';
        stringPatterns.forEach((pattern, idx) => {
            rule += `        $str${idx + 1} = "${escapeString(pattern)}"\n`;
        });
        hexPatterns.forEach((pattern, idx) => {
            const cleanHex = pattern.replace(/[^0-9a-fA-F?]/g, '');
            rule += `        $hex${idx + 1} = { ${cleanHex.match(/.{1,2}/g)?.join(' ') || cleanHex} }\n`;
        });
    }

    rule += '\n    condition:\n';
    rule += `        ${condition}\n`;
    rule += '}\n';

    return rule;
}

function escapeString(str: string): string {
    return str
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t');
}
