/**
 * Smart Suggestions System
 * 
 * Context-aware tool recommendations based on usage patterns
 */

import { Tool } from './types';
import { matchCTFPatterns, getCTFToolSuggestions } from './patterns';

/**
 * Tool relationship graph for "similar tools" suggestions
 */
const TOOL_RELATIONSHIPS: Record<string, string[]> = {
    // Encoding relationships
    'base64-encode': ['base64-decode', 'base64url-encode', 'base32-encode'],
    'base64-decode': ['base64-encode', 'base64url-decode', 'base32-decode'],
    'hex-encode': ['hex-decode', 'binary-encode', 'octal-encode'],
    'hex-decode': ['hex-encode', 'binary-decode', 'octal-decode'],
    'url-encode': ['url-decode', 'html-encode'],
    'url-decode': ['url-encode', 'html-decode'],

    // Hash relationships
    'md5-hash': ['sha1-hash', 'sha256-hash', 'sha512-hash'],
    'sha1-hash': ['md5-hash', 'sha256-hash', 'sha512-hash'],
    'sha256-hash': ['sha1-hash', 'sha512-hash', 'md5-hash'],

    // Cipher relationships
    'caesar-cipher': ['rot13', 'vigenere-cipher', 'atbash-cipher'],
    'rot13': ['caesar-cipher', 'rot47'],
    'xor-cipher': ['hex-decode', 'binary-decode'],

    // JSON relationships
    'json-beautify': ['json-minify', 'json-escape', 'json-to-yaml'],
    'json-minify': ['json-beautify', 'json-escape'],

    // Text relationships
    'text-reverse': ['text-uppercase', 'text-lowercase'],
    'text-uppercase': ['text-lowercase', 'text-reverse'],
};

/**
 * Common workflow sequences
 */
const COMMON_WORKFLOWS: { trigger: string; nextTools: string[] }[] = [
    { trigger: 'base64-decode', nextTools: ['json-beautify', 'hex-decode', 'text-reverse'] },
    { trigger: 'hex-decode', nextTools: ['base64-decode', 'xor-cipher', 'binary-decode'] },
    { trigger: 'json-beautify', nextTools: ['json-minify', 'base64-decode', 'url-decode'] },
    { trigger: 'jwt-decode', nextTools: ['json-beautify', 'base64-decode'] },
    { trigger: 'url-decode', nextTools: ['json-beautify', 'base64-decode', 'html-decode'] },
];

/**
 * Smart suggestion result
 */
export interface SmartSuggestion {
    tool: Tool;
    reason: string;
    score: number;
    source: 'recent' | 'similar' | 'workflow' | 'ctf' | 'popular';
}

/**
 * Usage context for smart suggestions
 */
export interface UsageContext {
    recentToolIds: string[];
    lastToolId?: string;
    inputText: string;
}

/**
 * Smart Suggestions Engine
 */
export class SmartSuggestions {
    /**
     * Get smart tool suggestions based on context
     */
    static getSuggestions(context: UsageContext, tools: Tool[]): SmartSuggestion[] {
        const suggestions: SmartSuggestion[] = [];
        const addedToolIds = new Set<string>();

        // 1. Similar tools to last used
        if (context.lastToolId) {
            const similar = this.getSimilarTools(context.lastToolId, tools);
            for (const tool of similar) {
                if (!addedToolIds.has(tool.id)) {
                    addedToolIds.add(tool.id);
                    suggestions.push({
                        tool,
                        reason: `Similar to ${context.lastToolId}`,
                        score: 0.8,
                        source: 'similar',
                    });
                }
            }
        }

        // 2. Workflow-based suggestions
        if (context.lastToolId) {
            const workflow = this.getWorkflowSuggestions(context.lastToolId, tools);
            for (const tool of workflow) {
                if (!addedToolIds.has(tool.id)) {
                    addedToolIds.add(tool.id);
                    suggestions.push({
                        tool,
                        reason: 'Often used next',
                        score: 0.85,
                        source: 'workflow',
                    });
                }
            }
        }

        // 3. CTF pattern suggestions
        if (context.inputText) {
            const ctfSuggestions = getCTFToolSuggestions(context.inputText, tools);
            for (const { pattern, tool, boost } of ctfSuggestions) {
                if (!addedToolIds.has(tool.id)) {
                    addedToolIds.add(tool.id);
                    suggestions.push({
                        tool,
                        reason: `CTF: ${pattern.name}`,
                        score: 0.7 + boost,
                        source: 'ctf',
                    });
                }
            }
        }

        // 4. Recent tools (lower priority)
        for (const toolId of context.recentToolIds.slice(0, 3)) {
            if (toolId === context.lastToolId) continue;
            const tool = tools.find(t => t.id === toolId);
            if (tool && !addedToolIds.has(tool.id)) {
                addedToolIds.add(tool.id);
                suggestions.push({
                    tool,
                    reason: 'Recently used',
                    score: 0.5,
                    source: 'recent',
                });
            }
        }

        // Sort by score and limit
        return suggestions
            .sort((a, b) => b.score - a.score)
            .slice(0, 8);
    }

    /**
     * Get similar tools based on relationships
     */
    static getSimilarTools(toolId: string, tools: Tool[]): Tool[] {
        const relatedIds = TOOL_RELATIONSHIPS[toolId] || [];
        return relatedIds
            .map(id => tools.find(t => t.id === id))
            .filter((t): t is Tool => t !== undefined);
    }

    /**
     * Get workflow-based suggestions
     */
    static getWorkflowSuggestions(lastToolId: string, tools: Tool[]): Tool[] {
        const workflow = COMMON_WORKFLOWS.find(w => w.trigger === lastToolId);
        if (!workflow) return [];

        return workflow.nextTools
            .map(id => tools.find(t => t.id === id))
            .filter((t): t is Tool => t !== undefined);
    }

    /**
     * Get complementary tools (opposite operations)
     */
    static getComplementaryTool(toolId: string, tools: Tool[]): Tool | undefined {
        const complementMap: Record<string, string> = {
            'base64-encode': 'base64-decode',
            'base64-decode': 'base64-encode',
            'hex-encode': 'hex-decode',
            'hex-decode': 'hex-encode',
            'url-encode': 'url-decode',
            'url-decode': 'url-encode',
            'json-beautify': 'json-minify',
            'json-minify': 'json-beautify',
            'text-uppercase': 'text-lowercase',
            'text-lowercase': 'text-uppercase',
            'gzip': 'gunzip',
            'gunzip': 'gzip',
        };

        const complementId = complementMap[toolId];
        return complementId ? tools.find(t => t.id === complementId) : undefined;
    }

    /**
     * Check if input matches any CTF patterns
     */
    static detectCTFPatterns(input: string): string[] {
        const patterns = matchCTFPatterns(input);
        return patterns.map(p => p.name);
    }
}
