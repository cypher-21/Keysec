/**
 * HTML Entities Detector
 * 
 * Detects HTML-encoded text with entities like &amp; &lt; &#39;
 */

import { Detector, DetectionResult } from '../types';

// Named entities and numeric entities
const HTML_ENTITY_PATTERN = /&(?:[a-z]+|#x?[0-9a-f]+);/i;
const COMMON_ENTITIES = ['&amp;', '&lt;', '&gt;', '&quot;', '&#39;', '&nbsp;', '&apos;'];

export const htmlEntitiesDetector: Detector = {
    id: 'html-entities',
    priority: 55,
    formats: ['html-entities'],

    detect(input: string): DetectionResult | null {
        // Must contain at least one HTML entity
        if (!HTML_ENTITY_PATTERN.test(input)) return null;

        // Count entities
        const allEntities = input.match(/&(?:[a-z]+|#x?[0-9a-f]+);/gi) || [];
        const entityCount = allEntities.length;

        if (entityCount === 0) return null;

        // Check for common entities
        const lowerInput = input.toLowerCase();
        const commonCount = COMMON_ENTITIES.filter(e =>
            lowerInput.includes(e.toLowerCase())
        ).length;

        // Calculate confidence
        let confidence = 0.65;

        if (commonCount >= 2) {
            confidence = 0.90;
        } else if (commonCount >= 1) {
            confidence = 0.80;
        }

        // More entities = higher confidence
        if (entityCount >= 5) {
            confidence = Math.max(confidence, 0.88);
        } else if (entityCount >= 3) {
            confidence = Math.max(confidence, 0.78);
        }

        return {
            formatId: 'html-entities',
            confidence,
            displayName: 'HTML Entities',
            description: `HTML-encoded text (${entityCount} entities)`,
            toolIds: ['html-decode'],
            metadata: {
                entityCount,
                commonCount,
            },
        };
    },
};
