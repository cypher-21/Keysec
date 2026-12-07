/**
 * Advanced search utilities with fuzzy matching and format detection
 */

import type { ToolSummary } from '@/core/discovery';
import type { Tool } from '@/types';
import { StringUtils } from '@/toolkits/text/utils';

export interface FuzzySearchResult<T extends ToolSummary = Tool> {
  tool: T;
  score: number;
  matchType: 'exact' | 'fuzzy' | 'keyword' | 'format';
  matchedTerms: string[];
}

/**
 * Calculate fuzzy match score using Levenshtein distance
 */
function fuzzyScore(query: string, text: string): number {
  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();

  // Exact match
  if (textLower === queryLower) {
    return 100;
  }

  // Starts with query
  if (textLower.startsWith(queryLower)) {
    return 90;
  }

  // Contains query
  if (textLower.includes(queryLower)) {
    return 80;
  }

  // Use Levenshtein distance for fuzzy matching
  const distance = StringUtils.levenshteinDistance(queryLower, textLower);
  const maxLength = Math.max(queryLower.length, textLower.length);

  if (maxLength === 0) return 100;

  // Calculate similarity percentage
  const similarity = (1 - distance / maxLength) * 100;

  // Only return matches above 60% similarity for fuzzy search
  return similarity >= 60 ? similarity : 0;
}

/**
 * Parse search query for format-based searches
 * Examples: "convert base64 to hex", "encode to base64", "decode hex"
 */
function parseFormatQuery(query: string): { from?: string; to?: string; action?: string } {
  const lowerQuery = query.toLowerCase();
  const result: { from?: string; to?: string; action?: string } = {};

  // Common format names
  const formats = ['base64', 'hex', 'binary', 'ascii', 'url', 'html', 'json', 'utf8', 'unicode'];

  // Detect action
  if (lowerQuery.includes('convert') || lowerQuery.includes('encode') || lowerQuery.includes('decode')) {
    if (lowerQuery.includes('encode')) result.action = 'encode';
    else if (lowerQuery.includes('decode')) result.action = 'decode';
    else result.action = 'convert';
  }

  // Detect "from" format
  for (const format of formats) {
    if (lowerQuery.includes(`from ${format}`) || lowerQuery.includes(`${format} to`)) {
      result.from = format;
    }
  }

  // Detect "to" format
  for (const format of formats) {
    if (lowerQuery.includes(`to ${format}`) || lowerQuery.includes(`to ${format}`)) {
      result.to = format;
    }
  }

  return result;
}

/**
 * Advanced search with fuzzy matching and format detection
 */
export function fuzzySearchTools<T extends ToolSummary>(query: string, tools: T[]): FuzzySearchResult<T>[] {
  if (!query || !query.trim()) {
    return [];
  }

  const queryLower = query.toLowerCase().trim();
  const results: FuzzySearchResult<T>[] = [];

  // Parse format query
  const formatQuery = parseFormatQuery(query);

  for (const tool of tools) {
    const matchedTerms: string[] = [];
    let score = 0;
    let matchType: 'exact' | 'fuzzy' | 'keyword' | 'format' = 'fuzzy';

    // Exact name match (highest priority)
    const nameScore = fuzzyScore(queryLower, tool.name.toLowerCase());
    if (nameScore >= 80) {
      score = Math.max(score, nameScore);
      matchType = nameScore === 100 ? 'exact' : 'fuzzy';
      matchedTerms.push(tool.name);
    }

    // Description match
    const descScore = fuzzyScore(queryLower, tool.description.toLowerCase()) * 0.7;
    if (descScore > score) {
      score = descScore;
      matchType = 'fuzzy';
      matchedTerms.push(tool.description);
    }

    // Keyword match
    for (const keyword of tool.keywords) {
      const keywordScore = fuzzyScore(queryLower, keyword.toLowerCase()) * 0.9;
      if (keywordScore >= 60 && keywordScore > score * 0.8) {
        score = Math.max(score, keywordScore);
        matchType = 'keyword';
        matchedTerms.push(keyword);
      }
    }

    // Format-based search
    if (formatQuery.action || formatQuery.from || formatQuery.to) {
      const categoryLower = tool.category.toLowerCase();
      const nameLower = tool.name.toLowerCase();
      const descLower = tool.description.toLowerCase();

      let formatScore = 0;

      // Check if tool matches the format conversion request
      if (formatQuery.from && (nameLower.includes(formatQuery.from) || descLower.includes(formatQuery.from))) {
        formatScore += 50;
      }
      if (formatQuery.to && (nameLower.includes(formatQuery.to) || descLower.includes(formatQuery.to))) {
        formatScore += 50;
      }
      if (formatQuery.action) {
        if (formatQuery.action === 'encode' && (nameLower.includes('encode') || categoryLower === 'encoding')) {
          formatScore += 30;
        }
        if (formatQuery.action === 'decode' && (nameLower.includes('decode') || categoryLower === 'encoding')) {
          formatScore += 30;
        }
      }

      if (formatScore > 0) {
        score = Math.max(score, formatScore);
        matchType = 'format';
      }
    }

    // Category match (lower priority)
    const categoryScore = fuzzyScore(queryLower, tool.category.toLowerCase()) * 0.5;
    if (categoryScore > score * 0.9) {
      score = categoryScore;
    }

    // Only include results with reasonable scores
    if (score >= 60) {
      results.push({
        tool,
        score,
        matchType,
        matchedTerms: [...new Set(matchedTerms)],
      });
    }
  }

  // Sort by score (descending)
  return results.sort((a, b) => b.score - a.score).slice(0, 20);
}

/**
 * Tag-based filtering
 */
export function searchByTags(tools: Tool[], tags: string[]): Tool[] {
  if (!tags || tags.length === 0) {
    return tools;
  }

  return tools.filter(tool => {
    const toolTags = [
      ...tool.keywords.map(k => k.toLowerCase()),
      tool.category.toLowerCase(),
      tool.name.toLowerCase(),
    ];

    return tags.some(tag =>
      toolTags.some(tt => tt.includes(tag.toLowerCase()))
    );
  });
}

