"use client";

import { useEffect, useCallback } from 'react';

export type KeyboardShortcut = {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  description: string;
  action: () => void;
  scope?: 'global' | 'tool' | 'sidebar';
};

export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[], enabled = true) {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return;

    // Don't trigger shortcuts when typing in input fields
    const target = event.target as HTMLElement;
    const isInInputField = (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.contentEditable === 'true'
    );

    if (isInInputField) {
      // Allow Escape and F1 always
      if (event.key === 'Escape' || event.key === 'F1') {
        // Continue to check for matching shortcuts
      }
      // Allow shortcuts with Ctrl/Cmd key (like Ctrl+Enter, Ctrl+C, etc.)
      else if (event.ctrlKey || event.metaKey) {
        // Continue to check for matching shortcuts
      }
      // Block all other shortcuts when in input fields
      else {
        return;
      }
    }

    for (const shortcut of shortcuts) {
      const sk = shortcut.key;
      // Support both display keys (e.g. "/", "k", "Escape") and code keys (e.g. "KeyK", "KeyC")
      const isCodeKey = /^Key[A-Z]$/.test(sk);
      const keyMatch = isCodeKey
        ? event.code === sk
        : sk.toLowerCase() === event.key.toLowerCase();
      const ctrlMatch = shortcut.ctrlKey === undefined || shortcut.ctrlKey === event.ctrlKey;
      const shiftMatch = shortcut.shiftKey === undefined || shortcut.shiftKey === event.shiftKey;
      const altMatch = shortcut.altKey === undefined || shortcut.altKey === event.altKey;
      const metaMatch = shortcut.metaKey === undefined || shortcut.metaKey === event.metaKey;

      if (keyMatch && ctrlMatch && shiftMatch && altMatch && metaMatch) {
        event.preventDefault();
        event.stopPropagation();
        shortcut.action();
        break;
      }
    }
  }, [shortcuts, enabled]);

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown, enabled]);
}

// Global keyboard shortcuts
export const globalShortcuts = {
  TOGGLE_THEME: 'KeyT',
  FOCUS_SEARCH: 'KeyK',
  TOGGLE_SIDEBAR: 'KeyS',
  SHOW_HELP: 'F1',
  ESCAPE: 'Escape',
} as const;

// Tool-specific shortcuts
export const toolShortcuts = {
  EXECUTE: 'Enter',
  COPY_OUTPUT: 'KeyC',
  CLEAR_INPUT: 'KeyL',
  DOWNLOAD: 'KeyD',
  FAVORITE: 'KeyF',
} as const;

// Utility function to format shortcut display
export function formatShortcut(shortcut: Omit<KeyboardShortcut, 'action' | 'description'>): string {
  const parts: string[] = [];
  
  if (shortcut.ctrlKey) parts.push('Ctrl');
  if (shortcut.shiftKey) parts.push('Shift');
  if (shortcut.altKey) parts.push('Alt');
  if (shortcut.metaKey) parts.push('Cmd');
  
  // Format key name
  let keyName = shortcut.key;
  if (keyName.startsWith('Key')) {
    keyName = keyName.replace('Key', '');
  }
  keyName = keyName.charAt(0).toUpperCase() + keyName.slice(1);
  
  parts.push(keyName);
  
  return parts.join(' + ');
}

// Keyboard shortcuts help data
export const keyboardShortcutsHelp = [
  {
    category: 'Global',
    shortcuts: [
      { key: 'Ctrl + K', description: 'Focus search bar' },
      { key: 'Ctrl + /', description: 'Toggle sidebar' },
      { key: 'Ctrl + T', description: 'Toggle theme' },
      { key: 'F1', description: 'Show help' },
      { key: 'Esc', description: 'Close dialogs/modals' },
    ]
  },
  {
    category: 'Tool Operations',
    shortcuts: [
      { key: 'Ctrl + Enter', description: 'Execute tool' },
      { key: 'Ctrl + Shift + C', description: 'Copy output' },
      { key: 'Ctrl + Shift + L', description: 'Clear input' },
      { key: 'Ctrl + Shift + D', description: 'Download output' },
      { key: 'Ctrl + F', description: 'Toggle favorite' },
    ]
  },
  {
    category: 'Navigation',
    shortcuts: [
      { key: '↑ ↓', description: 'Navigate tools/suggestions' },
      { key: 'Enter', description: 'Select tool' },
      { key: 'Tab', description: 'Navigate form fields' },
    ]
  }
];