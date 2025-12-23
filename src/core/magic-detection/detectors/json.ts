/**
 * JSON Detector
 * 
 * Detects valid JSON objects and arrays
 */

import { Detector, DetectionResult } from '../types';
import { isValidJSON } from '../utils';

export const jsonDetector: Detector = {
    id: 'json',
    priority: 30,
    formats: ['json'],

    detect(input: string): DetectionResult | null {
        const trimmed = input.trim();

        // Must start with { or [
        if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
            return null;
        }

        // Must end with corresponding bracket
        if (trimmed.startsWith('{') && !trimmed.endsWith('}')) {
            return null;
        }
        if (trimmed.startsWith('[') && !trimmed.endsWith(']')) {
            return null;
        }

        // Skip very large inputs for performance
        if (trimmed.length > 500000) {
            // Just do basic structure check
            if (isValidJSON(trimmed.substring(0, 1000) + (trimmed.startsWith('{') ? '}' : ']'))) {
                return {
                    formatId: 'json',
                    confidence: 0.85,
                    displayName: 'JSON',
                    description: 'Large JSON document (structure check only)',
                    toolIds: ['json-formatter', 'json-validate'],
                    metadata: {
                        size: trimmed.length,
                        truncated: true,
                    },
                };
            }
            return null;
        }

        // Full validation
        if (!isValidJSON(trimmed)) {
            return null;
        }

        try {
            const parsed = JSON.parse(trimmed);
            const isArray = Array.isArray(parsed);
            const keyCount = isArray ? parsed.length : Object.keys(parsed).length;

            return {
                formatId: 'json',
                confidence: 0.98,
                displayName: 'JSON',
                description: isArray
                    ? `JSON array with ${keyCount} elements`
                    : `JSON object with ${keyCount} keys`,
                toolIds: ['json-formatter', 'json-validate', 'json-to-yaml'],
                metadata: {
                    isArray,
                    keyCount,
                    size: trimmed.length,
                },
            };
        } catch {
            return null;
        }
    },
};
