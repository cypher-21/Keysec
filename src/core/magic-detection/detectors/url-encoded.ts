/**
 * URL Encoding Detector
 * 
 * Detects URL-encoded (percent-encoded) strings
 * Example: "Hello%20World"
 */

import { Detector, DetectionResult } from '../types';

const URL_ENCODED_PATTERN = /%[0-9a-fA-F]{2}/;
const COMMON_ENCODINGS = ['%20', '%3D', '%3F', '%26', '%2F', '%3A', '%2C', '%25', '%23'];

export const urlEncodedDetector: Detector = {
    id: 'url-encoded',
    priority: 50,
    formats: ['url-encoded'],

    detect(input: string): DetectionResult | null {
        // Must have at least one %XX pattern
        if (!URL_ENCODED_PATTERN.test(input)) return null;

        // Try to decode
        try {
            // Handle + as space (common in query strings)
            const decoded = decodeURIComponent(input.replace(/\+/g, ' '));

            // If decoded equals input, it's not encoded
            if (decoded === input) return null;

            // Count encoded sequences
            const encodedSeqs = input.match(/%[0-9a-fA-F]{2}/g) || [];
            const encodedCount = encodedSeqs.length;

            // Calculate what ratio of the input is encoded
            const encodedChars = encodedCount * 3; // Each %XX is 3 chars
            const encodedRatio = encodedChars / input.length;

            // Check for common encodings
            const hasCommonEncoding = COMMON_ENCODINGS.some(enc =>
                input.toLowerCase().includes(enc.toLowerCase())
            );

            // Calculate confidence
            let confidence = 0.60;

            if (hasCommonEncoding) {
                confidence = 0.90;
            }

            if (encodedRatio > 0.30) {
                confidence = Math.max(confidence, 0.88);
            } else if (encodedRatio > 0.15) {
                confidence = Math.max(confidence, 0.80);
            } else if (encodedCount >= 3) {
                confidence = Math.max(confidence, 0.75);
            }

            return {
                formatId: 'url-encoded',
                confidence,
                displayName: 'URL Encoded',
                description: `URL-encoded text (${encodedCount} encoded characters)`,
                toolIds: ['url-decode'],
                metadata: {
                    encodedCount,
                    encodedRatio,
                    decodedLength: decoded.length,
                },
            };
        } catch {
            // Invalid URL encoding
            return null;
        }
    },
};
