/**
 * CTF Pattern Library
 * 
 * Common patterns and encodings found in CTF challenges
 */

import { Tool } from '../types';

/**
 * CTF Pattern definition
 */
export interface CTFPattern {
    id: string;
    name: string;
    description: string;
    category: 'encoding' | 'cipher' | 'hash' | 'steganography' | 'forensics' | 'crypto';
    /** Regex or function to detect this pattern */
    detect: RegExp | ((input: string) => boolean);
    /** Suggested tool IDs */
    toolIds: string[];
    /** Confidence boost for this pattern */
    confidenceBoost: number;
    /** Example hint text */
    hint?: string;
}

/**
 * All CTF patterns
 */
export const CTF_PATTERNS: CTFPattern[] = [
    // === ENCODING PATTERNS ===
    {
        id: 'ctf-double-base64',
        name: 'Double Base64',
        description: 'Base64 encoded twice (common in CTFs)',
        category: 'encoding',
        detect: (input: string) => {
            // Detect Base64 that decodes to Base64
            const b64Regex = /^[A-Za-z0-9+/]+=*$/;
            if (!b64Regex.test(input.trim().replace(/\s/g, ''))) return false;
            try {
                const decoded = atob(input.trim().replace(/\s/g, ''));
                return b64Regex.test(decoded.trim().replace(/\s/g, ''));
            } catch { return false; }
        },
        toolIds: ['base64-decode'],
        confidenceBoost: 0.15,
        hint: 'Try decoding Base64 multiple times',
    },
    {
        id: 'ctf-base64-utf16',
        name: 'Base64 + UTF-16',
        description: 'Base64 with UTF-16 encoded content',
        category: 'encoding',
        detect: /^[A-Za-z0-9+/]{20,}={0,2}$/,
        toolIds: ['base64-decode'],
        confidenceBoost: 0.1,
    },
    {
        id: 'ctf-hex-ascii',
        name: 'Hex ASCII',
        description: 'ASCII text encoded as hexadecimal',
        category: 'encoding',
        detect: /^([4-7][0-9a-fA-F])+$/,
        toolIds: ['hex-decode'],
        confidenceBoost: 0.2,
        hint: 'Hex values in printable ASCII range (40-7F)',
    },
    {
        id: 'ctf-binary-ascii',
        name: 'Binary ASCII',
        description: '8-bit binary representation of ASCII',
        category: 'encoding',
        detect: /^[01]{8}(\s*[01]{8})*$/,
        toolIds: ['binary-decode'],
        confidenceBoost: 0.25,
        hint: 'Convert each 8-bit group to character',
    },
    {
        id: 'ctf-decimal-ascii',
        name: 'Decimal ASCII',
        description: 'ASCII codes as decimal numbers',
        category: 'encoding',
        detect: /^(3[2-9]|[4-9]\d|1[0-1]\d|12[0-6])(\s+(3[2-9]|[4-9]\d|1[0-1]\d|12[0-6]))*$/,
        toolIds: ['decimal-to-text'],
        confidenceBoost: 0.2,
        hint: 'Space-separated decimal ASCII codes',
    },
    {
        id: 'ctf-octal-ascii',
        name: 'Octal ASCII',
        description: 'Octal representation of ASCII characters',
        category: 'encoding',
        detect: /^\\?[0-3][0-7]{2}(\s*\\?[0-3][0-7]{2})*$/,
        toolIds: ['octal-decode'],
        confidenceBoost: 0.2,
    },

    // === CIPHER PATTERNS ===
    {
        id: 'ctf-rot13',
        name: 'ROT13',
        description: 'Classic letter substitution cipher',
        category: 'cipher',
        detect: /^[A-Za-z\s.,!?]+$/,
        toolIds: ['rot13'],
        confidenceBoost: 0.05,
        hint: 'Try ROT13 first, then other ROT values',
    },
    {
        id: 'ctf-caesar',
        name: 'Caesar Cipher',
        description: 'Shifted alphabet cipher',
        category: 'cipher',
        detect: /^[A-Za-z\s]+$/,
        toolIds: ['caesar-cipher', 'rot13'],
        confidenceBoost: 0.05,
    },
    {
        id: 'ctf-atbash',
        name: 'Atbash Cipher',
        description: 'Reverse alphabet substitution',
        category: 'cipher',
        detect: /^[A-Za-z\s]+$/,
        toolIds: ['atbash-cipher'],
        confidenceBoost: 0.05,
    },
    {
        id: 'ctf-vigenere',
        name: 'Vigenère Cipher',
        description: 'Polyalphabetic substitution cipher',
        category: 'cipher',
        detect: /^[A-Za-z]+$/,
        toolIds: ['vigenere-cipher'],
        confidenceBoost: 0.05,
        hint: 'Look for repeating key patterns',
    },
    {
        id: 'ctf-xor-single',
        name: 'Single-byte XOR',
        description: 'XOR with single byte key',
        category: 'cipher',
        detect: /^[0-9a-fA-F]+$/,
        toolIds: ['xor-cipher'],
        confidenceBoost: 0.1,
        hint: 'Try XOR brute force with single byte',
    },
    {
        id: 'ctf-morse',
        name: 'Morse Code',
        description: 'Dots and dashes encoding',
        category: 'cipher',
        detect: /^[\.\-\s\/]+$/,
        toolIds: ['morse-decode'],
        confidenceBoost: 0.3,
    },
    {
        id: 'ctf-bacon',
        name: 'Bacon Cipher',
        description: 'Binary-like A/B encoding',
        category: 'cipher',
        detect: /^[AaBb]{5}(\s*[AaBb]{5})*$/,
        toolIds: ['bacon-cipher'],
        confidenceBoost: 0.25,
    },

    // === HASH PATTERNS ===
    {
        id: 'ctf-md5',
        name: 'MD5 Hash',
        description: '32-character hex hash',
        category: 'hash',
        detect: /^[a-fA-F0-9]{32}$/,
        toolIds: ['md5-hash', 'hash-analyzer'],
        confidenceBoost: 0.3,
        hint: 'Try hash cracking or rainbow tables',
    },
    {
        id: 'ctf-sha1',
        name: 'SHA-1 Hash',
        description: '40-character hex hash',
        category: 'hash',
        detect: /^[a-fA-F0-9]{40}$/,
        toolIds: ['sha1-hash', 'hash-analyzer'],
        confidenceBoost: 0.3,
    },
    {
        id: 'ctf-sha256',
        name: 'SHA-256 Hash',
        description: '64-character hex hash',
        category: 'hash',
        detect: /^[a-fA-F0-9]{64}$/,
        toolIds: ['sha256-hash', 'hash-analyzer'],
        confidenceBoost: 0.3,
    },

    // === MISC CTF PATTERNS ===
    {
        id: 'ctf-flag',
        name: 'CTF Flag Format',
        description: 'Standard CTF flag wrapper',
        category: 'forensics',
        detect: /^(flag|ctf|htb|thm|picoCTF)\{[^}]+\}$/i,
        toolIds: [],
        confidenceBoost: 0.5,
        hint: 'This looks like a flag!',
    },
    {
        id: 'ctf-brainfuck',
        name: 'Brainfuck',
        description: 'Esoteric programming language',
        category: 'encoding',
        detect: /^[+\-<>.,\[\]]+$/,
        toolIds: ['brainfuck-decode'],
        confidenceBoost: 0.3,
    },
    {
        id: 'ctf-ook',
        name: 'Ook! Language',
        description: 'Brainfuck variant with Ook',
        category: 'encoding',
        detect: /Ook[.!?]/i,
        toolIds: ['brainfuck-decode'],
        confidenceBoost: 0.3,
    },
    {
        id: 'ctf-jwt',
        name: 'JWT Token',
        description: 'JSON Web Token',
        category: 'crypto',
        detect: /^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/,
        toolIds: ['jwt-decode'],
        confidenceBoost: 0.4,
        hint: 'Check algorithm and try none attack',
    },
];

/**
 * Get patterns by category
 */
export function getPatternsByCategory(category: CTFPattern['category']): CTFPattern[] {
    return CTF_PATTERNS.filter(p => p.category === category);
}

/**
 * Match input against all CTF patterns
 */
export function matchCTFPatterns(input: string): CTFPattern[] {
    const trimmed = input.trim();
    const matches: CTFPattern[] = [];

    for (const pattern of CTF_PATTERNS) {
        try {
            const isMatch = typeof pattern.detect === 'function'
                ? pattern.detect(trimmed)
                : pattern.detect.test(trimmed);

            if (isMatch) {
                matches.push(pattern);
            }
        } catch {
            // Skip failed pattern
        }
    }

    return matches;
}

/**
 * Get tool suggestions from matched patterns
 */
export function getCTFToolSuggestions(
    input: string,
    tools: Tool[]
): { pattern: CTFPattern; tool: Tool; boost: number }[] {
    const patterns = matchCTFPatterns(input);
    const suggestions: { pattern: CTFPattern; tool: Tool; boost: number }[] = [];

    for (const pattern of patterns) {
        for (const toolId of pattern.toolIds) {
            const tool = tools.find(t => t.id === toolId);
            if (tool) {
                suggestions.push({
                    pattern,
                    tool,
                    boost: pattern.confidenceBoost,
                });
            }
        }
    }

    return suggestions;
}
