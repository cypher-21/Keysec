/**
 * Hexadecimal Detector
 * 
 * Detects hex-encoded data in various formats:
 * - Continuous: 48656c6c6f
 * - Spaced: 48 65 6c 6c 6f
 * - Colon-separated: 48:65:6c:6c:6f
 * - Prefixed: 0x48656c6c6f
 * 
 * STRICT validation to minimize false positives
 */

import { Detector, DetectionResult } from '../types';
import { hexDecode, printableAsciiRatio, HASH_LENGTHS, englishLikelihood } from '../utils';

// Patterns for different hex formats
const CONTINUOUS_HEX = /^(?:0x)?[0-9a-fA-F]+$/;
const SPACED_HEX = /^(?:0x)?[0-9a-fA-F]{2}(?:[\s:][0-9a-fA-F]{2})+$/;

export const hexDetector: Detector = {
    id: 'hex',
    priority: 70,
    formats: ['hex'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Reject if it looks like English text
        if (englishLikelihood(trimmed) > 0.3) return null;

        // Check for spaced/delimited format first (more reliable)
        if (SPACED_HEX.test(trimmed)) {
            return detectSpacedHex(trimmed);
        }

        // Check for continuous format (more prone to false positives)
        if (CONTINUOUS_HEX.test(trimmed)) {
            return detectContinuousHex(trimmed);
        }

        return null;
    },

    decode(input: string): string | null {
        return hexDecode(input);
    },
};

function detectSpacedHex(input: string): DetectionResult | null {
    const decoded = hexDecode(input);
    if (decoded === null) return null;
    if (decoded.length < 3) return null;

    const printableRatio = printableAsciiRatio(decoded);

    // Spaced hex is likely intentional - require high printable ratio
    if (printableRatio < 0.85) return null;

    let confidence = 0.85;

    // Boost for very high printable content
    if (printableRatio > 0.95) {
        confidence = 0.92;
    }

    return {
        formatId: 'hex',
        confidence,
        displayName: 'Hexadecimal',
        description: `Hex-encoded bytes (${decoded.length} bytes)`,
        toolIds: ['hex-decode'],
        metadata: {
            decodedLength: decoded.length,
            format: 'spaced',
            printableRatio,
        },
    };
}

function detectContinuousHex(input: string): DetectionResult | null {
    const clean = input.replace(/^0x/i, '').replace(/\s/g, '');

    // Must have even length
    if (clean.length % 2 !== 0) return null;

    // Minimum length - at least 8 hex chars (4 bytes)
    if (clean.length < 8) return null;

    // Check if this is a known hash length
    const hashTypes = HASH_LENGTHS[clean.length];
    if (hashTypes) {
        // Let hash detector handle this
        return {
            formatId: 'hex',
            confidence: 0.55, // Lower so hash detector wins
            displayName: 'Hexadecimal',
            description: `Could be ${hashTypes.join(' or ')} hash`,
            toolIds: ['hex-decode'],
            metadata: {
                decodedLength: clean.length / 2,
                possibleHash: hashTypes,
            },
        };
    }

    const decoded = hexDecode(clean);
    if (decoded === null) return null;

    const printableRatio = printableAsciiRatio(decoded);

    // STRICT: Require high printable ratio for continuous hex
    if (printableRatio < 0.90) return null;

    // Calculate confidence
    let confidence = 0.70;

    // Boost for very high printable content
    if (printableRatio >= 0.98) {
        confidence = 0.85;
    } else if (printableRatio >= 0.95) {
        confidence = 0.78;
    }

    // Boost for reasonable length
    if (decoded.length >= 5 && decoded.length <= 500) {
        confidence += 0.05;
    }

    // Minimum threshold
    if (confidence < 0.70) return null;

    return {
        formatId: 'hex',
        confidence: Math.min(0.90, confidence),
        displayName: 'Hexadecimal',
        description: `Hex-encoded data (${decoded.length} bytes)`,
        toolIds: ['hex-decode'],
        metadata: {
            decodedLength: decoded.length,
            format: 'continuous',
            printableRatio,
        },
    };
}

