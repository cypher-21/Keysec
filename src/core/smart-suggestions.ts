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
    'md5': ['sha1', 'sha256', 'sha512'],
    'sha1': ['md5', 'sha256', 'sha512'],
    'sha256': ['sha1', 'sha512', 'md5'],

    // Cipher relationships
    'caesar': ['rot13', 'vigenere-encrypt', 'atbash'],
    'rot13': ['caesar', 'rot47'],
    'xor': ['hex-decode', 'binary-decode'],

    // JSON relationships
    'json-formatter': ['code-minifier', 'json-escape', 'json-to-yaml'],
    'code-minifier': ['json-formatter', 'json-escape'],

    // Text relationships
    'text-reverse': ['case-converter', 'reverse-lines'],
    'case-converter': ['text-reverse', 'reverse-lines'],
};

/**
 * Common workflow sequences
 */
const COMMON_WORKFLOWS: { trigger: string; nextTools: string[] }[] = [
    { trigger: 'base64-decode', nextTools: ['json-formatter', 'hex-decode', 'text-reverse'] },
    { trigger: 'hex-decode', nextTools: ['base64-decode', 'xor', 'binary-decode'] },
    { trigger: 'json-formatter', nextTools: ['code-minifier', 'base64-decode', 'url-decode'] },
    { trigger: 'jwt-decode', nextTools: ['json-formatter', 'base64-decode'] },
    { trigger: 'url-decode', nextTools: ['json-formatter', 'base64-decode', 'html-decode'] },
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
            'json-formatter': 'code-minifier',
            'code-minifier': 'json-formatter',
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
