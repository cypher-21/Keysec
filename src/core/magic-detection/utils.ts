/**
 * Magic Detection System - Shared Utilities
 * 
 * Common helper functions used by multiple detectors
 */

/**
 * Check if a string contains only characters from a given set
 */
export function containsOnly(text: string, charset: string): boolean {
    const charSet = new Set(charset);
    for (const char of text) {
        if (!charSet.has(char)) return false;
    }
    return true;
}

/**
 * Calculate the ratio of printable ASCII characters
 */
export function printableAsciiRatio(text: string): number {
    if (!text.length) return 0;
    let printable = 0;
    for (const char of text) {
        const code = char.charCodeAt(0);
        if (code >= 32 && code <= 126) printable++;
    }
    return printable / text.length;
}

/**
 * Calculate character diversity score (unique chars / total)
 */
export function charDiversity(text: string, maxExpected: number = 64): number {
    if (!text.length) return 0;
    const unique = new Set(text).size;
    return Math.min(1, unique / maxExpected);
}

/**
 * Common English words for language detection
 */
const COMMON_ENGLISH_WORDS = new Set([
    'the', 'and', 'of', 'to', 'in', 'is', 'that', 'it', 'for', 'as',
    'was', 'with', 'be', 'by', 'on', 'not', 'he', 'this', 'are', 'or',
    'his', 'from', 'at', 'which', 'but', 'have', 'an', 'had', 'they',
    'you', 'were', 'their', 'one', 'all', 'we', 'can', 'her', 'has',
    'there', 'been', 'if', 'more', 'when', 'will', 'would', 'who', 'so',
]);

/**
 * Score how "English-like" a text is (0-1)
 */
export function englishLikelihood(text: string): number {
    if (!text) return 0;

    const lower = text.toLowerCase();
    const len = text.length;

    // Letter ratio
    const letters = (text.match(/[A-Za-z]/g) || []).length / len;

    // Space ratio (English has ~15-20% spaces)
    const spaces = (text.match(/\s/g) || []).length / len;
    const spaceScore = spaces >= 0.1 && spaces <= 0.25 ? 1 : spaces > 0 ? 0.5 : 0;

    // Vowel ratio (English has ~35-40% vowels in letters)
    const letterCount = (text.match(/[A-Za-z]/g) || []).length || 1;
    const vowels = (text.match(/[aeiouAEIOU]/g) || []).length / letterCount;
    const vowelScore = vowels >= 0.25 && vowels <= 0.50 ? 1 : vowels > 0.15 ? 0.5 : 0;

    // Common word presence
    const words = lower.split(/\s+/).filter(w => w.length > 0);
    const commonWordCount = words.filter(w => COMMON_ENGLISH_WORDS.has(w)).length;
    const commonWordScore = words.length > 0 ? Math.min(1, commonWordCount / Math.max(3, words.length * 0.2)) : 0;

    // Weighted combination
    return Math.min(1,
        0.30 * letters +
        0.20 * spaceScore +
        0.20 * vowelScore +
        0.30 * commonWordScore
    );
}

/**
 * Apply ROT13 transformation
 */
export function applyROT13(text: string): string {
    return text.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
    });
}

/**
 * Check if string is valid JSON
 */
export function isValidJSON(text: string): boolean {
    try {
        const parsed = JSON.parse(text);
        return typeof parsed === 'object' && parsed !== null;
    } catch {
        return false;
    }
}

/**
 * Safe atob that handles URL-safe Base64
 */
export function safeAtob(str: string): string | null {
    try {
        // Handle URL-safe Base64
        const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
        // Add padding if needed
        const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
        return atob(padded);
    } catch {
        return null;
    }
}

/**
 * Decode hex string to text
 */
export function hexDecode(hex: string): string | null {
    try {
        const clean = hex.replace(/[\s:,;]/g, '').replace(/^0x/i, '');
        if (clean.length % 2 !== 0) return null;

        let result = '';
        for (let i = 0; i < clean.length; i += 2) {
            const byte = parseInt(clean.substring(i, i + 2), 16);
            if (isNaN(byte)) return null;
            result += String.fromCharCode(byte);
        }
        return result;
    } catch {
        return null;
    }
}

/**
 * Decode binary string to text
 */
export function binaryDecode(binary: string): string | null {
    try {
        const clean = binary.replace(/[\s,;_]/g, '');
        if (clean.length % 8 !== 0) return null;
        if (!/^[01]+$/.test(clean)) return null;

        let result = '';
        for (let i = 0; i < clean.length; i += 8) {
            const byte = parseInt(clean.substring(i, i + 8), 2);
            result += String.fromCharCode(byte);
        }
        return result;
    } catch {
        return null;
    }
}

/**
 * Decode decimal byte sequence to text
 */
export function decimalDecode(decimal: string): string | null {
    try {
        const numbers = decimal.trim().split(/[\s,]+/).filter(n => n.length > 0);
        if (numbers.length < 2) return null;

        let result = '';
        for (const n of numbers) {
            const byte = parseInt(n, 10);
            if (isNaN(byte) || byte < 0 || byte > 255) return null;
            result += String.fromCharCode(byte);
        }
        return result;
    } catch {
        return null;
    }
}

/**
 * Known hash lengths
 */
export const HASH_LENGTHS: Record<number, string[]> = {
    8: ['CRC32'],
    32: ['MD5'],
    40: ['SHA-1', 'RIPEMD-160'],
    56: ['SHA-224'],
    64: ['SHA-256', 'BLAKE2s', 'SM3'],
    96: ['SHA-384'],
    128: ['SHA-512', 'BLAKE2b'],
};
