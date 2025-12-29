/**
 * Magic Detection System
 * 
 * Modular format detection for the Magic Bar
 * Enhanced for Magic Detection 2.0
 */

// Export types
export type {
    DetectionResult,
    Detector,
    MagicSuggestion,
    ConfidenceBreakdown,
    LayerInfo,
    ChainSuggestion,
    ChainStep,
    DetailedAnalysis,
    CharacterStats,
    EntropyAnalysis,
} from './types';

export {
    ConfidenceLevel,
    getConfidenceLabel,
    getConfidenceColor,
    getConfidencePercent,
    calculateConfidence,
} from './types';

// Export engine
export { MagicDetectionEngine } from './engine';

// Export analyzer
export { MagicAnalyzer } from './analyzer';

// Export chain suggester
export { ChainSuggester } from './chain-suggester';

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

