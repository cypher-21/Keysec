/**
 * Magic Detection Engine
 * 
 * Orchestrates format detection using a priority-based pipeline
 */

import { Tool } from '../types';
import { DetectionResult, MagicSuggestion, ConfidenceLevel } from './types';
import { detectors } from './detectors';

/**
 * Maximum input size to analyze (1MB)
 */
const MAX_INPUT_SIZE = 1024 * 1024;

/**
 * Confidence threshold for early exit (very confident match)
 */
const HIGH_CONFIDENCE_THRESHOLD = 0.95;

/**
 * Main detection engine
 */
export class MagicDetectionEngine {
    /**
     * Detect formats in the input text
     * 
     * @param input - Text to analyze
     * @returns Array of detection results, sorted by confidence
     */
    static detect(input: string): DetectionResult[] {
        // Validate input
        if (!input || typeof input !== 'string') {
            return [];
        }

        // Normalize input
        let normalized = input.trim();

        // Skip very large inputs
        if (normalized.length > MAX_INPUT_SIZE) {
            return [];
        }

        // Remove wrapping quotes if present
        normalized = this.removeWrappingQuotes(normalized);

        if (!normalized) {
            return [];
        }

        const results: DetectionResult[] = [];

        // Run detectors in priority order
        for (const detector of detectors) {
            try {
                const result = detector.detect(normalized);

                if (result && result.confidence >= ConfidenceLevel.HIDDEN) {
                    results.push(result);

                    // Early exit on very high confidence match
                    if (result.confidence >= HIGH_CONFIDENCE_THRESHOLD) {
                        break;
                    }
                }
            } catch (error) {
                // Log but don't fail on detector errors
                console.warn(`Detector ${detector.id} failed:`, error);
            }
        }

        // Resolve conflicts between similar formats
        const resolved = this.resolveConflicts(results);

        // Sort by confidence (highest first)
        return resolved.sort((a, b) => b.confidence - a.confidence);
    }

    /**
     * Detect formats and convert to tool suggestions
     * 
     * @param input - Text to analyze
     * @param tools - Available tools
     * @returns Array of tool suggestions
     */
    static analyze(input: string, tools: Tool[]): MagicSuggestion[] {
        const detections = this.detect(input);
        const suggestions: MagicSuggestion[] = [];
        const usedToolIds = new Set<string>();

        for (const detection of detections) {
            for (const toolId of detection.toolIds) {
                // Skip if we already suggested this tool
                if (usedToolIds.has(toolId)) continue;

                const tool = tools.find(t => t.id === toolId);
                if (!tool) continue;

                usedToolIds.add(toolId);

                suggestions.push({
                    tool,
                    confidence: detection.confidence,
                    reason: detection.description,
                    detectedFormat: detection.displayName,
                    metadata: detection.metadata,
                });
            }
        }

        // Limit to top 5 suggestions
        return suggestions.slice(0, 5);
    }

    /**
     * Remove wrapping quotes from input
     */
    private static removeWrappingQuotes(text: string): string {
        const wrappers = ['"', "'", '`'];
        for (const w of wrappers) {
            if (text.length >= 2 && text.startsWith(w) && text.endsWith(w)) {
                return text.slice(1, -1).trim();
            }
        }
        return text;
    }

    /**
     * Resolve conflicts between similar format detections
     */
    private static resolveConflicts(results: DetectionResult[]): DetectionResult[] {
        const byFormat = new Map<string, DetectionResult>();

        for (const result of results) {
            byFormat.set(result.formatId, result);
        }

        // Conflict resolution rules

        // 1. JWT beats Base64 (JWT is more specific)
        if (byFormat.has('jwt') && byFormat.has('base64')) {
            byFormat.delete('base64');
        }

        // 2. Hash beats Hex (hash is more specific at those lengths)
        if (byFormat.has('hash') && byFormat.has('hex')) {
            const hash = byFormat.get('hash')!;
            const hex = byFormat.get('hex')!;
            if (hash.confidence > hex.confidence) {
                byFormat.delete('hex');
            }
        }

        // 3. JSON beats everything else if valid
        if (byFormat.has('json')) {
            const json = byFormat.get('json')!;
            if (json.confidence >= 0.95) {
                // Keep only JSON
                return [json];
            }
        }

        // 4. Among base encodings (base64, hex, binary, decimal), keep highest confidence
        const encodingFormats = ['base64', 'hex', 'binary', 'decimal'];
        const presentEncodings = encodingFormats
            .map(f => byFormat.get(f))
            .filter((r): r is DetectionResult => r !== undefined);

        if (presentEncodings.length > 1) {
            // Keep the highest confidence one
            const best = presentEncodings.reduce((a, b) =>
                b.confidence > a.confidence ? b : a
            );

            for (const format of encodingFormats) {
                if (byFormat.get(format) !== best) {
                    byFormat.delete(format);
                }
            }
        }

        return Array.from(byFormat.values());
    }
}
