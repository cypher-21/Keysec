import { decode, encode } from '@toon-format/toon';
import { parseDecimal } from '@/core/decimal';
import { NetworkingUtils } from '@/toolkits/networking/utils';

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

const numberLimit = 'Number exceeds the lossless numeric range of this TOON codec. Represent it as a string.';

function checkNumericLiteral(literal: string) {
    const value = Number(literal);
    if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)) ||
        !parseDecimal(literal).eq(String(value))) throw new Error(numberLimit);
}

export function jsonToTOON(jsonStr: string): string {
    const data: unknown = JSON.parse(jsonStr);
    // Compare numeric lexemes before encoding so JSON.parse cannot quietly round them.
    const tokens = /"(?:\\[\s\S]|[^"\\])*"|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi;
    for (const token of jsonStr.matchAll(tokens)) {
        const literal = token[0];
        if (literal.startsWith('"')) continue;
        checkNumericLiteral(literal);
    }
    return encode(data) || '# Empty object';
}

function normalizeLegacyTables(source: string): string {
    const lines = source.split(/\r?\n/);
    const result: string[] = [];
    for (let i = 0; i < lines.length; i++) {
        const table = /^([a-zA-Z0-9_]+)\[(\d+)\]$/.exec(lines[i].trim());
        const fields = lines[i + 1]?.trim();
        if (!table || !fields || !/^\{[^}]+\}:$/.test(fields)) {
            result.push(lines[i]);
            continue;
        }
        const count = Number(table[2]);
        if (count > lines.length - i - 2) throw new Error('Legacy TOON table is missing rows');
        result.push(`${table[1]}[${count}]${fields}`);
        i++;
        for (let row = 0; row < count; row++) result.push('  ' + lines[++i].trim());
    }
    return result.join('\n');
}

export function toonToJSON(toonStr: string): string {
    const normalized = normalizeLegacyTables(toonStr);
    const data = decode(normalized, { strict: true });
    const tokenPattern = /"(?:\\[\s\S]|[^"\\])*"|[^",:|\t\r\n]+/g;
    for (const line of normalized.split(/\r?\n/)) {
        if (line.trimStart().startsWith('#')) continue;
        for (const [token] of line.matchAll(tokenPattern)) {
            const literal = token.trim().replace(/^-\s+/, '');
            if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(literal)) checkNumericLiteral(literal);
        }
    }
    return JSON.stringify(data, (_key, value: unknown) => {
        if (typeof value === 'number' && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
            throw new Error(numberLimit);
        }
        return value;
    }, 2);
}

// ==================== PROMPT CLEANING ====================

export function cleanPrompt(text: string, options: {
    preserveCodeBlocks?: boolean;
    maxLineLength?: number;
} = {}): string {
    const { preserveCodeBlocks = true, maxLineLength = 0 } = options;

    const lines = text.match(/[^\r\n]+(?:\r\n|\n|\r)?|\r\n|\n|\r/g) ?? [];
    const output: { text: string; protected: boolean }[] = [];
    let fence = '';
    let blanks = 0;
    for (const line of lines) {
        const content = line.replace(/[\r\n]+$/, '');
        const ending = line.slice(content.length);
        const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(content);
        if (preserveCodeBlocks && fence) {
            output.push({ text: line, protected: true });
            if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = '';
        } else if (preserveCodeBlocks && marker) {
            fence = marker[1];
            output.push({ text: line, protected: true });
            blanks = 0;
        } else if (preserveCodeBlocks && (/^(?: {4,}|\t)/.test(content) || /`/.test(content))) {
            // Keep indented code and lines containing inline code intact.
            output.push({ text: line, protected: true });
            blanks = 0;
        } else if (!content.trim()) {
            if (output.length && blanks++ === 0) output.push({ text: ending, protected: false });
        } else {
            const indent = content.match(/^[ \t]*/)?.[0] ?? '';
            let cleaned = indent + content.slice(indent.length).trimEnd().replace(/ {2,}/g, ' ');
            if (maxLineLength > 0) cleaned = wrapPromptLine(cleaned, maxLineLength);
            output.push({ text: cleaned + ending, protected: false });
            blanks = 0;
        }
    }
    while (output.length && !output.at(-1)!.protected && !output.at(-1)!.text.trim()) output.pop();
    const last = output.at(-1);
    if (last && !last.protected) last.text = last.text.replace(/[\r\n]+$/, '');
    return output.map(line => line.text).join('');
}

function wrapPromptLine(line: string, maxLength: number): string {
    const parts: string[] = [];
    let current = '';
    for (const word of line.split(' ')) {
        if (current && current.length + word.length + 1 > maxLength) {
            parts.push(current);
            current = word;
        } else {
            current += (current ? ' ' : '') + word;
        }
    }
    if (current) parts.push(current);
    return parts.join('\n');
}

// ==================== LOG ANALYSIS ====================

export interface LogPattern {
    name: string;
    regex: RegExp;
    description: string;
    capture?: number;
    validate?: (value: string) => boolean;
}

export const LOG_PATTERNS: Record<string, LogPattern> = {
    ipv4: {
        name: 'IPv4 Address',
        regex: /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?!\d|\.\d)/g,
        validate: value => NetworkingUtils.isValidIPv4(value),
        description: 'IPv4 addresses',
    },
    timestamp: {
        name: 'Timestamp',
        regex: /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:?\d{2})?/g,
        description: 'ISO 8601 timestamps',
    },
    httpStatus: {
        name: 'HTTP Status Code',
        regex: /(?:\bHTTP\/\d(?:\.\d)?["']?\s+|["']?\b(?:http[_-]?)?status(?:[_-]?code)?["']?\s*[:=]\s*["']?)([1-5]\d{2})(?!\d)/gi,
        capture: 1,
        description: 'HTTP status codes identified by a protocol version or status field',
    },
    url: {
        name: 'URL',
        regex: /https?:\/\/[^\s"'>]+/g,
        description: 'HTTP/HTTPS URLs',
    },
    email: {
        name: 'Email',
        regex: /[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?/gi,
        validate: value => value.slice(value.lastIndexOf('@') + 1).includes('.') && NetworkingUtils.validateEmail(value).valid,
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
    matches: Array<{ match: string; line: number }>;
    omittedMatches: number;
    count: number;
}[] {
    const selectedPatterns = patterns === 'all'
        ? Object.values(LOG_PATTERNS)
        : Array.isArray(patterns)
            ? patterns
            : [LOG_PATTERNS[patterns]].filter(Boolean);

    const lines = logText.split(/\r\n|\n|\r/);
    return selectedPatterns.map(pattern => {
        const matches: Array<{ match: string; line: number }> = [];
        let count = 0;
        for (const [index, line] of lines.entries()) {
            for (const entry of line.matchAll(pattern.regex)) {
                const value = entry[pattern.capture ?? 0];
                if (!value || (pattern.validate && !pattern.validate(value))) continue;
                count++;
                if (matches.length < 1000) matches.push({ match: value, line: index + 1 });
            }
        }
        return { pattern: pattern.name, count, matches, omittedMatches: count - matches.length };
    }).filter(result => result.count > 0);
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

    const reserved = new Set('all and any ascii at base64 base64wide condition contains defined endswith entrypoint false filesize for fullword global icontains iendswith iequals import in include int16 int16be int32 int32be int8 int8be istartswith matches meta nocase none not of or private rule startswith strings them true uint16 uint16be uint32 uint32be uint8 uint8be wide xor'.split(' '));
    if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,127}$/.test(ruleName) || reserved.has(ruleName)) {
        throw new Error('Enter a non-reserved YARA identifier of up to 128 characters');
    }
    if (!condition.trim() || /[\r\n\x00]/.test(condition)) throw new Error('Enter a single-line YARA condition');

    let rule = `rule ${ruleName} {\n`;
    rule += '    meta:\n';
    if (description) {
        rule += `        description = "${escapeString(description)}"\n`;
    }
    rule += `        author = "${escapeString(author)}"\n`;

    if (stringPatterns.length > 0 || hexPatterns.length > 0) {
        rule += '\n    strings:\n';
        stringPatterns.forEach((pattern, idx) => {
            rule += `        $str${idx + 1} = "${escapeString(pattern)}"\n`;
        });
        hexPatterns.forEach((pattern, idx) => {
            const value = pattern.trim().replace(/^\{(.*)\}$/, '$1').trim();
            const tokens = /\s/.test(value) ? value.split(/\s+/) : value.match(/.{1,2}/g) ?? [];
            if (!tokens.length || tokens.some(token => !/^[0-9a-f?]{2}$/i.test(token))) {
                throw new Error(`Hex pattern ${idx + 1} must contain whole hex bytes or nibble wildcards`);
            }
            rule += `        $hex${idx + 1} = { ${tokens.join(' ').toUpperCase()} }\n`;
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
        .replace(/\t/g, '\\t')
        .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, char => '\\x' + char.charCodeAt(0).toString(16).padStart(2, '0'));
}
