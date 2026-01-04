/**
 * Magic Detection - CyberChef-style controlled encoding detection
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
}

export interface MagicResult {
    chain: DetectionResult[];
    finalOutput: string;
    success: boolean;
}

// Tool ID mappings for detected encodings
const DETECTION_TOOL_MAP: Record<string, string> = {
    'hex': 'hex-decode',
    'base64': 'base64-decode',
    'base32': 'base32-decode',
    'url': 'url-decode',
    'jwt': 'jwt-decode',
    'binary': 'binary-to-text',
};

/**
 * Detect if input is valid hexadecimal
 */
function detectHex(input: string): DetectionResult | null {
    const cleaned = input.replace(/[\s\n\r]/g, '');
    if (cleaned.length < 2) return null;
    if (cleaned.length % 2 !== 0) return null;
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) return null;

    // Additional check: should decode to printable or valid bytes
    try {
        const decoded = hexDecode(cleaned);
        if (!decoded) return null;

        // Check if result looks like text or valid data
        const printableRatio = countPrintable(decoded) / decoded.length;
        if (printableRatio < 0.5 && decoded.length > 10) return null;

        return {
            encoding: 'hex',
            confidence: 0.9,
            toolId: DETECTION_TOOL_MAP['hex'],
            toolName: 'Hex Decode',
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is valid Base64
 */
function detectBase64(input: string): DetectionResult | null {
    const cleaned = input.replace(/[\s\n\r]/g, '');
    if (cleaned.length < 4) return null;

    // Standard Base64 pattern with optional padding
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) return null;

    // Check padding is valid
    const paddingCount = (cleaned.match(/=/g) || []).length;
    if (paddingCount > 2) return null;
    if (paddingCount > 0 && !cleaned.endsWith('='.repeat(paddingCount))) return null;

    try {
        const decoded = atob(cleaned);
        if (!decoded) return null;

        // Check if result looks like text
        const printableRatio = countPrintable(decoded) / decoded.length;
        if (printableRatio < 0.6 && decoded.length > 10) return null;

        return {
            encoding: 'base64',
            confidence: 0.85,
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
    const cleaned = input.replace(/[\s\n\r]/g, '');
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
            preview: decoded.slice(0, 100)
        };
    } catch {
        return null;
    }
}

/**
 * Detect if input is Base32
 */
function detectBase32(input: string): DetectionResult | null {
    const cleaned = input.replace(/[\s\n\r]/g, '').toUpperCase();
    if (cleaned.length < 8) return null;
    if (!/^[A-Z2-7]+=*$/.test(cleaned)) return null;

    // Base32 uses padding to make length multiple of 8
    const paddingCount = (cleaned.match(/=/g) || []).length;
    if (paddingCount > 6) return null;

    return {
        encoding: 'base32',
        confidence: 0.8,
        toolId: DETECTION_TOOL_MAP['base32'],
        toolName: 'Base32 Decode',
        preview: undefined // Can't easily decode without library
    };
}

// Helper functions
function hexDecode(hex: string): string {
    let result = '';
    for (let i = 0; i < hex.length; i += 2) {
        result += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
    }
    return result;
}

function binaryDecode(binary: string): string {
    let result = '';
    for (let i = 0; i < binary.length; i += 8) {
        result += String.fromCharCode(parseInt(binary.substr(i, 8), 2));
    }
    return result;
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

/**
 * Detect the encoding of input data
 * Returns the highest-confidence detection or null
 */
export function detectEncoding(input: string): DetectionResult | null {
    if (!input || input.trim().length === 0) return null;

    const detectors = [
        detectJwt,      // Most specific, check first
        detectUrlEncoding,
        detectHex,
        detectBase64,
        detectBinary,
        detectBase32,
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
                const cleaned = input.replace(/[\s\n\r]/g, '');
                return hexDecode(cleaned);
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
            case 'jwt': {
                // For JWT, just return the payload as JSON
                const parts = input.trim().split('.');
                if (parts.length === 3) {
                    const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
                    return payload;
                }
                return null;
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
