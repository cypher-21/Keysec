/**
 * Magic Detection System - Type Definitions
 * 
 * Core types for the modular detection engine
 */

import { Tool } from '../types';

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
}

/**
 * Suggestion for the Magic Bar UI
 */
export interface MagicSuggestion {
    tool: Tool;
    confidence: number;
    reason: string;
    detectedFormat?: string;
    metadata?: Record<string, unknown>;
}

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
