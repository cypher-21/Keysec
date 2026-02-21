/**
 * AI Toolkit - Utility functions
 * Token counting, TOON format, prompt cleaning, log analysis, and YARA rules
 * 
 * Migrated from lib/ai-utils.ts
 */

// ==================== TOKEN COUNTING ====================

/**
 * Count tokens for GPT models using gpt-tokenizer library
 */
export async function countTokensGPT(text: string): Promise<number> {
    try {
        // Dynamic import to handle cases where library isn't installed yet
        const { encode } = await import('gpt-tokenizer');
        const tokens = encode(text);
        return tokens.length;
    } catch {
        // Fallback: rough estimation (1 token ≈ 4 characters for English)
        return Math.ceil(text.length / 4);
    }
}

/**
 * Count tokens for Claude models (estimation-based)
 * Claude doesn't have a public tokenizer, so we estimate
 */
export function countTokensClaude(text: string): number {
    // Claude uses a similar tokenization to GPT
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
}

/**
 * Count tokens for Gemini models (estimation-based)
 */
export function countTokensGemini(text: string): number {
    // Gemini uses SentencePiece tokenization
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
}

/**
 * Get estimated cost for token usage
 */
export function estimateCost(tokens: number, model: string): { input: number; output: number } {
    // Prices per 1M tokens (as of 2024)
    const pricing: Record<string, { input: number; output: number }> = {
        'gpt-4o': { input: 2.50, output: 10.00 },
        'gpt-4-turbo': { input: 10.00, output: 30.00 },
        'gpt-4': { input: 30.00, output: 60.00 },
        'gpt-3.5-turbo': { input: 0.50, output: 1.50 },
        'claude-3.5-sonnet': { input: 3.00, output: 15.00 },
        'claude-3-opus': { input: 15.00, output: 75.00 },
        'gemini-1.5-pro': { input: 1.25, output: 5.00 },
        'gemini-1.5-flash': { input: 0.075, output: 0.30 },
    };

    const prices = pricing[model] || { input: 0, output: 0 };
    return {
        input: (tokens / 1000000) * prices.input,
        output: (tokens / 1000000) * prices.output,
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

    // Check if array contains uniform objects
    if (arr.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
        const firstObj = arr[0] as Record<string, unknown>;
        const keys = Object.keys(firstObj);

        // Header with field names
        let result = `${indent}{${keys.join(',')}}\n${indent}:\n`;

        // Data rows
        for (const item of arr) {
            const obj = item as Record<string, unknown>;
            const values = keys.map(key => valueToTOON(obj[key]));
            result += `${indent}${values.join(',')}\n`;
        }

        return result;
    }

    // Non-uniform array - use line-based format
    return arr.map(item => `${indent}${valueToTOON(item)}`).join('\n') + '\n';
}

function valueToTOON(value: unknown): string {
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'string') {
        // Escape commas and newlines in strings
        return value.replace(/,/g, '\\,').replace(/\n/g, '\\n');
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }
    if (Array.isArray(value)) {
        return `[${value.map(v => valueToTOON(v)).join(',')}]`;
    }
    if (typeof value === 'object') {
        return JSON.stringify(value);
    }
    return String(value);
}

/**
 * Convert TOON format to JSON
 */
export function toonToJSON(toon: string): string {
    try {
        const obj = parseTOON(toon);
        return JSON.stringify(obj, null, 2);
    } catch (error) {
        throw new Error(`Invalid TOON format: ${(error as Error).message}`);
    }
}

function parseTOON(toon: string): unknown {
    const lines = toon.trim().split('\n');
    const result: Record<string, unknown> = {};
    let i = 0;

    while (i < lines.length) {
        const line = lines[i].trim();

        if (!line || line.startsWith('#')) {
            i++;
            continue;
        }

        // Check for array declaration: name[size]
        const arrayMatch = line.match(/^(\w+)\[(\d+)\]$/);
        if (arrayMatch) {
            const [, name, size] = arrayMatch;
            i++;

            // Next line should be {field1,field2,...}
            const headerLine = lines[i]?.trim();
            const headerMatch = headerLine?.match(/^\{([^}]+)\}$/);

            if (!headerMatch) {
                throw new Error(`Expected field header after ${name}[${size}]`);
            }

            const fields = headerMatch[1].split(',').map(f => f.trim());
            i++;

            // Next line should be ':'
            if (lines[i]?.trim() !== ':') {
                throw new Error(`Expected ':' after field header`);
            }
            i++;

            // Parse data rows
            const arr: Record<string, unknown>[] = [];
            for (let j = 0; j < parseInt(size, 10); j++) {
                const dataLine = lines[i++]?.trim();
                if (!dataLine) break;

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

    return result;
}

function parseTOONValue(value: string): unknown {
    if (value === 'null') return null;
    if (value === 'undefined') return undefined;
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (/^-?\d+$/.test(value)) return parseInt(value, 10);
    if (/^-?\d+\.\d+$/.test(value)) return parseFloat(value);

    // Unescape strings
    return value.replace(/\\,/g, ',').replace(/\\n/g, '\n');
}

// ==================== PROMPT CLEANING ====================

/**
 * Clean and normalize prompts for LLM usage
 */
export function cleanPrompt(text: string, options: {
    preserveCodeBlocks?: boolean;
    maxLineLength?: number;
} = {}): string {
    const { preserveCodeBlocks = true, maxLineLength = 0 } = options;

    let cleaned = text;

    // Normalize line endings
    cleaned = cleaned.replace(/\r\n/g, '\n');

    // Remove trailing whitespace from each line
    cleaned = cleaned.split('\n').map(line => line.trimEnd()).join('\n');

    if (preserveCodeBlocks) {
        // Preserve code blocks but clean around them
        const parts: string[] = [];
        const codeBlockRegex = /```[\s\S]*?```/g;
        let lastIndex = 0;
        let match;

        while ((match = codeBlockRegex.exec(cleaned)) !== null) {
            // Clean text before code block
            const textBefore = cleaned.slice(lastIndex, match.index);
            parts.push(cleanTextSection(textBefore));

            // Preserve code block as-is
            parts.push(match[0]);

            lastIndex = codeBlockRegex.lastIndex;
        }

        // Clean remaining text
        parts.push(cleanTextSection(cleaned.slice(lastIndex)));
        cleaned = parts.join('');
    } else {
        cleaned = cleanTextSection(cleaned);
    }

    // Remove excessive blank lines (more than 2 consecutive)
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

    // Trim start and end
    cleaned = cleaned.trim();

    // Wrap long lines if maxLineLength is set
    if (maxLineLength > 0) {
        cleaned = wrapLines(cleaned, maxLineLength);
    }

    return cleaned;
}

function cleanTextSection(text: string): string {
    // Collapse multiple spaces into one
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

/**
 * Common log patterns
 */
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

/**
 * Analyze log text using regex patterns
 */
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

/**
 * Generate YARA rule from options
 */
export function generateYARARule(options: YARARuleOptions): string {
    const {
        ruleName,
        description = '',
        author = 'Generated by keysec',
        stringPatterns = [],
        hexPatterns = [],
        condition = 'any of them',
    } = options;

    // Validate rule name
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(ruleName)) {
        throw new Error('Invalid rule name. Must start with letter/underscore and contain only alphanumeric/underscore characters.');
    }

    let rule = `rule ${ruleName} {\n`;

    // Metadata
    rule += '    meta:\n';
    if (description) {
        rule += `        description = "${escapeString(description)}"\n`;
    }
    rule += `        author = "${escapeString(author)}"\n`;
    rule += `        date = "${new Date().toISOString().split('T')[0]}"\n`;

    // Strings
    if (stringPatterns.length > 0 || hexPatterns.length > 0) {
        rule += '\n    strings:\n';

        stringPatterns.forEach((pattern, idx) => {
            rule += `        $str${idx + 1} = "${escapeString(pattern)}"\n`;
        });

        hexPatterns.forEach((pattern, idx) => {
            const cleanHex = pattern.replace(/[^0-9a-fA-F?]/g, '');
            rule += `        $hex${idx + 1} = { ${formatHexPattern(cleanHex)} }\n`;
        });
    }

    // Condition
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

function formatHexPattern(hex: string): string {
    // Format hex pattern as "XX YY ZZ ..."
    return hex.match(/.{1,2}/g)?.join(' ') || hex;
}
