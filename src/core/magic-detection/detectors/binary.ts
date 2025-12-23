/**
 * Binary Detector
 * 
 * Detects binary-encoded data (0s and 1s)
 * - Continuous: 0100100001100101
 * - Spaced 8-bit: 01001000 01100101
 */

import { Detector, DetectionResult } from '../types';
import { binaryDecode, printableAsciiRatio } from '../utils';

const BINARY_ONLY = /^[01]+$/;
const SPACED_BINARY = /^[01]{8}(?:[\s,;_][01]{8})+$/;

export const binaryDetector: Detector = {
    id: 'binary',
    priority: 80,
    formats: ['binary'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Check for spaced 8-bit format first (more specific)
        if (SPACED_BINARY.test(trimmed)) {
            return detectSpacedBinary(trimmed);
        }

        // Check for continuous format
        const clean = trimmed.replace(/[\s,;_]/g, '');
        if (BINARY_ONLY.test(clean) && clean.length >= 8 && clean.length % 8 === 0) {
            return detectContinuousBinary(clean);
        }

        return null;
    },
};

function detectSpacedBinary(input: string): DetectionResult | null {
    const decoded = binaryDecode(input);
    if (decoded === null) return null;
    if (decoded.length < 1) return null;

    const printableRatio = printableAsciiRatio(decoded);

    // Spaced binary is very intentional
    let confidence = 0.92;

    // Boost for printable content
    if (printableRatio > 0.90) {
        confidence = 0.96;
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

    const printableRatio = printableAsciiRatio(decoded);

    // Calculate confidence
    let confidence = 0.70;

    // Boost for printable decoded content
    if (printableRatio > 0.90) {
        confidence = 0.88;
    } else if (printableRatio > 0.70) {
        confidence = 0.78;
    }

    // Reasonable length
    if (decoded.length >= 4) {
        confidence += 0.05;
    }

    return {
        formatId: 'binary',
        confidence: Math.min(0.95, confidence),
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
