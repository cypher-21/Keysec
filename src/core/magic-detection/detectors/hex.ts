/**
 * Hexadecimal Detector
 * 
 * Detects hex-encoded data in various formats:
 * - Continuous: 48656c6c6f
 * - Spaced: 48 65 6c 6c 6f
 * - Colon-separated: 48:65:6c:6c:6f
 * - Prefixed: 0x48656c6c6f
 */

import { Detector, DetectionResult } from '../types';
import { hexDecode, printableAsciiRatio, HASH_LENGTHS } from '../utils';

// Patterns for different hex formats
const CONTINUOUS_HEX = /^(?:0x)?[0-9a-fA-F]+$/;
const SPACED_HEX = /^(?:0x)?[0-9a-fA-F]{2}(?:[\s:,;][0-9a-fA-F]{2})+$/;

export const hexDetector: Detector = {
    id: 'hex',
    priority: 70,
    formats: ['hex'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Check for spaced/delimited format first (more specific)
        if (SPACED_HEX.test(trimmed)) {
            return detectSpacedHex(trimmed);
        }

        // Check for continuous format
        if (CONTINUOUS_HEX.test(trimmed)) {
            return detectContinuousHex(trimmed);
        }

        return null;
    },
};

function detectSpacedHex(input: string): DetectionResult | null {
    const decoded = hexDecode(input);
    if (decoded === null) return null;
    if (decoded.length < 2) return null;

    const printableRatio = printableAsciiRatio(decoded);

    // Spaced hex is very likely intentional encoding
    let confidence = 0.90;

    // Boost for printable content
    if (printableRatio > 0.90) {
        confidence = 0.95;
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
    if (clean.length < 2) return null;

    // Check if this is a known hash length
    const hashTypes = HASH_LENGTHS[clean.length];
    if (hashTypes) {
        // This looks like a hash, let hash detector handle it
        // But still return as hex with lower priority
        return {
            formatId: 'hex',
            confidence: 0.60, // Lower so hash detector wins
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

    // Calculate confidence based on characteristics
    let confidence = 0.65;

    // Boost for printable decoded content
    if (printableRatio > 0.90) {
        confidence = 0.85;
    } else if (printableRatio > 0.70) {
        confidence = 0.75;
    }

    // Reasonable length for text encoding
    if (decoded.length >= 4 && decoded.length <= 1000) {
        confidence += 0.05;
    }

    return {
        formatId: 'hex',
        confidence: Math.min(0.95, confidence),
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
