"use client";

import { useState, useEffect, useCallback } from 'react';
import { Tool } from '@/types';

const RECENT_TOOLS_KEY = 'keysec-recent-tools';
const MAX_RECENT_TOOLS = 10;

export interface RecentToolEntry {
  toolId: string;
  timestamp: number;
}

export function useRecentTools() {
  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(RECENT_TOOLS_KEY);
      if (stored) {
        const entries: RecentToolEntry[] = JSON.parse(stored);
        // Extract just the IDs, sorted by most recent first
        const ids = entries
          .sort((a, b) => b.timestamp - a.timestamp)
          .map(e => e.toolId)
          .slice(0, MAX_RECENT_TOOLS);
        setRecentToolIds(ids);
      }
    } catch {
      // Ignore parse errors
    }
  }, []);

  // Track tool usage - accepts Tool object
  const addRecentTool = useCallback((tool: Pick<Tool, 'id'>) => {
    if (!mounted) return;

    try {
      const stored = localStorage.getItem(RECENT_TOOLS_KEY);
      let entries: RecentToolEntry[] = stored ? JSON.parse(stored) : [];

      // Remove existing entry for this tool (if any)
      entries = entries.filter(e => e.toolId !== tool.id);

      // Add new entry at the beginning
      entries.unshift({ toolId: tool.id, timestamp: Date.now() });

      // Keep only MAX_RECENT_TOOLS
      entries = entries.slice(0, MAX_RECENT_TOOLS);

      // Save to localStorage
      localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(entries));

      // Update state
      setRecentToolIds(entries.map(e => e.toolId));
    } catch {
      // Ignore storage errors
    }
  }, [mounted]);

  // Get recent tools from full tool list
  const getRecentTools = useCallback(<T extends Pick<Tool, 'id'>>(allTools: T[]): T[] => {
    if (!mounted || recentToolIds.length === 0) return [];

    const toolMap = new Map(allTools.map(t => [t.id, t]));
    return recentToolIds
      .map(id => toolMap.get(id))
      .filter((t): t is T => t !== undefined);
  }, [mounted, recentToolIds]);

  // Clear recent tools
  const clearRecentTools = useCallback(() => {
    if (!mounted) return;
    localStorage.removeItem(RECENT_TOOLS_KEY);
    setRecentToolIds([]);
  }, [mounted]);

  return {
    recentTools: recentToolIds,
    recentToolIds,
    addRecentTool,
    getRecentTools,
    clearRecentTools,
    mounted,
  };
}
