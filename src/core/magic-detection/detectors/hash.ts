/**
 * Hash Detector
 * 
 * Detects common cryptographic hash formats by length
 */

import { Detector, DetectionResult } from '../types';
import { HASH_LENGTHS } from '../utils';

const HEX_ONLY = /^[0-9a-fA-F]+$/;

// Password hash patterns
const BCRYPT_PATTERN = /^\$2[ayb]\$[0-9]{2}\$[A-Za-z0-9./]{53}$/;
const ARGON2_PATTERN = /^\$argon2[id]\$v=\d+\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/;

export const hashDetector: Detector = {
    id: 'hash',
    priority: 20, // High priority - very specific lengths
    formats: ['hash', 'bcrypt', 'argon2'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Check for bcrypt
        if (BCRYPT_PATTERN.test(trimmed)) {
            return {
                formatId: 'bcrypt',
                confidence: 0.99,
                displayName: 'bcrypt Hash',
                description: 'bcrypt password hash',
                toolIds: ['hash-verify'],
                metadata: {
                    type: 'bcrypt',
                    cost: parseInt(trimmed.substring(4, 6), 10),
                },
            };
        }

        // Check for Argon2
        if (ARGON2_PATTERN.test(trimmed)) {
            return {
                formatId: 'argon2',
                confidence: 0.99,
                displayName: 'Argon2 Hash',
                description: 'Argon2 password hash',
                toolIds: ['hash-verify'],
                metadata: {
                    type: 'argon2',
                },
            };
        }

        // Check for hex hashes by length
        if (!HEX_ONLY.test(trimmed)) return null;

        const hashTypes = HASH_LENGTHS[trimmed.length];
        if (!hashTypes) return null;

        // Pick the most common/likely hash type
        const primaryType = hashTypes[0];

        return {
            formatId: 'hash',
            confidence: 0.95,
            displayName: `${primaryType} Hash`,
            description: `${trimmed.length}-character hash (${hashTypes.join(' or ')})`,
            toolIds: ['hash-verify'],
            metadata: {
                length: trimmed.length,
                possibleTypes: hashTypes,
                primaryType,
            },
        };
    },
};
