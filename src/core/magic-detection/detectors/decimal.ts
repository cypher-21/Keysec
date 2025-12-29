/**
 * Decimal Byte Sequence Detector
 * 
 * Detects sequences of decimal numbers representing bytes
 * Examples: "72 101 108 108 111" or "72,101,108,108,111"
 * 
 * STRICT validation to minimize false positives
 */

import { Detector, DetectionResult } from '../types';
import { decimalDecode, printableAsciiRatio } from '../utils';

// Only digits, spaces, and commas
const DECIMAL_PATTERN = /^[\d\s,]+$/;

export const decimalDetector: Detector = {
    id: 'decimal',
    priority: 90,
    formats: ['decimal'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Basic pattern check
        if (!DECIMAL_PATTERN.test(trimmed)) return null;

        // Parse numbers
        const numbers = trimmed.split(/[\s,]+/).filter(n => n.length > 0);

        // Need at least 5 numbers for meaningful sequence
        if (numbers.length < 5) return null;

        // Check if all values are valid ASCII bytes (32-126 for printable)
        const values: number[] = [];
        let printableCount = 0;

        for (const n of numbers) {
            const num = parseInt(n, 10);
            if (isNaN(num) || num < 0 || num > 255) return null;
            values.push(num);
            if (num >= 32 && num <= 126) printableCount++;
        }

        // Require most values to be in printable ASCII range
        const asciiRatio = printableCount / values.length;
        if (asciiRatio < 0.85) return null;

        // Decode and verify
        const decoded = decimalDecode(trimmed);
        if (decoded === null) return null;

        const printableRatio = printableAsciiRatio(decoded);

        // STRICT: Require high printable ratio
        if (printableRatio < 0.90) return null;

        // Calculate confidence
        let confidence = 0.75;

        // Boost for very high printable ratio
        if (printableRatio >= 0.98) {
            confidence = 0.90;
        } else if (printableRatio >= 0.95) {
            confidence = 0.85;
        }

        // Boost for more values
        if (numbers.length >= 10) {
            confidence += 0.05;
        }

        // Minimum threshold
        if (confidence < 0.75) return null;

        return {
            formatId: 'decimal',
            confidence: Math.min(0.92, confidence),
            displayName: 'Decimal Bytes',
            description: `Decimal byte sequence (${numbers.length} values)`,
            toolIds: ['decimal-decode'],
            metadata: {
                byteCount: numbers.length,
                printableRatio,
                asciiRatio,
            },
        };
    },

    decode(input: string): string | null {
        return decimalDecode(input);
    },
};

