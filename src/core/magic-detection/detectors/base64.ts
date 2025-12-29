/**
 * Base64 Detector
 * 
 * Detects standard Base64 and Base64URL encoded strings
 * STRICT validation to minimize false positives
 */

import { Detector, DetectionResult } from '../types';
import { safeAtob, printableAsciiRatio, englishLikelihood } from '../utils';

// Strict Base64 patterns - no extra characters allowed
const BASE64_STRICT = /^[A-Za-z0-9+/]+={0,2}$/;
const BASE64URL_STRICT = /^[A-Za-z0-9_-]+={0,2}$/;

// Characters that invalidate Base64 detection
const INVALID_CHARS = /[,;:!@#$%^&*(){}[\]<>?|\\~`'"]/;

export const base64Detector: Detector = {
    id: 'base64',
    priority: 60,
    formats: ['base64', 'base64url'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Reject if contains invalid characters (like commas)
        if (INVALID_CHARS.test(trimmed)) return null;

        const clean = trimmed.replace(/\s/g, '');

        // Minimum length requirement - at least 8 chars for meaningful encoding
        if (clean.length < 8) return null;

        // Maximum reasonable length (avoid massive strings)
        if (clean.length > 100000) return null;

        // Check strict patterns
        const isStandard = BASE64_STRICT.test(clean);
        const isUrlSafe = BASE64URL_STRICT.test(clean);

        if (!isStandard && !isUrlSafe) return null;

        // Validate structure
        const withoutPadding = clean.replace(/=+$/, '');
        const actualPadding = clean.length - withoutPadding.length;

        // Padding validation
        if (actualPadding > 2) return null;

        // Proper padding check
        if (actualPadding > 0) {
            const expectedPadding = (4 - (withoutPadding.length % 4)) % 4;
            if (actualPadding !== expectedPadding) return null;
        }

        // For unpadded, length should make sense
        if (actualPadding === 0 && clean.length % 4 !== 0) {
            // Could be valid URL-safe Base64 without padding
            // But be stricter - require it to decode properly
        }

        // Try to decode
        const decoded = safeAtob(clean);
        if (decoded === null) return null;
        if (decoded.length === 0) return null;

        // Decoded must be substantially printable (95%+ for high confidence)
        const printableRatio = printableAsciiRatio(decoded);

        // STRICT: Only report if decoded content is highly printable
        if (printableRatio < 0.85) return null;

        // Check if input looks like natural text (should reject)
        const inputEnglishScore = englishLikelihood(trimmed);
        if (inputEnglishScore > 0.4) return null; // Looks like English, not Base64

        // Check if it looks like a code/identifier (common false positive)
        // Codes often have patterns like XXXXX-XXXXX or mixed case without making sense
        if (looksLikeCode(trimmed)) return null;

        // Calculate confidence - start conservative
        let confidence = 0.70;

        // Boost for proper padding (strong indicator)
        if (actualPadding > 0) {
            confidence += 0.15;
        }

        // Boost for very high printable ratio
        if (printableRatio >= 0.98) {
            confidence += 0.10;
        } else if (printableRatio >= 0.95) {
            confidence += 0.05;
        }

        // Penalty if it looks like hex (all hex chars, no +/)
        if (/^[0-9a-fA-F]+$/.test(withoutPadding)) {
            confidence -= 0.25;
        }

        // Minimum threshold
        if (confidence < 0.70) return null;

        confidence = Math.min(0.95, confidence);

        return {
            formatId: isUrlSafe && !isStandard ? 'base64url' : 'base64',
            confidence,
            displayName: isUrlSafe && !isStandard ? 'Base64URL' : 'Base64',
            description: `Base64 encoded (${decoded.length} bytes decoded)`,
            toolIds: ['base64-decode'],
            metadata: {
                decodedLength: decoded.length,
                hasPadding: actualPadding > 0,
                isUrlSafe: isUrlSafe && !isStandard,
                printableRatio,
            },
        };
    },

    // Decode method for multi-layer detection
    decode(input: string): string | null {
        const clean = input.trim().replace(/\s/g, '');
        return safeAtob(clean);
    },
};

/**
 * Check if string looks like a code/serial/identifier rather than Base64
 */
function looksLikeCode(str: string): boolean {
    // Has delimiters like dashes or underscores in specific patterns
    if (/^[A-Z0-9]+-[A-Z0-9]+-[A-Z0-9]+$/i.test(str)) return true;
    if (/^[A-Z0-9]+_[A-Z0-9]+_[A-Z0-9]+$/i.test(str)) return true;

    // Very short repeating patterns
    if (str.length <= 20 && /^(.{2,5})\1+$/.test(str)) return true;

    // Looks like comma-separated values
    if (str.includes(',')) return true;

    return false;
}

