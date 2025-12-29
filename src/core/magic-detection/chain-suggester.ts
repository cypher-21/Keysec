/**
 * Chain Suggester - Suggests tool chains for multi-layer data
 * 
 * Analyzes detection layers and suggests optimal tool sequences
 */

import { Tool } from '../types';
import {
    ChainSuggestion,
    ChainStep,
    LayerInfo,
    DetectionResult
} from './types';

/**
 * Common tool chain patterns
 */
const CHAIN_PATTERNS: Record<string, { name: string; description: string; toolSequence: string[] }> = {
    'base64-to-json': {
        name: 'Base64 → JSON',
        description: 'Decode Base64 and parse as JSON',
        toolSequence: ['base64-decode', 'json-beautify'],
    },
    'base64-to-hex': {
        name: 'Base64 → Hex',
        description: 'Decode Base64 and convert to hex',
        toolSequence: ['base64-decode', 'text-to-hex'],
    },
    'hex-to-text': {
        name: 'Hex → Text',
        description: 'Convert hexadecimal to readable text',
        toolSequence: ['hex-decode'],
    },
    'url-to-json': {
        name: 'URL Decode → JSON',
        description: 'URL decode and parse as JSON',
        toolSequence: ['url-decode', 'json-beautify'],
    },
    'jwt-decode': {
        name: 'JWT Analysis',
        description: 'Decode JWT header and payload',
        toolSequence: ['jwt-decode'],
    },
    'double-base64': {
        name: 'Double Base64 Decode',
        description: 'Decode nested Base64 encoding',
        toolSequence: ['base64-decode', 'base64-decode'],
    },
    'base64-gzip': {
        name: 'Base64 → Gunzip',
        description: 'Decode Base64 and decompress gzip',
        toolSequence: ['base64-decode', 'gunzip'],
    },
    'hash-identify': {
        name: 'Hash Identification',
        description: 'Identify hash type and lookup',
        toolSequence: ['hash-analyzer'],
    },
};

/**
 * CTF-specific chain patterns
 */
const CTF_CHAIN_PATTERNS: Record<string, { name: string; description: string; toolSequence: string[] }> = {
    'rot13-base64': {
        name: 'ROT13 → Base64',
        description: 'Common CTF: ROT13 then Base64 decode',
        toolSequence: ['rot13', 'base64-decode'],
    },
    'base64-rot13': {
        name: 'Base64 → ROT13',
        description: 'Common CTF: Base64 decode then ROT13',
        toolSequence: ['base64-decode', 'rot13'],
    },
    'hex-xor': {
        name: 'Hex → XOR',
        description: 'Decode hex and try XOR cipher',
        toolSequence: ['hex-decode', 'xor-cipher'],
    },
    'base64-hex-text': {
        name: 'Base64 → Hex → Text',
        description: 'Triple decode chain',
        toolSequence: ['base64-decode', 'hex-decode'],
    },
};

/**
 * Chain Suggester class
 */
export class ChainSuggester {
    /**
     * Suggest tool chains based on detected layers
     */
    static suggestChains(
        detection: DetectionResult,
        tools: Tool[],
        includeCTF: boolean = true
    ): ChainSuggestion[] {
        const suggestions: ChainSuggestion[] = [];
        const layers = detection.layers || [];

        // 1. Build chain from detected layers
        if (layers.length > 1) {
            const layerChain = this.buildLayerChain(layers, tools);
            if (layerChain) {
                suggestions.push(layerChain);
            }
        }

        // 2. Match against known patterns
        const patternChains = this.matchPatterns(detection, tools, CHAIN_PATTERNS);
        suggestions.push(...patternChains);

        // 3. Add CTF patterns if enabled
        if (includeCTF) {
            const ctfChains = this.matchPatterns(detection, tools, CTF_CHAIN_PATTERNS);
            suggestions.push(...ctfChains);
        }

        // 4. Deduplicate and sort by confidence
        const unique = this.deduplicateChains(suggestions);
        return unique.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
    }

    /**
     * Build a chain from detected layers
     */
    private static buildLayerChain(layers: LayerInfo[], tools: Tool[]): ChainSuggestion | null {
        const steps: ChainStep[] = [];

        for (const layer of layers) {
            const tool = tools.find(t => t.id === layer.toolId);
            if (!tool) continue;

            steps.push({
                tool,
                reason: `Process ${layer.displayName} (layer ${layer.depth})`,
                layer,
            });
        }

        if (steps.length === 0) return null;

        const layerNames = layers.map(l => l.displayName).join(' → ');
        const avgConfidence = layers.reduce((sum, l) => sum + l.confidence, 0) / layers.length;

        return {
            name: layerNames,
            steps,
            confidence: avgConfidence,
            description: `Detected ${layers.length} nested encoding layers`,
        };
    }

    /**
     * Match against known chain patterns
     */
    private static matchPatterns(
        detection: DetectionResult,
        tools: Tool[],
        patterns: Record<string, { name: string; description: string; toolSequence: string[] }>
    ): ChainSuggestion[] {
        const suggestions: ChainSuggestion[] = [];
        const formatId = detection.formatId;

        for (const [patternId, pattern] of Object.entries(patterns)) {
            // Check if pattern starts with detected format
            const firstToolId = pattern.toolSequence[0];
            const isMatch = detection.toolIds.includes(firstToolId) ||
                patternId.startsWith(formatId) ||
                (formatId === 'base64' && patternId.includes('base64')) ||
                (formatId === 'hex' && patternId.includes('hex'));

            if (!isMatch) continue;

            // Build steps
            const steps: ChainStep[] = [];
            for (const toolId of pattern.toolSequence) {
                const tool = tools.find(t => t.id === toolId);
                if (!tool) continue;

                steps.push({
                    tool,
                    reason: `Step: ${tool.name}`,
                });
            }

            if (steps.length !== pattern.toolSequence.length) continue;

            suggestions.push({
                name: pattern.name,
                steps,
                confidence: detection.confidence * 0.8, // Pattern confidence
                description: pattern.description,
            });
        }

        return suggestions;
    }

    /**
     * Remove duplicate chains
     */
    private static deduplicateChains(chains: ChainSuggestion[]): ChainSuggestion[] {
        const seen = new Set<string>();
        const unique: ChainSuggestion[] = [];

        for (const chain of chains) {
            const key = chain.steps.map(s => s.tool.id).join('→');
            if (seen.has(key)) continue;
            seen.add(key);
            unique.push(chain);
        }

        return unique;
    }

    /**
     * Get quick chain suggestions for a format
     */
    static getQuickChains(formatId: string, tools: Tool[]): ChainSuggestion[] {
        const quickPatterns: Record<string, string[][]> = {
            'base64': [
                ['base64-decode'],
                ['base64-decode', 'json-beautify'],
                ['base64-decode', 'hex-encode'],
            ],
            'hex': [
                ['hex-decode'],
                ['hex-decode', 'base64-encode'],
            ],
            'jwt': [
                ['jwt-decode'],
            ],
            'json': [
                ['json-beautify'],
                ['json-minify'],
            ],
            'url-encoded': [
                ['url-decode'],
                ['url-decode', 'json-beautify'],
            ],
        };

        const sequences = quickPatterns[formatId] || [];
        const suggestions: ChainSuggestion[] = [];

        for (const sequence of sequences) {
            const steps: ChainStep[] = [];
            for (const toolId of sequence) {
                const tool = tools.find(t => t.id === toolId);
                if (tool) {
                    steps.push({ tool, reason: tool.name });
                }
            }

            if (steps.length === sequence.length) {
                suggestions.push({
                    name: steps.map(s => s.tool.name).join(' → '),
                    steps,
                    confidence: 0.7,
                    description: `Quick ${formatId} processing`,
                });
            }
        }

        return suggestions;
    }
}
