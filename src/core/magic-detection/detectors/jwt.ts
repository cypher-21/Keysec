/**
 * JWT (JSON Web Token) Detector
 * 
 * Detects JWTs with three Base64URL-encoded parts
 */

import { Detector, DetectionResult } from '../types';
import { safeAtob } from '../utils';

const JWT_STRUCTURE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/;

export const jwtDetector: Detector = {
    id: 'jwt',
    priority: 10, // Very high priority - specific format
    formats: ['jwt'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Must match JWT structure
        if (!JWT_STRUCTURE.test(trimmed)) return null;

        const parts = trimmed.split('.');
        if (parts.length < 2 || parts.length > 3) return null;

        // Try to decode header (first part)
        const headerDecoded = safeAtob(parts[0]);
        if (!headerDecoded) return null;

        // Header must be valid JSON with 'alg' or 'typ'
        try {
            const header = JSON.parse(headerDecoded);
            if (typeof header !== 'object' || header === null) return null;

            const hasAlg = 'alg' in header;
            const hasTyp = 'typ' in header;

            if (!hasAlg && !hasTyp) return null;

            // Try to decode payload (second part)
            const payloadDecoded = safeAtob(parts[1]);
            if (!payloadDecoded) return null;

            // Payload should also be valid JSON
            const payload = JSON.parse(payloadDecoded);
            if (typeof payload !== 'object' || payload === null) return null;

            // Extract some metadata
            const algorithm = header.alg || 'unknown';
            const hasSub = 'sub' in payload;
            const hasExp = 'exp' in payload;
            const hasIat = 'iat' in payload;

            return {
                formatId: 'jwt',
                confidence: 0.98,
                displayName: 'JSON Web Token',
                description: `JWT (${algorithm})${hasExp ? ', has expiry' : ''}`,
                toolIds: ['jwt-decode'],
                metadata: {
                    algorithm,
                    hasSignature: parts.length === 3 && parts[2].length > 0,
                    claims: {
                        hasSub,
                        hasExp,
                        hasIat,
                    },
                },
            };
        } catch {
            return null;
        }
    },
};
