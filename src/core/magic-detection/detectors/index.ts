/**
 * Detector Registry
 * 
 * Central registry of all format detectors
 */

import { Detector } from '../types';

// Import all detectors
import { base64Detector } from './base64';
import { hexDetector } from './hex';
import { binaryDetector } from './binary';
import { decimalDetector } from './decimal';
import { urlEncodedDetector } from './url-encoded';
import { jsonDetector } from './json';
import { jwtDetector } from './jwt';
import { hashDetector } from './hash';
import { rot13Detector } from './rot13';
import { htmlEntitiesDetector } from './html-entities';

/**
 * All registered detectors, sorted by priority
 */
export const detectors: Detector[] = [
    jwtDetector,           // Priority 10 - Very specific
    hashDetector,          // Priority 20 - Exact lengths
    jsonDetector,          // Priority 30 - Validated parse
    urlEncodedDetector,    // Priority 50 - Contains %XX
    htmlEntitiesDetector,  // Priority 55 - Contains &xxx;
    base64Detector,        // Priority 60 - Common, validated
    hexDetector,           // Priority 70 - Common, pattern
    binaryDetector,        // Priority 80 - Pattern
    decimalDetector,       // Priority 90 - Byte sequence
    rot13Detector,         // Priority 100 - Heuristic
].sort((a, b) => a.priority - b.priority);

/**
 * Get a detector by ID
 */
export function getDetector(id: string): Detector | undefined {
    return detectors.find(d => d.id === id);
}

/**
 * Register a new detector
 */
export function registerDetector(detector: Detector): void {
    // Remove existing detector with same ID
    const existing = detectors.findIndex(d => d.id === detector.id);
    if (existing >= 0) {
        detectors.splice(existing, 1);
    }

    // Insert in priority order
    const insertIndex = detectors.findIndex(d => d.priority > detector.priority);
    if (insertIndex >= 0) {
        detectors.splice(insertIndex, 0, detector);
    } else {
        detectors.push(detector);
    }
}

// Re-export individual detectors for direct access
export {
    base64Detector,
    hexDetector,
    binaryDetector,
    decimalDetector,
    urlEncodedDetector,
    jsonDetector,
    jwtDetector,
    hashDetector,
    rot13Detector,
    htmlEntitiesDetector,
};
