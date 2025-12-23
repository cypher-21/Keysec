/**
 * Magic Detection System
 * 
 * Modular format detection for the Magic Bar
 */

// Export types
export type {
    DetectionResult,
    Detector,
    MagicSuggestion,
} from './types';

export {
    ConfidenceLevel,
    getConfidenceLabel,
    getConfidenceColor,
} from './types';

// Export engine
export { MagicDetectionEngine } from './engine';

// Export detector registry
export {
    detectors,
    getDetector,
    registerDetector,
} from './detectors';

// Export individual detectors for testing/extension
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
} from './detectors';

// Export utilities for custom detectors
export {
    containsOnly,
    printableAsciiRatio,
    charDiversity,
    englishLikelihood,
    applyROT13,
    isValidJSON,
    safeAtob,
    hexDecode,
    binaryDecode,
    decimalDecode,
    HASH_LENGTHS,
} from './utils';
