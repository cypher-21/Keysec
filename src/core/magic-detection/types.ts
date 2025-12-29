/**
 * Magic Detection System - Type Definitions
 * 
 * Core types for the modular detection engine
 * Enhanced for Magic Detection 2.0 with multi-layer support
 */

import { Tool } from '../types';

// ============================================================================
// Core Detection Types
// ============================================================================

/**
 * Breakdown of how confidence was calculated
 */
export interface ConfidenceBreakdown {
    /** Pattern matching score (0-1) */
    pattern: number;
    /** Validation/verification score (0-1) */
    validation: number;
    /** Entropy analysis score (0-1) */
    entropy: number;
    /** Length heuristics score (0-1) */
    length: number;
    /** Human-readable explanation */
    explanation: string;
}

/**
 * Information about a detected layer in nested content
 */
export interface LayerInfo {
    /** Layer depth (0 = outermost) */
    depth: number;
    /** Format detected at this layer */
    formatId: string;
    /** Display name of the format */
    displayName: string;
    /** Confidence at this layer */
    confidence: number;
    /** Tool ID that processes this layer */
    toolId: string;
    /** Preview of content at this layer (truncated) */
    preview?: string;
}

/**
 * Result from a format detector
 */
export interface DetectionResult {
    /** Unique format identifier, e.g., 'base64', 'hex', 'json' */
    formatId: string;

    /** Confidence score 0-1 */
    confidence: number;

    /** Human-readable format name */
    displayName: string;

    /** Why this format was detected */
    description: string;

    /** Tool IDs that can process this format */
    toolIds: string[];

    /** Format-specific metadata (e.g., estimated decoded length) */
    metadata?: Record<string, unknown>;

    /** Confidence breakdown for detailed analysis */
    confidenceBreakdown?: ConfidenceBreakdown;

    /** Nested content from decoding (for multi-layer detection) */
    nestedContent?: string;

    /** Detected layers (populated by deep detection) */
    layers?: LayerInfo[];
}

/**
 * A detector module that identifies a specific format
 */
export interface Detector {
    /** Unique detector identifier */
    id: string;

    /** Priority for execution order (lower = runs first, more specific) */
    priority: number;

    /** Formats this detector can identify */
    formats: string[];

    /**
     * Detect if input matches this format
     * @returns DetectionResult if matched, null otherwise
     */
    detect(input: string): DetectionResult | null;

    /**
     * Try to decode/transform input for nested detection
     * @returns Decoded content or null if cannot decode
     */
    decode?(input: string): string | null;
}

// ============================================================================
// Chain Suggestion Types
// ============================================================================

/**
 * A step in a suggested tool chain
 */
export interface ChainStep {
    /** Tool to execute */
    tool: Tool;
    /** Why this step is suggested */
    reason: string;
    /** Expected layer this processes */
    layer?: LayerInfo;
}

/**
 * A suggested chain of tools to process multi-layer input
 */
export interface ChainSuggestion {
    /** Human-readable chain name */
    name: string;
    /** Ordered list of steps */
    steps: ChainStep[];
    /** Overall confidence for this chain */
    confidence: number;
    /** Description of what this chain does */
    description: string;
}

// ============================================================================
// Detailed Analysis Types
// ============================================================================

/**
 * Character class statistics
 */
export interface CharacterStats {
    printable: number;
    alphanumeric: number;
    hex: number;
    base64: number;
    binary: number;
    whitespace: number;
    control: number;
}

/**
 * Entropy analysis results
 */
export interface EntropyAnalysis {
    /** Shannon entropy (0-8 for bytes) */
    shannon: number;
    /** Interpretation of entropy level */
    interpretation: string;
    /** Is it likely compressed/encrypted? */
    isHighEntropy: boolean;
}

/**
 * Detailed analysis result for "What is this?" mode
 */
export interface DetailedAnalysis {
    /** Input preview */
    inputPreview: string;
    /** Total length */
    inputLength: number;
    /** Character distribution stats */
    characterStats: CharacterStats;
    /** Entropy analysis */
    entropy: EntropyAnalysis;
    /** All format detections with confidence breakdown */
    detections: DetectionResult[];
    /** Detected layers (if multi-layer) */
    layers: LayerInfo[];
    /** Suggested tool chains */
    chains: ChainSuggestion[];
    /** Quick summary */
    summary: string;
}

// ============================================================================
// Magic Bar Types
// ============================================================================

/**
 * Suggestion for the Magic Bar UI
 */
export interface MagicSuggestion {
    tool: Tool;
    confidence: number;
    reason: string;
    detectedFormat?: string;
    metadata?: Record<string, unknown>;
    /** Confidence breakdown for hover tooltip */
    confidenceBreakdown?: ConfidenceBreakdown;
    /** Detected layers (for multi-layer suggestions) */
    layers?: LayerInfo[];
    /** Suggested chain (if this is a chain suggestion) */
    chain?: ChainSuggestion;
}

// ============================================================================
// Confidence Utilities
// ============================================================================

/**
 * Confidence level thresholds
 */
export const ConfidenceLevel = {
    HIGH: 0.90,      // Very confident, can auto-select
    MEDIUM: 0.70,    // Confident, user may want to verify
    LOW: 0.50,       // Possible match, user should confirm
    HIDDEN: 0.50,    // Below this, don't show to user
} as const;

/**
 * Get confidence level label
 */
export function getConfidenceLabel(confidence: number): 'high' | 'medium' | 'low' {
    if (confidence >= ConfidenceLevel.HIGH) return 'high';
    if (confidence >= ConfidenceLevel.MEDIUM) return 'medium';
    return 'low';
}

/**
 * Get confidence level color class
 */
export function getConfidenceColor(confidence: number): string {
    if (confidence >= ConfidenceLevel.HIGH) return 'text-green-600 dark:text-green-400';
    if (confidence >= ConfidenceLevel.MEDIUM) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-orange-600 dark:text-orange-400';
}

/**
 * Get confidence percentage string
 */
export function getConfidencePercent(confidence: number): string {
    return `${Math.round(confidence * 100)}%`;
}

/**
 * Calculate weighted confidence from breakdown
 */
export function calculateConfidence(breakdown: ConfidenceBreakdown): number {
    const weights = { pattern: 0.4, validation: 0.3, entropy: 0.15, length: 0.15 };
    return (
        breakdown.pattern * weights.pattern +
        breakdown.validation * weights.validation +
        breakdown.entropy * weights.entropy +
        breakdown.length * weights.length
    );
}
