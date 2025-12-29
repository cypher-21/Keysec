/**
 * Magic Analyzer - Detailed "What is this?" Analysis
 * 
 * Provides comprehensive input analysis for understanding unknown data
 */

import { Tool } from '../types';
import {
    DetailedAnalysis,
    CharacterStats,
    EntropyAnalysis,
    DetectionResult,
    LayerInfo,
    ChainSuggestion
} from './types';
import { MagicDetectionEngine } from './engine';
import { ChainSuggester } from './chain-suggester';

/**
 * Entropy thresholds
 */
const ENTROPY_THRESHOLDS = {
    LOW: 3.0,      // Plain text, repeated patterns
    MEDIUM: 4.5,   // Mixed content
    HIGH: 6.0,     // Base64/hex encoded
    VERY_HIGH: 7.0 // Compressed/encrypted
};

/**
 * Magic Analyzer class for detailed input analysis
 */
export class MagicAnalyzer {
    /**
     * Perform detailed analysis of input
     */
    static analyze(input: string, tools: Tool[]): DetailedAnalysis {
        const trimmed = input.trim();

        // Character stats
        const characterStats = this.analyzeCharacters(trimmed);

        // Entropy analysis
        const entropy = this.calculateEntropy(trimmed);

        // Format detections
        const deepResult = MagicDetectionEngine.detectDeep(trimmed);
        const detections: DetectionResult[] = deepResult
            ? [deepResult]
            : MagicDetectionEngine.detect(trimmed);

        // Layers from deep detection
        const layers: LayerInfo[] = deepResult?.layers || [];

        // Chain suggestions
        const chains: ChainSuggestion[] = deepResult
            ? ChainSuggester.suggestChains(deepResult, tools)
            : [];

        // Generate summary
        const summary = this.generateSummary(trimmed, detections, entropy, characterStats);

        return {
            inputPreview: this.truncate(trimmed, 200),
            inputLength: trimmed.length,
            characterStats,
            entropy,
            detections,
            layers,
            chains,
            summary,
        };
    }

    /**
     * Analyze character distribution
     */
    private static analyzeCharacters(input: string): CharacterStats {
        const stats: CharacterStats = {
            printable: 0,
            alphanumeric: 0,
            hex: 0,
            base64: 0,
            binary: 0,
            whitespace: 0,
            control: 0,
        };

        const base64Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
        const hexChars = '0123456789abcdefABCDEF';

        for (let i = 0; i < input.length; i++) {
            const char = input[i];
            const code = input.charCodeAt(i);

            // Control characters
            if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
                stats.control++;
            }
            // Whitespace
            else if (char === ' ' || char === '\t' || char === '\n' || char === '\r') {
                stats.whitespace++;
                stats.printable++;
            }
            // Printable
            else if (code >= 32 && code < 127) {
                stats.printable++;

                // Alphanumeric
                if (/[a-zA-Z0-9]/.test(char)) {
                    stats.alphanumeric++;
                }

                // Hex
                if (hexChars.includes(char)) {
                    stats.hex++;
                }

                // Base64
                if (base64Chars.includes(char)) {
                    stats.base64++;
                }

                // Binary
                if (char === '0' || char === '1') {
                    stats.binary++;
                }
            }
        }

        // Convert to percentages
        const total = input.length || 1;
        return {
            printable: Math.round((stats.printable / total) * 100),
            alphanumeric: Math.round((stats.alphanumeric / total) * 100),
            hex: Math.round((stats.hex / total) * 100),
            base64: Math.round((stats.base64 / total) * 100),
            binary: Math.round((stats.binary / total) * 100),
            whitespace: Math.round((stats.whitespace / total) * 100),
            control: Math.round((stats.control / total) * 100),
        };
    }

    /**
     * Calculate Shannon entropy
     */
    private static calculateEntropy(input: string): EntropyAnalysis {
        if (!input || input.length === 0) {
            return {
                shannon: 0,
                interpretation: 'Empty input',
                isHighEntropy: false,
            };
        }

        // Count character frequencies
        const freq = new Map<string, number>();
        for (const char of input) {
            freq.set(char, (freq.get(char) || 0) + 1);
        }

        // Calculate entropy
        const len = input.length;
        let entropy = 0;

        for (const count of freq.values()) {
            const p = count / len;
            entropy -= p * Math.log2(p);
        }

        // Normalize to 0-8 scale (max for bytes)
        const normalizedEntropy = Math.min(8, entropy);

        // Interpret entropy
        let interpretation: string;
        let isHighEntropy = false;

        if (normalizedEntropy < ENTROPY_THRESHOLDS.LOW) {
            interpretation = 'Low entropy: likely plain text or repeated patterns';
        } else if (normalizedEntropy < ENTROPY_THRESHOLDS.MEDIUM) {
            interpretation = 'Medium entropy: mixed content or simple encoding';
        } else if (normalizedEntropy < ENTROPY_THRESHOLDS.HIGH) {
            interpretation = 'High entropy: likely Base64, hex, or similar encoding';
            isHighEntropy = true;
        } else if (normalizedEntropy < ENTROPY_THRESHOLDS.VERY_HIGH) {
            interpretation = 'Very high entropy: possibly compressed or encrypted data';
            isHighEntropy = true;
        } else {
            interpretation = 'Maximum entropy: compressed, encrypted, or random data';
            isHighEntropy = true;
        }

        return {
            shannon: Math.round(normalizedEntropy * 100) / 100,
            interpretation,
            isHighEntropy,
        };
    }

    /**
     * Generate human-readable summary
     */
    private static generateSummary(
        input: string,
        detections: DetectionResult[],
        entropy: EntropyAnalysis,
        chars: CharacterStats
    ): string {
        const parts: string[] = [];

        // Length info
        parts.push(`${input.length} characters`);

        // Character composition
        if (chars.alphanumeric >= 95) {
            parts.push('alphanumeric only');
        } else if (chars.hex >= 95) {
            parts.push('hexadecimal characters');
        } else if (chars.binary >= 95) {
            parts.push('binary (0s and 1s)');
        }

        // Entropy hint
        if (entropy.isHighEntropy) {
            parts.push('high entropy (encoded/encrypted)');
        }

        // Top detection
        if (detections.length > 0) {
            const top = detections[0];
            parts.push(`likely ${top.displayName} (${Math.round(top.confidence * 100)}%)`);

            // Nested layers
            if (top.layers && top.layers.length > 1) {
                parts.push(`${top.layers.length} nested layers detected`);
            }
        }

        return parts.join(' • ');
    }

    /**
     * Get quick facts about input
     */
    static getQuickFacts(input: string): string[] {
        const facts: string[] = [];
        const trimmed = input.trim();

        facts.push(`Length: ${trimmed.length} chars`);
        facts.push(`Lines: ${trimmed.split('\n').length}`);
        facts.push(`Words: ${trimmed.split(/\s+/).filter(Boolean).length}`);

        const entropy = this.calculateEntropy(trimmed);
        facts.push(`Entropy: ${entropy.shannon.toFixed(2)} bits/char`);

        // Check for common patterns
        if (/^[A-Za-z0-9+/]+=*$/.test(trimmed.replace(/\s/g, ''))) {
            facts.push('Base64 compatible');
        }
        if (/^[0-9a-fA-F]+$/.test(trimmed.replace(/\s/g, ''))) {
            facts.push('Hex compatible');
        }
        if (/^\{[\s\S]*\}$/.test(trimmed) || /^\[[\s\S]*\]$/.test(trimmed)) {
            facts.push('JSON structure');
        }

        return facts;
    }

    /**
     * Truncate string with ellipsis
     */
    private static truncate(str: string, maxLength: number): string {
        if (str.length <= maxLength) return str;
        return str.substring(0, maxLength - 3) + '...';
    }
}
