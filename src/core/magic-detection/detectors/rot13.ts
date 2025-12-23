/**
 * ROT13/Caesar Cipher Detector
 * 
 * Heuristic detection for ROT13-encoded text
 */

import { Detector, DetectionResult } from '../types';
import { applyROT13, englishLikelihood } from '../utils';

const ALPHA_ONLY = /^[a-zA-Z\s.,!?'"()-]+$/;

export const rot13Detector: Detector = {
    id: 'rot13',
    priority: 100, // Low priority - heuristic only
    formats: ['rot13', 'caesar'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Must be primarily alphabetic
        if (!ALPHA_ONLY.test(trimmed)) return null;

        // Need reasonable length
        if (trimmed.length < 20) return null;

        // Check if input already looks like English
        const inputScore = englishLikelihood(trimmed);

        // If input is already English-like, skip
        if (inputScore > 0.6) return null;

        // Apply ROT13 and check if it becomes English-like
        const rot13 = applyROT13(trimmed);
        const rot13Score = englishLikelihood(rot13);

        // ROT13 should make it significantly more English-like
        const improvement = rot13Score - inputScore;

        if (rot13Score < 0.5 || improvement < 0.2) {
            return null;
        }

        // Calculate confidence based on how English-like the decoded text is
        const confidence = Math.min(0.85, 0.50 + rot13Score * 0.40);

        if (confidence < 0.55) return null;

        return {
            formatId: 'rot13',
            confidence,
            displayName: 'ROT13 Cipher',
            description: 'Text may be ROT13 encoded',
            toolIds: ['rot-cipher'],
            metadata: {
                inputScore,
                decodedScore: rot13Score,
                improvement,
            },
        };
    },
};
