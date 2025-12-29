/**
 * Magic Detection Engine
 * 
 * Orchestrates format detection using a priority-based pipeline
 * Enhanced for Magic Detection 2.0 with multi-layer support
 */

import { Tool } from '../types';
import {
    DetectionResult,
    MagicSuggestion,
    ConfidenceLevel,
    LayerInfo,
    ConfidenceBreakdown
} from './types';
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
 * Maximum depth for nested format detection
 */
const MAX_DETECTION_DEPTH = 3;

/**
 * Main detection engine
 */
export class MagicDetectionEngine {
    /**
     * Detect formats in the input text (single layer)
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
     * Deep detection - detect nested formats up to MAX_DETECTION_DEPTH layers
     * 
     * @param input - Text to analyze
     * @param maxDepth - Maximum detection depth (default: 3)
     * @returns Detection result with nested layers
     */
    static detectDeep(input: string, maxDepth: number = MAX_DETECTION_DEPTH): DetectionResult | null {
        if (!input || typeof input !== 'string' || input.trim().length === 0) {
            return null;
        }

        const normalized = this.removeWrappingQuotes(input.trim());
        if (!normalized || normalized.length > MAX_INPUT_SIZE) {
            return null;
        }

        // Detect top-level format
        const topLevelResults = this.detect(normalized);
        if (topLevelResults.length === 0) {
            return null;
        }

        // Take the highest confidence result
        const topResult = topLevelResults[0];
        const layers: LayerInfo[] = [];

        // Add top-level layer
        layers.push({
            depth: 0,
            formatId: topResult.formatId,
            displayName: topResult.displayName,
            confidence: topResult.confidence,
            toolId: topResult.toolIds[0] || '',
            preview: this.truncatePreview(normalized),
        });

        // Recursively detect nested formats
        let currentContent = normalized;
        let currentDepth = 0;

        while (currentDepth < maxDepth - 1) {
            // Try to decode current content
            const decoded = this.tryDecode(currentContent, topLevelResults);

            if (!decoded || decoded === currentContent) {
                break; // No more layers or decoding failed
            }

            currentDepth++;
            currentContent = decoded;

            // Detect format of decoded content
            const nestedResults = this.detect(currentContent);
            if (nestedResults.length === 0) {
                break; // No recognizable format inside
            }

            const nestedResult = nestedResults[0];
            layers.push({
                depth: currentDepth,
                formatId: nestedResult.formatId,
                displayName: nestedResult.displayName,
                confidence: nestedResult.confidence,
                toolId: nestedResult.toolIds[0] || '',
                preview: this.truncatePreview(currentContent),
            });
        }

        // Return enhanced detection result
        return {
            ...topResult,
            layers,
            nestedContent: layers.length > 1 ? currentContent : undefined,
        };
    }

    /**
     * Detect formats and convert to tool suggestions with enhanced info
     * 
     * @param input - Text to analyze
     * @param tools - Available tools
     * @returns Array of tool suggestions
     */
    static analyze(input: string, tools: Tool[]): MagicSuggestion[] {
        // Use deep detection for enhanced results
        const deepResult = this.detectDeep(input);
        const detections = deepResult ? [deepResult] : this.detect(input);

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
                    confidenceBreakdown: detection.confidenceBreakdown,
                    layers: detection.layers,
                });
            }
        }

        // Add suggestions for nested layers if any
        if (deepResult?.layers && deepResult.layers.length > 1) {
            for (let i = 1; i < deepResult.layers.length; i++) {
                const layer = deepResult.layers[i];
                if (usedToolIds.has(layer.toolId)) continue;

                const tool = tools.find(t => t.id === layer.toolId);
                if (!tool) continue;

                usedToolIds.add(layer.toolId);

                suggestions.push({
                    tool,
                    confidence: layer.confidence * 0.9, // Slight penalty for nested
                    reason: `Nested ${layer.displayName} detected at layer ${layer.depth}`,
                    detectedFormat: layer.displayName,
                    layers: [layer],
                });
            }
        }

        // Limit to top 5 suggestions
        return suggestions.slice(0, 5);
    }

    /**
     * Try to decode content using matching detectors
     */
    private static tryDecode(input: string, results: DetectionResult[]): string | null {
        for (const result of results) {
            // Find detector with decode capability
            const detector = detectors.find(d =>
                d.id === result.formatId && typeof d.decode === 'function'
            );

            if (detector?.decode) {
                try {
                    const decoded = detector.decode(input);
                    if (decoded && decoded !== input) {
                        return decoded;
                    }
                } catch {
                    // Continue to next detector
                }
            }
        }

        // Fallback: try common decodings
        return this.fallbackDecode(input, results[0]?.formatId);
    }

    /**
     * Fallback decoding for common formats
     */
    private static fallbackDecode(input: string, formatId: string | undefined): string | null {
        try {
            switch (formatId) {
                case 'base64': {
                    // Standard Base64 decode
                    const decoded = atob(input.replace(/\s/g, ''));
                    // Check if result is printable
                    if (this.isPrintable(decoded)) {
                        return decoded;
                    }
                    return null;
                }
                case 'hex': {
                    // Hex decode
                    const hex = input.replace(/\s/g, '').replace(/^0x/i, '');
                    if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) {
                        return null;
                    }
                    let decoded = '';
                    for (let i = 0; i < hex.length; i += 2) {
                        decoded += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
                    }
                    if (this.isPrintable(decoded)) {
                        return decoded;
                    }
                    return null;
                }
                case 'url-encoded': {
                    return decodeURIComponent(input);
                }
                default:
                    return null;
            }
        } catch {
            return null;
        }
    }

    /**
     * Check if string contains mostly printable characters
     */
    private static isPrintable(str: string): boolean {
        let printable = 0;
        for (let i = 0; i < str.length; i++) {
            const code = str.charCodeAt(i);
            if ((code >= 32 && code < 127) || code === 9 || code === 10 || code === 13) {
                printable++;
            }
        }
        return str.length > 0 && (printable / str.length) > 0.8;
    }

    /**
     * Truncate preview to reasonable length
     */
    private static truncatePreview(text: string, maxLength: number = 100): string {
        if (text.length <= maxLength) {
            return text;
        }
        return text.substring(0, maxLength - 3) + '...';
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

    /**
     * Build confidence breakdown for a detection
     */
    static buildConfidenceBreakdown(
        pattern: number,
        validation: number,
        entropy: number,
        length: number,
        explanation: string
    ): ConfidenceBreakdown {
        return {
            pattern: Math.min(1, Math.max(0, pattern)),
            validation: Math.min(1, Math.max(0, validation)),
            entropy: Math.min(1, Math.max(0, entropy)),
            length: Math.min(1, Math.max(0, length)),
            explanation,
        };
    }
}

