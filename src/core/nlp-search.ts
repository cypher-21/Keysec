/**
 * Natural Language Search
 * 
 * Parse natural language queries like "decode base64 then decrypt" into tool chains
 */

import { Tool } from './types';

/**
 * A step in a suggested tool chain
 */
interface ChainStep {
    tool: Tool;
    reason: string;
}

/**
 * A suggested chain of tools
 */
interface ChainSuggestion {
    name: string;
    steps: ChainStep[];
    confidence: number;
    description: string;
}

/**
 * Keyword to tool ID mappings
 */
const KEYWORD_TOOL_MAP: Record<string, string[]> = {
    // Encoding
    'base64': ['base64-encode', 'base64-decode'],
    'decode': ['base64-decode', 'hex-decode', 'url-decode', 'binary-decode'],
    'encode': ['base64-encode', 'hex-encode', 'url-encode', 'binary-encode'],
    'hex': ['hex-encode', 'hex-decode'],
    'hexadecimal': ['hex-encode', 'hex-decode'],
    'binary': ['binary-encode', 'binary-decode'],
    'url': ['url-encode', 'url-decode'],
    'html': ['html-encode', 'html-decode'],
    'unicode': ['unicode-encode', 'unicode-decode'],

    // Hashing
    'hash': ['md5', 'sha1', 'sha256'],
    'md5': ['md5'],
    'sha1': ['sha1'],
    'sha256': ['sha256'],
    'sha512': ['sha512'],
    'bcrypt': ['bcrypt-hash'],

    // Ciphers
    'encrypt': ['aes-encrypt', 'xor-cipher', 'caesar-cipher'],
    'decrypt': ['aes-decrypt', 'xor-cipher', 'caesar-cipher'],
    'aes': ['aes-encrypt', 'aes-decrypt'],
    'caesar': ['caesar-cipher'],
    'rot13': ['rot-cipher'],
    'rot': ['rot-cipher'],
    'xor': ['xor-cipher'],
    'vigenere': ['vigenere-encrypt', 'vigenere-decrypt'],

    // JSON
    'json': ['json-formatter', 'json-validator', 'json-escape'],
    'beautify': ['json-formatter', 'xml-format', 'code-beautifier'],
    'minify': ['code-minifier', 'json-formatter'],
    'format': ['json-formatter', 'xml-format', 'code-beautifier'],
    'pretty': ['json-formatter', 'xml-format'],

    // Text
    'uppercase': ['case-converter'],
    'lowercase': ['case-converter'],
    'reverse': ['text-reverse'],
    'count': ['text-analyze'],
    'length': ['text-analyze'],

    // Compression
    'gzip': ['gzip-compress', 'gzip-decompress'],
    'compress': ['gzip-compress', 'zlib-deflate', 'brotli-compress'],
    'decompress': ['gzip-decompress', 'zlib-inflate', 'brotli-decompress'],
    'unzip': ['gzip-decompress', 'zlib-inflate'],

    // JWT
    'jwt': ['jwt-decode', 'jwt-encode'],
    'token': ['jwt-decode'],

    // Other
    'morse': ['morse-code-encode', 'morse-code-decode'],
    'brainfuck': ['brainfuck-encode', 'brainfuck-decode'],
    'qr': ['qr-encode'],
    'uuid': ['uuid-generator'],
    'timestamp': ['unix-timestamp'],
    'time': ['unix-timestamp'],
    'date': ['unix-timestamp'],
    'ip': ['cidr-calculator', 'ip-to-binary', 'ip-to-decimal'],
    'regex': ['regex-tester'],
    'diff': ['advanced-diff'],
};

/**
 * Action words that hint at direction
 */
const ACTION_DECODE = ['decode', 'decrypt', 'decompress', 'unzip', 'parse', 'from'];
const ACTION_ENCODE = ['encode', 'encrypt', 'compress', 'zip', 'convert', 'to'];

/**
 * Chain connectors in natural language
 */
const CHAIN_CONNECTORS = ['then', 'and', 'after', 'next', '→', '->', '=>', ','];

/**
 * Parse natural language query into tool suggestions
 */
export function parseNaturalQuery(query: string, tools: Tool[]): Tool[] {
    const normalizedQuery = query.toLowerCase().trim();
    const tokens = tokenize(normalizedQuery);

    const matchedTools: Map<string, { tool: Tool; score: number }> = new Map();

    // Determine action direction (encode vs decode)
    const isDecoding = tokens.some(t => ACTION_DECODE.includes(t));
    const isEncoding = tokens.some(t => ACTION_ENCODE.includes(t));

    // Match keywords to tools
    for (const token of tokens) {
        const toolIds = KEYWORD_TOOL_MAP[token];
        if (!toolIds) continue;

        for (const toolId of toolIds) {
            const tool = tools.find(t => t.id === toolId);
            if (!tool) continue;

            // Score based on action match
            let score = 1;
            if (isDecoding && toolId.includes('decode')) score += 2;
            if (isEncoding && toolId.includes('encode')) score += 2;
            if (isDecoding && toolId.includes('decrypt')) score += 2;
            if (isEncoding && toolId.includes('encrypt')) score += 2;

            const existing = matchedTools.get(toolId);
            if (!existing || existing.score < score) {
                matchedTools.set(toolId, { tool, score });
            }
        }
    }

    // Sort by score
    const sorted = Array.from(matchedTools.values())
        .sort((a, b) => b.score - a.score)
        .map(m => m.tool);

    return sorted.slice(0, 5);
}

/**
 * Parse query into a chain suggestion
 */
export function parseChainQuery(query: string, tools: Tool[]): ChainSuggestion | null {
    const normalizedQuery = query.toLowerCase().trim();

    // Split by chain connectors
    const segments = splitByConnectors(normalizedQuery);

    if (segments.length < 2) {
        return null; // Not a chain query
    }

    const steps: ChainStep[] = [];

    for (const segment of segments) {
        const segmentTools = parseNaturalQuery(segment, tools);
        if (segmentTools.length > 0) {
            steps.push({
                tool: segmentTools[0],
                reason: `"${segment.trim()}"`,
            });
        }
    }

    if (steps.length < 2) {
        return null;
    }

    return {
        name: steps.map(s => s.tool.name).join(' → '),
        steps,
        confidence: 0.7,
        description: `Chain from query: "${query}"`,
    };
}

/**
 * Tokenize query string
 */
function tokenize(query: string): string[] {
    return query
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(t => t.length > 1);
}

/**
 * Split query by chain connectors
 */
function splitByConnectors(query: string): string[] {
    let normalized = query;

    for (const connector of CHAIN_CONNECTORS) {
        normalized = normalized.split(connector).join('|||');
    }

    return normalized
        .split('|||')
        .map(s => s.trim())
        .filter(s => s.length > 0);
}

/**
 * Get autocomplete suggestions for partial query
 */
export function getAutocompleteSuggestions(
    partialQuery: string,
    tools: Tool[]
): string[] {
    const lastWord = partialQuery.split(/\s+/).pop()?.toLowerCase() || '';

    if (lastWord.length < 2) return [];

    const suggestions: string[] = [];

    // Match keyword prefixes
    for (const keyword of Object.keys(KEYWORD_TOOL_MAP)) {
        if (keyword.startsWith(lastWord) && keyword !== lastWord) {
            suggestions.push(keyword);
        }
    }

    // Match tool name prefixes
    for (const tool of tools) {
        const name = tool.name.toLowerCase();
        if (name.includes(lastWord) && !suggestions.includes(tool.name)) {
            suggestions.push(tool.name);
        }
    }

    return suggestions.slice(0, 5);
}

/**
 * Search tools with fuzzy matching
 */
export function fuzzySearchTools(query: string, tools: Tool[]): Tool[] {
    const normalizedQuery = query.toLowerCase().trim();

    if (!normalizedQuery) return [];

    const scored = tools.map(tool => {
        const name = tool.name.toLowerCase();
        const description = tool.description?.toLowerCase() || '';
        const category = tool.category.toLowerCase();

        let score = 0;

        // Exact match in name
        if (name.includes(normalizedQuery)) {
            score += 100;
            if (name.startsWith(normalizedQuery)) score += 50;
            if (name === normalizedQuery) score += 100;
        }

        // Match in description
        if (description.includes(normalizedQuery)) {
            score += 30;
        }

        // Match in category
        if (category.includes(normalizedQuery)) {
            score += 20;
        }

        // Match in keywords
        const queryWords = normalizedQuery.split(/\s+/);
        for (const word of queryWords) {
            if (name.includes(word)) score += 15;
            if (description.includes(word)) score += 5;
        }

        return { tool, score };
    });

    return scored
        .filter(s => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(s => s.tool)
        .slice(0, 10);
}
