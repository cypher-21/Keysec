/**
 * Base64 Detector
 * 
 * Detects standard Base64 and Base64URL encoded strings
 */

import { Detector, DetectionResult } from '../types';
import { safeAtob, printableAsciiRatio, charDiversity } from '../utils';

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+={0,2}$/;

export const base64Detector: Detector = {
    id: 'base64',
    priority: 60,
    formats: ['base64', 'base64url'],

    detect(input: string): DetectionResult | null {
        const clean = input.replace(/\s/g, '');

        // Basic requirements
        if (clean.length < 4) return null;

        // Check pattern
        const isStandard = BASE64_PATTERN.test(clean);
        const isUrlSafe = BASE64URL_PATTERN.test(clean);

        if (!isStandard && !isUrlSafe) return null;

        // Length must be multiple of 4 (accounting for padding)
        const withoutPadding = clean.replace(/=+$/, '');
        const expectedPadding = (4 - (withoutPadding.length % 4)) % 4;
        const actualPadding = clean.length - withoutPadding.length;

        // Padding validation
        if (actualPadding > 2) return null;
        if (actualPadding > 0 && actualPadding !== expectedPadding) return null;

        // Try to decode
        const decoded = safeAtob(clean);
        if (decoded === null) return null;
        if (decoded.length === 0) return null;

        // Calculate confidence
        let confidence = 0.70;

        // Boost for proper padding
        if (actualPadding > 0) {
            confidence += 0.10;
        }

        // Boost for decoded content being printable
        const printableRatio = printableAsciiRatio(decoded);
        if (printableRatio > 0.90) {
            confidence += 0.15;
        } else if (printableRatio > 0.70) {
            confidence += 0.08;
        }

        // Boost for character diversity (looks random, not just repeated chars)
        const diversity = charDiversity(clean, 50);
        if (diversity > 0.5) {
            confidence += 0.05;
        }

        // Penalty if it looks like hex (all hex chars, no +/ or special)
        const hexPattern = /^[0-9a-fA-F]+$/;
        if (hexPattern.test(withoutPadding) && withoutPadding.length % 2 === 0) {
            confidence -= 0.20;
        }

        // Cap confidence
        confidence = Math.min(0.98, Math.max(0.50, confidence));

        // Below threshold, don't report
        if (confidence < 0.50) return null;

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
};
