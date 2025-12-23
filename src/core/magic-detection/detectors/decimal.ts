/**
 * Decimal Byte Sequence Detector
 * 
 * Detects sequences of decimal numbers representing bytes
 * Examples: "72 101 108 108 111" or "72,101,108,108,111"
 */

import { Detector, DetectionResult } from '../types';
import { decimalDecode, printableAsciiRatio } from '../utils';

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

        // Need at least 3 numbers to distinguish from random data
        if (numbers.length < 3) return null;

        // Check if all values are valid bytes (0-255)
        const validBytes = numbers.every(n => {
            const num = parseInt(n, 10);
            return !isNaN(num) && num >= 0 && num <= 255;
        });

        if (!validBytes) return null;

        // Decode
        const decoded = decimalDecode(trimmed);
        if (decoded === null) return null;

        const printableRatio = printableAsciiRatio(decoded);

        // Calculate confidence
        let confidence = 0.60;

        // High printable ratio strongly suggests text encoding
        if (printableRatio > 0.95) {
            confidence = 0.92;
        } else if (printableRatio > 0.85) {
            confidence = 0.85;
        } else if (printableRatio > 0.70) {
            confidence = 0.75;
        }

        // More bytes = more confident
        if (numbers.length >= 10) {
            confidence += 0.05;
        }

        // Check for ASCII printable range specifically (32-126)
        const asciiPrintable = numbers.filter(n => {
            const num = parseInt(n, 10);
            return num >= 32 && num <= 126;
        }).length;
        const asciiRatio = asciiPrintable / numbers.length;

        if (asciiRatio > 0.90) {
            confidence += 0.05;
        }

        return {
            formatId: 'decimal',
            confidence: Math.min(0.95, confidence),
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
};
