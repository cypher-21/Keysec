/**
 * Only detects high-confidence formats with rule-based pattern matching
 */

import { Tool } from '@/types';
import { allTools } from '@/core/registry';

export interface DetectionResult {
    encoding: string;
    confidence: number;
    toolId: string;
    toolName: string;
    preview?: string;
    /** Detected input parameters (e.g., delimiter) to use when applying the tool */
    detectedInputs?: Record<string, unknown>;
}

export interface MagicResult {
    chain: DetectionResult[];
    finalOutput: string;
    success: boolean;
}

// Tool ID mappings for detected encodings
const DETECTION_TOOL_MAP: Record<string, string> = {
    'hex': 'hex-decode',
    'base64-image': 'base64-image-viewer',
    'base64': 'base64-decode',
    'base32': 'base32-decode',
    'url': 'url-decode',
    'jwt': 'jwt-decode',
    'binary': 'binary-decode',
    'morse': 'morse-code-decode',
    'decimal': 'decimal-decode',
    'octal': 'octal-decode',
    'uuencode': 'uudecode',
    'unicode': 'unicode-decode',
    'html': 'html-decode',
    'quoted-printable': 'quoted-printable-decode',
    'brainfuck': 'brainfuck-decode',
    'a1z26': 'a1z26-decode',
};

/**
 * Infer delimiter from input string for tools that use delimiter parameter.
 * This checks for common delimiter patterns in order of specificity.
 */
function inferDelimiter(input: string): string {
    // Check for prefixed formats first (most specific)
    if (/0x[0-9a-fA-F]{2}/i.test(input)) return '0x';
    if (/\\x[0-9a-fA-F]{2}/i.test(input)) return '\\x';
    // Check for common delimiters
    if (input.includes(' ')) return ' ';
    if (input.includes(',')) return ',';
    if (input.includes(';')) return ';';
    if (input.includes(':')) return ':';
    if (input.includes('\r\n')) return '\r\n';
    if (input.includes('\n')) return '\n';
    // No delimiter found - continuous string
    return '';
}

/**
 * Detect if input is valid hexadecimal
 * STRICT: Requires high printable ratio in decoded output
 */
function detectHex(input: string): DetectionResult | null {
    // Percent-encoded text (%XX) is URL encoding, never hex: %-stripped bytes decode
    // to printable text by coincidence and must not outrank URL detection.
    if (input.includes('%')) return null;
    // First, infer the delimiter from the raw input before cleaning
    const detectedDelimiter = inferDelimiter(input);

    // Clean based on detected delimiter
    let cleaned: string;
    if (detectedDelimiter === '0x' || detectedDelimiter === '\\x') {
        // Remove prefixes
        cleaned = input.replace(new RegExp(detectedDelimiter.replace(/\\/g, '\\\\'), 'gi'), '').replace(/[\s\n\r]/g, '');
    } else if (detectedDelimiter) {
        // Split by delimiter and join
        cleaned = input.split(detectedDelimiter).join('').replace(/[\s\n\r]/g, '');
    } else {
        // No delimiter - just remove whitespace
        cleaned = input.replace(/[\s\n\r]/g, '');
    }

    // Require at least 8 hex chars (4 bytes) to avoid short random matches
    if (cleaned.length < 8) return null;
    if (cleaned.length % 2 !== 0) return null;
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) return null;

    try {
        const decoded = hexDecode(cleaned);
        if (!decoded) return null;

        // STRICT: Always require 80% printable ratio
        const printableRatio = countPrintable(decoded) / decoded.length;
        if (printableRatio < 0.80) return null;

        return {
            encoding: 'hex',
            confidence: 0.92,
            toolId: DETECTION_TOOL_MAP['hex'],
            toolName: 'Hex Decode',
            preview: decoded.slice(0, 100),
            detectedInputs: { delimiter: detectedDelimiter }
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is valid Base64
 * STRICT: Designed to minimize false positives on random text
 */
function detectBase64(input: string): DetectionResult | null {
    const cleaned = input.replace(/[\s\n\r]/g, '');

    // Require minimum 8 characters to avoid false positives on short random text
    if (cleaned.length < 8) return null;

    // Base64 Image Detection
    const trimmed = input.trim();
    if (isBase64Image(trimmed)) {
        return {
            encoding: 'base64-image',
            confidence: 0.95,
            toolId: DETECTION_TOOL_MAP['base64-image'],
            toolName: 'Base64 Image Viewer',
            preview: 'Detected Base64 encoded image data'
        };
    }

    // Standard Base64 pattern with optional padding
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) return null;

    // Skip if this looks like Base32 (only uppercase A-Z and 2-7)
    const upperCleaned = cleaned.replace(/=/g, '').toUpperCase();
    if (/^[A-Z2-7]+$/.test(upperCleaned) && cleaned.toUpperCase() === cleaned) {
        return null; // Defer to Base32 detection
    }

    // Base64 without padding should have length divisible by 4
    // or content length mod 4 should be 0, 2, or 3 (1 is invalid)
    const contentLength = cleaned.replace(/=/g, '').length;
    if (contentLength % 4 === 1) return null; // Invalid Base64 length

    // Check padding is valid
    const paddingCount = (cleaned.match(/=/g) || []).length;
    if (paddingCount > 2) return null;
    if (paddingCount > 0 && !cleaned.endsWith('='.repeat(paddingCount))) return null;

    try {
        const decoded = atob(cleaned);
        if (!decoded) return null;

        // STRICT: Require very high printable ratio (85%) to avoid false positives
        // Random letters often decode to garbage binary
        const printableRatio = countPrintable(decoded) / decoded.length;
        if (printableRatio < 0.85) return null;

        // Additional check: decoded should not be significantly shorter than expected
        // Base64 decodes to approximately 75% of original length
        const expectedDecodedLength = Math.floor(contentLength * 0.75);
        if (decoded.length < expectedDecodedLength * 0.8) return null;

        return {
            encoding: 'base64',
            confidence: 0.90,
            toolId: DETECTION_TOOL_MAP['base64'],
            toolName: 'Base64 Decode',
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is URL encoded
 */
function detectUrlEncoding(input: string): DetectionResult | null {
    // Must contain at least one %XX pattern
    const urlPatternCount = (input.match(/%[0-9A-Fa-f]{2}/g) || []).length;
    if (urlPatternCount < 1) return null;

    // Ratio of encoded chars should be significant
    const encodedLength = urlPatternCount * 3;
    if (encodedLength / input.length < 0.1) return null;

    try {
        const decoded = decodeURIComponent(input);
        if (decoded === input) return null; // No change means no encoding

        return {
            encoding: 'url',
            confidence: 0.9,
            toolId: DETECTION_TOOL_MAP['url'],
            toolName: 'URL Decode',
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Split a JWT into pretty-printed header/payload JSON plus the raw signature, for structured display.
 */
export function decodeJwtParts(input: string): { header: string; payload: string; signature: string } | null {
    const parts = input.trim().split('.');
    if (parts.length !== 3) return null;
    try {
        const decode = (segment: string) => {
            const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
            const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
            return JSON.stringify(JSON.parse(atob(padded)), null, 2);
        };
        return { header: decode(parts[0]), payload: decode(parts[1]), signature: parts[2] };
    } catch {
        return null;
    }
}

/**
 * Detect if input is a JWT token
 */
function detectJwt(input: string): DetectionResult | null {
    const cleaned = input.trim();
    const parts = cleaned.split('.');
    if (parts.length !== 3) return null;

    // Each part should be base64url encoded
    const base64urlPattern = /^[A-Za-z0-9_-]+$/;
    if (!parts.every(part => base64urlPattern.test(part))) return null;

    try {
        // Try to decode header
        const header = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
        if (!header.alg) return null;

        // Try to decode payload
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));

        return {
            encoding: 'jwt',
            confidence: 0.95,
            toolId: DETECTION_TOOL_MAP['jwt'],
            toolName: 'JWT Decode',
            preview: JSON.stringify(payload, null, 2).slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is binary (0s and 1s)
 */
function detectBinary(input: string): DetectionResult | null {
    // Infer delimiter for binary input
    const detectedDelimiter = inferDelimiter(input);

    // Clean based on detected delimiter
    let cleaned: string;
    if (detectedDelimiter) {
        cleaned = input.split(detectedDelimiter).join('').replace(/[\s\n\r]/g, '');
    } else {
        cleaned = input.replace(/[\s\n\r]/g, '');
    }

    if (cleaned.length < 8) return null;
    if (cleaned.length % 8 !== 0) return null;
    if (!/^[01]+$/.test(cleaned)) return null;

    try {
        const decoded = binaryDecode(cleaned);
        if (!decoded) return null;

        const printableRatio = countPrintable(decoded) / decoded.length;
        if (printableRatio < 0.7) return null;

        return {
            encoding: 'binary',
            confidence: 0.9,
            toolId: DETECTION_TOOL_MAP['binary'],
            toolName: 'Binary to Text',
            preview: decoded.slice(0, 100),
            detectedInputs: { delimiter: detectedDelimiter }
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is Base32
 * STRICT: Requires valid structure and high printable ratio
 */
function detectBase32(input: string): DetectionResult | null {
    const cleaned = input.replace(/[\s\n\r]/g, '').toUpperCase();

    // Require minimum 16 chars to avoid false positives (Base32 is verbose)
    if (cleaned.length < 16) return null;
    if (!/^[A-Z2-7]+=*$/.test(cleaned)) return null;

    // Base32 uses padding to make length multiple of 8
    const paddingCount = (cleaned.match(/=/g) || []).length;
    if (paddingCount > 6) return null;

    // Valid Base32 content length (without padding) mod 8 can only be 0, 2, 4, 5, 7
    // (values 1, 3, 6 are invalid)
    const withoutPadding = cleaned.replace(/=/g, '');
    const contentMod = withoutPadding.length % 8;
    if ([1, 3, 6].includes(contentMod)) return null;

    try {
        const decoded = base32Decode(cleaned);
        if (!decoded) return null;

        // STRICT: Always require 85% printable ratio
        const printableRatio = countPrintable(decoded) / decoded.length;
        if (printableRatio < 0.85) return null;

        return {
            encoding: 'base32',
            confidence: 0.88,
            toolId: DETECTION_TOOL_MAP['base32'],
            toolName: 'Base32 Decode',
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is Morse code
 * Morse code is very unique - only contains . - / and spaces
 */
function detectMorse(input: string): DetectionResult | null {
    const cleaned = input.trim();

    // Minimum length for Morse code (at least ".-" for "A")
    if (cleaned.length < 2) return null;

    // Morse code should only contain dots, dashes, spaces, and word separators
    // Valid chars: . - / | space tab newline
    if (!/^[.\-\s\/|]+$/.test(cleaned)) return null;

    // Must contain at least some dots or dashes (the actual morse symbols)
    const morseSymbols = cleaned.replace(/[\s\/|]/g, '');
    if (!/^[.\-]+$/.test(morseSymbols)) return null;

    // Must have a reasonable mix of dots and dashes
    const dotCount = (cleaned.match(/\./g) || []).length;
    const dashCount = (cleaned.match(/-/g) || []).length;

    // Should have both dots and dashes for any meaningful message
    if (dotCount === 0 || dashCount === 0) return null;

    // Must have spaces or separators between letters
    if (!/[\s\/|]/.test(cleaned)) return null;

    // Try to decode and verify it produces readable text
    try {
        const decoded = morseDecode(cleaned);
        if (!decoded || decoded.length < 1) return null;

        // Decoded should have some recognizable characters
        // (Morse decode returns ? for unknown patterns)
        const unknownRatio = (decoded.match(/\?/g) || []).length / decoded.length;
        if (unknownRatio > 0.3) return null; // Too many unknown characters

        return {
            encoding: 'morse',
            confidence: 0.95, // Very high confidence - Morse is very unique
            toolId: DETECTION_TOOL_MAP['morse'],
            toolName: 'Morse Code Decode',
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is A1Z26 cipher encoded (A=1, B=2, ..., Z=26)
 * Format: delimiter-separated numbers strictly in range 1-26
 * STRICT: Numbers must ALL be in 1-26 range to avoid overlap with decimal encoding
 */
function detectA1Z26(input: string): DetectionResult | null {
    // Infer delimiter
    const detectedDelimiter = inferDelimiter(input);

    // Split by common delimiters
    const parts = input.trim().split(/[\s,;-]+/).filter(p => p.length > 0);

    // Need at least 3 numbers to avoid false positives on short sequences
    if (parts.length < 3) return null;

    // ALL parts must be valid numbers in 1-26 range (strict A1Z26)
    const numbers: number[] = [];
    for (const p of parts) {
        // Must be purely numeric (no leading zeros except for single digit)
        if (!/^\d+$/.test(p)) return null;
        const num = parseInt(p, 10);
        if (isNaN(num) || num < 1 || num > 26) return null;
        numbers.push(num);
    }

    // Require some variety (not all same value)
    const uniqueValues = new Set(numbers);
    if (uniqueValues.size < 2) return null;

    try {
        // Decode: each number maps to a letter (1=A, 26=Z)
        const decoded = numbers.map(n => String.fromCharCode(n + 64)).join('');
        if (!decoded) return null;

        return {
            encoding: 'a1z26',
            confidence: 0.85,
            toolId: DETECTION_TOOL_MAP['a1z26'],
            toolName: 'A1Z26 Decode',
            preview: decoded.slice(0, 100),
            detectedInputs: { delimiter: detectedDelimiter || ' ' }
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is decimal-encoded text
 * Format: space, comma, or semicolon separated decimal values (0-255)
 */
function detectDecimal(input: string): DetectionResult | null {
    // Infer delimiter
    const detectedDelimiter = inferDelimiter(input);

    // Split by common delimiters
    const parts = input.trim().split(/[\s,;]+/).filter(p => p.length > 0);

    // Need at least 3 numbers to avoid false positives
    if (parts.length < 3) return null;

    // All parts must be valid decimal numbers 0-255 (ASCII range)
    const numbers = parts.map(p => parseInt(p, 10));
    if (numbers.some(n => isNaN(n) || n < 0 || n > 255)) return null;

    // Check if these look like actual ASCII chars (not all zeros, not all same)
    const uniqueValues = new Set(numbers);
    if (uniqueValues.size < 2) return null; // All same value - unlikely real text

    try {
        const decoded = String.fromCharCode(...numbers);
        if (!decoded) return null;

        // Require high printable ratio
        const printableRatio = countPrintable(decoded) / decoded.length;
        if (printableRatio < 0.80) return null;

        return {
            encoding: 'decimal',
            confidence: 0.88,
            toolId: DETECTION_TOOL_MAP['decimal'],
            toolName: 'Decimal Decode',
            preview: decoded.slice(0, 100),
            detectedInputs: { delimiter: detectedDelimiter || ' ' }
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is octal-encoded text
 * Format: space, comma, or semicolon separated octal values (0-377 for ASCII)
 */
function detectOctal(input: string): DetectionResult | null {
    // Infer delimiter
    const detectedDelimiter = inferDelimiter(input);

    // Split by common delimiters
    const parts = input.trim().split(/[\s,;]+/).filter(p => p.length > 0);

    // Need at least 3 numbers to avoid false positives
    if (parts.length < 3) return null;

    // All parts must be valid octal numbers (only 0-7 digits)
    if (!parts.every(p => /^[0-7]+$/.test(p))) return null;

    // Parse as octal and check range 0-377 (0-255 in decimal)
    const numbers = parts.map(p => parseInt(p, 8));
    if (numbers.some(n => isNaN(n) || n < 0 || n > 255)) return null;

    // Check if these look like actual ASCII chars
    const uniqueValues = new Set(numbers);
    if (uniqueValues.size < 2) return null;

    try {
        const decoded = String.fromCharCode(...numbers);
        if (!decoded) return null;

        // Require high printable ratio
        const printableRatio = countPrintable(decoded) / decoded.length;
        if (printableRatio < 0.80) return null;

        return {
            encoding: 'octal',
            confidence: 0.88,
            toolId: DETECTION_TOOL_MAP['octal'],
            toolName: 'Octal Decode',
            preview: decoded.slice(0, 100),
            detectedInputs: { delimiter: detectedDelimiter || ' ' }
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is UUEncoded
 * Very unique format with "begin XXX filename" header
 */
function detectUUEncode(input: string): DetectionResult | null {
    const trimmed = input.trim();

    // Must start with "begin " followed by mode (octal) and filename
    if (!/^begin\s+\d{3}\s+\S+/i.test(trimmed)) return null;

    // Must contain "end" marker
    if (!/\nend\s*$/i.test(trimmed) && !/\n`\s*\nend/i.test(trimmed)) return null;

    // Check for valid UUEncoded lines (start with length char, printable ASCII)
    const lines = trimmed.split('\n');
    if (lines.length < 3) return null;

    // Skip header, check at least one data line
    const dataLines = lines.slice(1).filter(l => l.trim() && !l.startsWith('end') && l !== '`');
    if (dataLines.length === 0) return null;

    // Each data line should start with a length character (space to underscore range)
    const validLines = dataLines.filter(l => {
        const firstChar = l.charCodeAt(0);
        return firstChar >= 32 && firstChar <= 96; // Valid UUEncode length chars
    });

    if (validLines.length < dataLines.length * 0.8) return null;

    return {
        encoding: 'uuencode',
        confidence: 0.95,
        toolId: DETECTION_TOOL_MAP['uuencode'],
        toolName: 'UUDecode',
        preview: 'Detected UUEncoded data'
    };
}

/**
 * Detect if input is Unicode code points (U+XXXX format)
 */
function detectUnicode(input: string): DetectionResult | null {
    const cleaned = input.trim();

    // Must contain U+ patterns
    if (!/U\+[0-9A-Fa-f]{4,6}/i.test(cleaned)) return null;

    // Extract all U+XXXX patterns
    const matches = cleaned.match(/U\+[0-9A-Fa-f]{4,6}/gi);
    if (!matches || matches.length < 2) return null;

    // Most of the content should be U+ patterns
    const patternLength = matches.join(' ').length;
    const totalLength = cleaned.replace(/\s+/g, ' ').length;
    if (patternLength / totalLength < 0.7) return null;

    try {
        // Try to decode
        const decoded = matches.map(m => {
            const codePoint = parseInt(m.slice(2), 16);
            return String.fromCodePoint(codePoint);
        }).join('');

        if (!decoded) return null;

        return {
            encoding: 'unicode',
            confidence: 0.92,
            toolId: DETECTION_TOOL_MAP['unicode'],
            toolName: 'Unicode Decode',
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input contains HTML entities
 */
function detectHtmlEntities(input: string): DetectionResult | null {
    const trimmed = input.trim();
    if (trimmed.length < 4) return null;

    // Count HTML entity patterns
    const namedEntities = (trimmed.match(/&[a-zA-Z]+;/g) || []).length;
    const numericEntities = (trimmed.match(/&#\d+;/g) || []).length;
    const hexEntities = (trimmed.match(/&#x[0-9a-fA-F]+;/g) || []).length;

    const totalEntities = namedEntities + numericEntities + hexEntities;

    // Must have at least 2 entities to be meaningful
    if (totalEntities < 2) return null;

    // Entities should make up a reasonable portion of the content
    const entityChars = (namedEntities * 5) + (numericEntities * 5) + (hexEntities * 6); // avg entity length
    if (entityChars / trimmed.length < 0.15) return null;

    try {
        // Decode using DOM parser
        const doc = new DOMParser().parseFromString(`<!doctype html><body>${trimmed}`, 'text/html');
        const decoded = doc.body.textContent || '';

        if (decoded === trimmed) return null; // No change means no entities

        return {
            encoding: 'html',
            confidence: 0.90,
            toolId: DETECTION_TOOL_MAP['html'],
            toolName: 'HTML Decode',
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is Quoted-Printable encoded
 */
function detectQuotedPrintable(input: string): DetectionResult | null {
    const trimmed = input.trim();
    if (trimmed.length < 4) return null;

    // Count =XX hex sequences (but not URL-style %XX)
    const qpSequences = trimmed.match(/=[0-9A-Fa-f]{2}/g) || [];
    if (qpSequences.length < 2) return null;

    // Should not look like URL encoding (which uses %)
    const urlSequences = (trimmed.match(/%[0-9A-Fa-f]{2}/g) || []).length;
    if (urlSequences > qpSequences.length) return null;

    // QP sequences should be a meaningful portion
    const qpChars = qpSequences.length * 3;
    if (qpChars / trimmed.length < 0.1) return null;

    try {
        // Decode: =XX -> char, =\n -> (soft line break, removed)
        const decoded = trimmed
            .replace(/=\r?\n/g, '')
            .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

        if (decoded === trimmed) return null;

        return {
            encoding: 'quoted-printable',
            confidence: 0.88,
            toolId: DETECTION_TOOL_MAP['quoted-printable'],
            toolName: 'Quoted-Printable Decode',
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is Brainfuck code
 * Very unique - only 8 characters: ><+-.,[]  
 */
function detectBrainfuck(input: string): DetectionResult | null {
    const cleaned = input.replace(/\s/g, '');

    // Minimum length for meaningful Brainfuck
    if (cleaned.length < 8) return null;

    // Must only contain Brainfuck characters
    if (!/^[><+\-.,\[\]]+$/.test(cleaned)) return null;

    // Must have balanced brackets
    let depth = 0;
    for (const char of cleaned) {
        if (char === '[') depth++;
        else if (char === ']') depth--;
        if (depth < 0) return null; // Unbalanced
    }
    if (depth !== 0) return null; // Unbalanced

    // Should have at least one loop and some operations
    if (!cleaned.includes('[') || !cleaned.includes(']')) return null;
    if (!cleaned.includes('+') && !cleaned.includes('-')) return null;

    // Should have output instruction for detection (otherwise just computation)
    if (!cleaned.includes('.')) return null;

    return {
        encoding: 'brainfuck',
        confidence: 0.95,
        toolId: DETECTION_TOOL_MAP['brainfuck'],
        toolName: 'Brainfuck Decoder',
        preview: 'Detected Brainfuck code'
    };
}

// Morse code character map
const MORSE_TO_CHAR: Record<string, string> = {
    '.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E',
    '..-.': 'F', '--.': 'G', '....': 'H', '..': 'I', '.---': 'J',
    '-.-': 'K', '.-..': 'L', '--': 'M', '-.': 'N', '---': 'O',
    '.--.': 'P', '--.-': 'Q', '.-.': 'R', '...': 'S', '-': 'T',
    '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X', '-.--': 'Y',
    '--..': 'Z', '-----': '0', '.----': '1', '..---': '2', '...--': '3',
    '....-': '4', '.....': '5', '-....': '6', '--...': '7', '---..': '8',
    '----.': '9', '.-.-.-': '.', '--..--': ',', '..--..': '?', '.----.': "'",
    '-.-.--': '!', '-..-.': '/', '-.--.': '(', '-.--.-': ')', '.-...': '&',
    '---...': ':', '-.-.-.': ';', '-...-': '=', '.-.-.': '+', '-....-': '-',
    '..--.-': '_', '.-..-.': '"', '...-..-': '$', '.--.-.': '@'
};

/**
 * Decode Morse code to text
 */
function morseDecode(morse: string): string {
    // Normalize word separators
    const normalized = morse.trim();

    // Detect and normalize word delimiter
    const wordDelimiters = [' / ', '/', ' // ', ' | ', '\n\n', '\t'];
    let wordDelim = ' / ';
    for (const delim of wordDelimiters) {
        if (normalized.includes(delim)) {
            wordDelim = delim;
            break;
        }
    }

    // Split into words
    const words = normalized.split(wordDelim);

    // Decode each word
    return words.map(word => {
        // Split word into letters (by space or other separators)
        const letters = word.trim().split(/[\s,;:]+/).filter(l => l);
        return letters.map(letter => MORSE_TO_CHAR[letter] || '?').join('');
    }).join(' ');
}

// Helper functions
function hexDecode(hex: string): string {
    let result = '';
    for (let i = 0; i < hex.length; i += 2) {
        result += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
    }
    return result;
}

function binaryDecode(binary: string): string {
    let result = '';
    for (let i = 0; i < binary.length; i += 8) {
        result += String.fromCharCode(parseInt(binary.slice(i, i + 8), 2));
    }
    return result;
}

/**
 * RFC 4648 Base32 decode
 */
function base32Decode(input: string): string | null {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const cleaned = input.toUpperCase().replace(/=/g, '');

    let bits = '';
    for (const char of cleaned) {
        const idx = alphabet.indexOf(char);
        if (idx === -1) return null;
        bits += idx.toString(2).padStart(5, '0');
    }

    let result = '';
    for (let i = 0; i + 8 <= bits.length; i += 8) {
        const byte = parseInt(bits.slice(i, i + 8), 2);
        result += String.fromCharCode(byte);
    }

    return result || null;
}

function countPrintable(str: string): number {
    let count = 0;
    for (let i = 0; i < str.length; i++) {
        const code = str.charCodeAt(i);
        // Printable ASCII (space to ~) plus common whitespace
        if ((code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13) {
            count++;
        }
    }
    return count;
}

// Helper for base64 image detection
const isBase64Image = (text: string): boolean => {
    if (text.length > 5000000) return false; // Limit check for very large strings
    const base64Regex = /^(?:data:image\/(?:png|jpeg|jpg|gif|webp|svg\+xml);base64,)?(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
    // Check for common headers if no data URI
    if (!text.startsWith('data:image')) {
        const commonHeaders = ['/9j/', 'iVBORw0KGgo', 'R0lGOD', 'UklGR'];
        if (commonHeaders.some(h => text.startsWith(h))) return base64Regex.test(text);
        return false;
    }
    return base64Regex.test(text);
};

/**
 * Detect the encoding of input data
 * Returns the highest-confidence detection or null
 */
export const detectEncoding = (input: string): DetectionResult | null => {
    if (!input || input.trim().length === 0) return null;

    const detectors = [
        detectBrainfuck,    // Very unique - 8 chars only (95%)
        detectUUEncode,     // Very unique - header format (95%)
        detectMorse,        // Very unique - dots/dashes (95%)
        detectJwt,          // Three-part structure (95%)
        detectUnicode,      // U+XXXX format (92%)
        detectUrlEncoding,  // %XX format (90%)
        detectHtmlEntities, // &xxx; format (90%)
        detectQuotedPrintable, // =XX format (88%)
        detectA1Z26,        // 1-26 range, before decimal (85%)
        detectDecimal,      // Before octal (88%)
        detectOctal,        // 0-377 range (88%)
        detectHex,          // Hex pairs (92%)
        detectBinary,       // 8-bit groups (90%)
        detectBase32,       // A-Z2-7 (88%)
        detectBase64,       // A-Za-z0-9+/= (90%)
    ];

    let bestResult: DetectionResult | null = null;

    for (const detector of detectors) {
        const result = detector(input);
        if (result && (!bestResult || result.confidence > bestResult.confidence)) {
            bestResult = result;
        }
    }

    return bestResult;
}

/**
 * Apply a single decoding step
 */
function applyDecoding(input: string, encoding: string): string | null {
    try {
        switch (encoding) {
            case 'hex': {
                // Mirror detectHex cleaning so detection and chain decoding agree on delimiters/prefixes.
                const delimiter = inferDelimiter(input);
                let cleaned: string;
                if (delimiter === '0x' || delimiter === '\\x') {
                    cleaned = input.replace(new RegExp(delimiter.replace(/\\/g, '\\\\'), 'gi'), '');
                } else if (delimiter) {
                    cleaned = input.split(delimiter).join('');
                } else {
                    cleaned = input;
                }
                return hexDecode(cleaned.replace(/[\s\n\r]/g, ''));
            }
            case 'base64': {
                const cleaned = input.replace(/[\s\n\r]/g, '');
                return atob(cleaned);
            }
            case 'url':
                return decodeURIComponent(input);
            case 'binary': {
                const cleaned = input.replace(/[\s\n\r]/g, '');
                return binaryDecode(cleaned);
            }
            case 'base32': {
                const cleaned = input.replace(/[\s\n\r]/g, '').toUpperCase();
                return base32Decode(cleaned);
            }
            case 'jwt': {
                // For JWT, just return the payload as JSON
                const parts = input.trim().split('.');
                if (parts.length === 3) {
                    const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
                    return payload;
                }
                return null;
            }
            case 'morse': {
                // Decode morse code
                return morseDecode(input);
            }
            case 'decimal': {
                // Decode decimal (space/comma separated ASCII codes)
                const parts = input.trim().split(/[\s,;]+/).filter(p => p.length > 0);
                const numbers = parts.map(p => parseInt(p, 10));
                return String.fromCharCode(...numbers);
            }
            case 'a1z26': {
                // Decode A1Z26 cipher (1=A, 2=B, ..., 26=Z)
                const a1z26Parts = input.trim().split(/[\s,;-]+/).filter(p => p.length > 0);
                return a1z26Parts.map(p => {
                    const num = parseInt(p, 10);
                    return (num >= 1 && num <= 26) ? String.fromCharCode(num + 64) : '';
                }).join('');
            }
            case 'octal': {
                // Decode octal (space/comma separated octal codes)
                const parts = input.trim().split(/[\s,;]+/).filter(p => p.length > 0);
                const numbers = parts.map(p => parseInt(p, 8));
                return String.fromCharCode(...numbers);
            }
            case 'uuencode': {
                // Decode UUEncoded data
                const decode = (c: string) => c === '`' ? 0 : c.charCodeAt(0) - 32;
                const lines = input.split('\n').filter(l => !l.startsWith('begin') && !l.startsWith('end') && l.trim());
                const bytes: number[] = [];
                for (const line of lines) {
                    const len = decode(line[0]);
                    for (let i = 1, b = 0; b < len && i < line.length; i += 4, b += 3) {
                        const c1 = decode(line[i]), c2 = decode(line[i + 1] || '`'), c3 = decode(line[i + 2] || '`'), c4 = decode(line[i + 3] || '`');
                        if (b < len) bytes.push((c1 << 2) | (c2 >> 4));
                        if (b + 1 < len) bytes.push(((c2 & 15) << 4) | (c3 >> 2));
                        if (b + 2 < len) bytes.push(((c3 & 3) << 6) | c4);
                    }
                }
                return new TextDecoder().decode(new Uint8Array(bytes));
            }
            case 'unicode': {
                // Decode U+XXXX format
                const matches = input.match(/U\+[0-9A-Fa-f]{4,6}/gi) || [];
                return matches.map(m => String.fromCodePoint(parseInt(m.slice(2), 16))).join('');
            }
            case 'html': {
                // Decode HTML entities
                const doc = new DOMParser().parseFromString(`<!doctype html><body>${input}`, 'text/html');
                return doc.body.textContent || '';
            }
            case 'quoted-printable': {
                // Decode Quoted-Printable
                return input.replace(/=\r?\n/g, '').replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
            }
            case 'brainfuck': {
                // Run Brainfuck interpreter
                const code = input.replace(/[^><+\-.,\[\]]/g, '');
                const tape = new Array(30000).fill(0);
                let ptr = 0, output = '';
                const loopStack: number[] = [];
                for (let i = 0; i < code.length && output.length < 1000; i++) {
                    const cmd = code[i];
                    if (cmd === '>') ptr++;
                    else if (cmd === '<') ptr--;
                    else if (cmd === '+') tape[ptr] = (tape[ptr] + 1) & 255;
                    else if (cmd === '-') tape[ptr] = (tape[ptr] - 1 + 256) & 255;
                    else if (cmd === '.') output += String.fromCharCode(tape[ptr]);
                    else if (cmd === '[') {
                        if (tape[ptr] === 0) {
                            let depth = 1;
                            while (depth > 0) { i++; if (code[i] === '[') depth++; else if (code[i] === ']') depth--; }
                        } else {
                            loopStack.push(i);
                        }
                    } else if (cmd === ']') {
                        if (tape[ptr] !== 0) i = loopStack[loopStack.length - 1] - 1;
                        else loopStack.pop();
                    }
                }
                return output;
            }
            default:
                return null;
        }
    } catch {
        return null;
    }
}

/**
 * Run magic detection chain - decode nested encodings
 * @param input The input string to analyze
 * @param maxDepth Maximum decoding depth (default 5)
 */
export function runMagicChain(input: string, maxDepth: number = 5): MagicResult {
    const chain: DetectionResult[] = [];
    let current = input;
    let depth = 0;

    while (depth < maxDepth) {
        const detection = detectEncoding(current);
        if (!detection) break;

        // Skip JWT after first detection (it decodes to JSON, not nested encoding)
        if (detection.encoding === 'jwt' && chain.length > 0) break;

        chain.push(detection);

        const decoded = applyDecoding(current, detection.encoding);
        if (!decoded || decoded === current) break;

        current = decoded;
        depth++;
    }

    return {
        chain,
        finalOutput: current,
        success: chain.length > 0
    };
}

/**
 * Get Tool object from tool ID
 */
export function getToolById(toolId: string): Tool | undefined {
    return allTools.find(t => t.id === toolId);
}

// ============================================================================
// Types and classes for Magic Bar compatibility
// ============================================================================

export interface CharacterStats {
    printable: number;
    alphanumeric: number;
    hex: number;
    base64: number;
    binary: number;
    whitespace: number;
    control: number;
}

export interface EntropyAnalysis {
    shannon: number;
    interpretation: string;
    isHighEntropy: boolean;
}

export interface LayerInfo {
    depth: number;
    formatId: string;
    displayName: string;
    confidence: number;
    toolId: string;
    preview?: string;
}

export interface ConfidenceBreakdown {
    pattern: number;
    validation: number;
    entropy: number;
    length: number;
    explanation: string;
}

export interface MagicSuggestion {
    tool: Tool;
    confidence: number;
    reason: string;
    detectedFormat?: string;
    metadata?: Record<string, unknown>;
    confidenceBreakdown?: ConfidenceBreakdown;
    layers?: LayerInfo[];
}

export interface DetailedAnalysis {
    inputPreview: string;
    inputLength: number;
    characterStats: CharacterStats;
    entropy: EntropyAnalysis;
    detections: DetectionResult[];
    layers: LayerInfo[];
    chains: unknown[];
    summary: string;
}

/**
 * Get confidence level color class
 */
export function getConfidenceColor(confidence: number): string {
    if (confidence >= 0.90) return 'text-green-600 dark:text-green-400';
    if (confidence >= 0.70) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-orange-600 dark:text-orange-400';
}

/**
 * MagicDetectionEngine - Simplified engine for format detection
 */
export class MagicDetectionEngine {
    /**
     * Analyze input and return tool suggestions
     */
    static analyze(input: string, tools: Tool[]): MagicSuggestion[] {
        const detection = detectEncoding(input);
        if (!detection) return [];

        const tool = tools.find(t => t.id === detection.toolId);
        if (!tool) return [];

        return [{
            tool,
            confidence: detection.confidence,
            reason: `Detected ${detection.toolName}`,
            detectedFormat: detection.encoding,
            confidenceBreakdown: {
                pattern: detection.confidence,
                validation: detection.confidence,
                entropy: 0.8,
                length: 0.8,
                explanation: `${Math.round(detection.confidence * 100)}% confidence based on pattern analysis`
            }
        }];
    }

    /**
     * Detect formats (returns array for compatibility)
     */
    static detect(input: string): DetectionResult[] {
        const result = detectEncoding(input);
        return result ? [result] : [];
    }

    /**
     * Deep detection with layers
     */
    static detectDeep(input: string): DetectionResult | null {
        return detectEncoding(input);
    }
}

/**
 * MagicAnalyzer - Provides detailed "What is this?" analysis
 */
export class MagicAnalyzer {
    static analyze(input: string): DetailedAnalysis {
        const trimmed = input.trim();
        const characterStats = this.analyzeCharacters(trimmed);
        const entropy = this.calculateEntropy(trimmed);
        const detection = detectEncoding(trimmed);
        const detections = detection ? [detection] : [];

        return {
            inputPreview: trimmed.slice(0, 200),
            inputLength: trimmed.length,
            characterStats,
            entropy,
            detections,
            layers: [],
            chains: [],
            summary: this.generateSummary(trimmed, detection, entropy, characterStats)
        };
    }

    private static analyzeCharacters(input: string): CharacterStats {
        const stats: CharacterStats = {
            printable: 0, alphanumeric: 0, hex: 0, base64: 0,
            binary: 0, whitespace: 0, control: 0
        };

        const base64Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
        const hexChars = '0123456789abcdefABCDEF';

        for (let i = 0; i < input.length; i++) {
            const char = input[i];
            const code = input.charCodeAt(i);

            if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
                stats.control++;
            } else if (char === ' ' || char === '\t' || char === '\n' || char === '\r') {
                stats.whitespace++;
                stats.printable++;
            } else if (code >= 32 && code < 127) {
                stats.printable++;
                if (/[a-zA-Z0-9]/.test(char)) stats.alphanumeric++;
                if (hexChars.includes(char)) stats.hex++;
                if (base64Chars.includes(char)) stats.base64++;
                if (char === '0' || char === '1') stats.binary++;
            }
        }

        const total = input.length || 1;
        return {
            printable: Math.round((stats.printable / total) * 100),
            alphanumeric: Math.round((stats.alphanumeric / total) * 100),
            hex: Math.round((stats.hex / total) * 100),
            base64: Math.round((stats.base64 / total) * 100),
            binary: Math.round((stats.binary / total) * 100),
            whitespace: Math.round((stats.whitespace / total) * 100),
            control: Math.round((stats.control / total) * 100)
        };
    }

    private static calculateEntropy(input: string): EntropyAnalysis {
        if (!input.length) {
            return { shannon: 0, interpretation: 'Empty input', isHighEntropy: false };
        }

        const freq = new Map<string, number>();
        for (const char of input) {
            freq.set(char, (freq.get(char) || 0) + 1);
        }

        let entropy = 0;
        for (const count of freq.values()) {
            const p = count / input.length;
            entropy -= p * Math.log2(p);
        }

        const normalized = Math.min(8, entropy);
        let interpretation: string;
        let isHighEntropy = false;

        if (normalized < 3.0) {
            interpretation = 'Low entropy: likely plain text or repeated patterns';
        } else if (normalized < 4.5) {
            interpretation = 'Medium entropy: mixed content or simple encoding';
        } else if (normalized < 6.0) {
            interpretation = 'High entropy: likely Base64, hex, or similar encoding';
            isHighEntropy = true;
        } else {
            interpretation = 'Very high entropy: possibly compressed or encrypted data';
            isHighEntropy = true;
        }

        return {
            shannon: Math.round(normalized * 100) / 100,
            interpretation,
            isHighEntropy
        };
    }

    private static generateSummary(
        input: string,
        detection: DetectionResult | null,
        entropy: EntropyAnalysis,
        chars: CharacterStats
    ): string {
        const parts: string[] = [`${input.length} characters`];

        if (chars.alphanumeric >= 95) parts.push('alphanumeric only');
        else if (chars.hex >= 95) parts.push('hexadecimal characters');
        else if (chars.binary >= 95) parts.push('binary (0s and 1s)');

        if (entropy.isHighEntropy) parts.push('high entropy (encoded)');

        if (detection) {
            parts.push(`likely ${detection.toolName} (${Math.round(detection.confidence * 100)}%)`);
        }

        return parts.join(' • ');
    }
}
