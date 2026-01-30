"use client";

import { useState, useEffect } from 'react';
import { Tool } from '@/types';

const FAVORITES_KEY = 'keysec-favorites';

/**
 * Default favorite tools that appear on first load
 * These are commonly used daily tools for quick access
 */
const DEFAULT_FAVORITES: string[] = [
  'base64-encode',
  'base64-decode',
  'hex-encode',
  'hex-decode',
  'url-encode',
  'url-decode',
  'json-formatter',
  'jwt-decode',
  'hash-sha256',
  'uuid-generator',
  'password-generator',
  'timestamp-converter',
];

export interface FavoriteTool {
  toolId: string;
  addedAt: number;
  usageCount: number;
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteTool[]>([]);

  // Load favorites from localStorage or use defaults
  useEffect(() => {
    try {
      const stored = localStorage.getItem(FAVORITES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setFavorites(parsed);
      } else {
        // No saved favorites - populate with defaults
        const defaultFavs: FavoriteTool[] = DEFAULT_FAVORITES.map((toolId, index) => ({
          toolId,
          addedAt: Date.now() - index * 1000, // Stagger timestamps for ordering
          usageCount: 1,
        }));
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(defaultFavs));
        setFavorites(defaultFavs);
      }
    } catch (error) {
      console.error('Failed to load favorites:', error);
    }
  }, []);

  // Save favorites to localStorage
  const saveFavorites = (newFavorites: FavoriteTool[]) => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(newFavorites));
      setFavorites(newFavorites);
    } catch (error) {
      console.error('Failed to save favorites:', error);
    }
  };

  const addToFavorites = (toolId: string) => {
    const existing = favorites.find(f => f.toolId === toolId);
    if (existing) {
      // Already in favorites, increment usage count
      const updated = favorites.map(f =>
        f.toolId === toolId
          ? { ...f, usageCount: f.usageCount + 1 }
          : f
      );
      saveFavorites(updated);
    } else {
      // Add new favorite
      const newFavorite: FavoriteTool = {
        toolId,
        addedAt: Date.now(),
        usageCount: 1,
      };
      saveFavorites([...favorites, newFavorite]);
    }
  };

  const removeFromFavorites = (toolId: string) => {
    const updated = favorites.filter(f => f.toolId !== toolId);
    saveFavorites(updated);
  };

  const isFavorite = (toolId: string) => {
    return favorites.some(f => f.toolId === toolId);
  };

  const toggleFavorite = (toolId: string) => {
    if (isFavorite(toolId)) {
      removeFromFavorites(toolId);
    } else {
      addToFavorites(toolId);
    }
  };

  const getFavoriteTools = (allTools: Tool[]): Tool[] => {
    const toolMap = new Map(allTools.map(tool => [tool.id, tool]));
    return favorites
      .map(fav => toolMap.get(fav.toolId))
      .filter((tool): tool is Tool => tool !== undefined)
      .sort((a, b) => {
        const favA = favorites.find(f => f.toolId === a.id)!;
        const favB = favorites.find(f => f.toolId === b.id)!;
        // Sort by usage count (descending), then by added date (most recent first)
        if (favA.usageCount !== favB.usageCount) {
          return favB.usageCount - favA.usageCount;
        }
        return favB.addedAt - favA.addedAt;
      });
  };

  const incrementUsage = (toolId: string) => {
    const updated = favorites.map(f =>
      f.toolId === toolId
        ? { ...f, usageCount: f.usageCount + 1 }
        : f
    );
    saveFavorites(updated);
  };

  return {
    favorites,
    addToFavorites,
    removeFromFavorites,
    isFavorite,
    toggleFavorite,
    getFavoriteTools,
    incrementUsage,
  };
}