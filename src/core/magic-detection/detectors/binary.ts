/**
 * Binary Detector
 * 
 * Detects binary-encoded data (0s and 1s)
 * - Continuous: 0100100001100101
 * - Spaced 8-bit: 01001000 01100101
 * 
 * STRICT validation to minimize false positives
 */

import { Detector, DetectionResult } from '../types';
import { binaryDecode, printableAsciiRatio } from '../utils';

const BINARY_ONLY = /^[01]+$/;
const SPACED_BINARY = /^[01]{8}(?:[\s][01]{8})+$/;

export const binaryDetector: Detector = {
    id: 'binary',
    priority: 80,
    formats: ['binary'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Check for spaced 8-bit format first (more reliable)
        if (SPACED_BINARY.test(trimmed)) {
            return detectSpacedBinary(trimmed);
        }

        // Check for continuous format
        const clean = trimmed.replace(/[\s]/g, '');
        if (BINARY_ONLY.test(clean) && clean.length >= 24 && clean.length % 8 === 0) {
            return detectContinuousBinary(clean);
        }

        return null;
    },

    decode(input: string): string | null {
        return binaryDecode(input);
    },
};

function detectSpacedBinary(input: string): DetectionResult | null {
    const decoded = binaryDecode(input);
    if (decoded === null) return null;
    if (decoded.length < 3) return null;

    const printableRatio = printableAsciiRatio(decoded);

    // STRICT: Require high printable ratio
    if (printableRatio < 0.90) return null;

    let confidence = 0.88;

    // Boost for very high printable content
    if (printableRatio >= 0.98) {
        confidence = 0.93;
    }

    return {
        formatId: 'binary',
        confidence,
        displayName: 'Binary',
        description: `Binary (${decoded.length} bytes decoded)`,
        toolIds: ['binary-decode'],
        metadata: {
            decodedLength: decoded.length,
            format: 'spaced',
            printableRatio,
        },
    };
}

function detectContinuousBinary(input: string): DetectionResult | null {
    const decoded = binaryDecode(input);
    if (decoded === null) return null;
    if (decoded.length < 3) return null;

    const printableRatio = printableAsciiRatio(decoded);

    // STRICT: Require high printable ratio for continuous binary
    if (printableRatio < 0.90) return null;

    // Calculate confidence
    let confidence = 0.75;

    // Boost for printable decoded content
    if (printableRatio >= 0.98) {
        confidence = 0.85;
    } else if (printableRatio >= 0.95) {
        confidence = 0.80;
    }

    // Boost for reasonable length
    if (decoded.length >= 5) {
        confidence += 0.05;
    }

    // Minimum threshold
    if (confidence < 0.75) return null;

    return {
        formatId: 'binary',
        confidence: Math.min(0.88, confidence),
        displayName: 'Binary',
        description: `Binary-encoded (${decoded.length} bytes)`,
        toolIds: ['binary-decode'],
        metadata: {
            decodedLength: decoded.length,
            format: 'continuous',
            printableRatio,
        },
    };
}

