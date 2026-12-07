"use client";

import { useCallback, useEffect, useState } from 'react';

const AUTO_RUN_KEY = 'keysec-auto-run';

/** Read the saved auto-run preference, or null when the user has never chosen. */
export function readAutoRunPreference(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(AUTO_RUN_KEY);
    if (stored === 'true') return true;
    if (stored === 'false') return false;
  } catch {
    // Storage can be unavailable (private mode, disabled cookies); fall back to the tool default.
  }
  return null;
}

/** Persist the auto-run preference so it survives tool switches and reloads. */
export function writeAutoRunPreference(value: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_RUN_KEY, String(value));
  } catch {
    // Ignore storage failures; the in-memory state still works for this session.
  }
}

/**
 * Auto-run preference shared across every tool.
 *
 * `ToolExecutor` is remounted (via `key={tool.id}`) whenever the user switches tools,
 * so a plain `useState(!tool.manualByDefault)` resets the switch every time. This hook
 * initializes from the saved preference and only falls back to the tool default when the
 * user has never toggled the switch.
 *
 * The preference is loaded after mount to keep server and client markup in sync.
 */
export function useAutoRunPreference(defaultValue: boolean) {
  const [autoRun, setAutoRunState] = useState(defaultValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readAutoRunPreference();
    if (stored !== null) setAutoRunState(stored);
    setHydrated(true);
  }, []);

  const setAutoRun = useCallback((value: boolean) => {
    setAutoRunState(value);
    writeAutoRunPreference(value);
  }, []);

  return { autoRun, setAutoRun, hydrated };
}
