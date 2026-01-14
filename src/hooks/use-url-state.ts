"use client";

import { useCallback, useEffect, useRef } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';

interface UrlState {
    toolId: string | null;
    inputs: Record<string, unknown>;
}

interface UseUrlStateReturn {
    /** Current tool ID from URL */
    toolId: string | null;
    /** Current inputs from URL */
    inputs: Record<string, unknown>;
    /** Update URL with new tool and inputs */
    updateUrl: (toolId: string, inputs?: Record<string, unknown>) => void;
    /** Update only inputs (keeps current tool) */
    updateInputs: (inputs: Record<string, unknown>) => void;
    /** Clear URL params (go to landing page) */
    clearUrl: () => void;
}

/**
 * Hook for bidirectional URL state synchronization.
 * Allows persisting tool selection and inputs in the URL for reload/share support.
 */
export function useUrlState(): UseUrlStateReturn {
    const searchParams = useSearchParams();
    const pathname = usePathname();

    // Debounce timer ref
    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
    // Track current state to avoid redundant updates
    const currentStateRef = useRef<UrlState>({ toolId: null, inputs: {} });

    // Parse current URL state
    const parseUrl = useCallback((): UrlState => {
        const toolId = searchParams.get('tool');
        const configEncoded = searchParams.get('config');

        let inputs: Record<string, unknown> = {};
        if (configEncoded) {
            try {
                const decoded = atob(configEncoded);
                const parsed = JSON.parse(decoded);
                if (parsed && typeof parsed === 'object' && parsed.inputs) {
                    inputs = parsed.inputs;
                }
            } catch {
                // Invalid config, ignore
            }
        }

        return { toolId, inputs };
    }, [searchParams]);

    // Get current state from URL
    const urlState = parseUrl();

    // Build URL string from state
    const buildUrl = useCallback((toolId: string | null, inputs: Record<string, unknown>): string => {
        if (!toolId) {
            return pathname;
        }

        const params = new URLSearchParams();
        params.set('tool', toolId);

        // Only encode inputs if there are non-empty, serializable values
        const serializableInputs: Record<string, unknown> = {};
        let hasInputs = false;

        for (const [key, value] of Object.entries(inputs)) {
            // Skip file inputs (not serializable) and empty values
            if (value === null || value === undefined || value === '') continue;
            if (typeof value === 'object' && value !== null && 'data' in value) continue; // File object

            serializableInputs[key] = value;
            hasInputs = true;
        }

        if (hasInputs) {
            const config = { inputs: serializableInputs, timestamp: Date.now() };
            const encoded = btoa(JSON.stringify(config));
            params.set('config', encoded);
        }

        return `${pathname}?${params.toString()}`;
    }, [pathname]);

    // Update URL with debouncing
    const updateUrlInternal = useCallback((toolId: string | null, inputs: Record<string, unknown>, immediate = false) => {
        // Clear any pending update
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }

        const doUpdate = () => {
            const newUrl = buildUrl(toolId, inputs);
            currentStateRef.current = { toolId, inputs };

            // Use replaceState to avoid polluting history on every keystroke
            // Use pushState only for tool changes
            if (typeof window !== 'undefined') {
                const currentToolId = new URLSearchParams(window.location.search).get('tool');
                if (toolId !== currentToolId) {
                    // Tool changed - push to history for back/forward support
                    window.history.pushState({ toolId, inputs }, '', newUrl);
                } else {
                    // Same tool, just input change - replace to avoid history spam
                    window.history.replaceState({ toolId, inputs }, '', newUrl);
                }
            }
        };

        if (immediate) {
            doUpdate();
        } else {
            // Debounce input changes (300ms)
            debounceTimerRef.current = setTimeout(doUpdate, 300);
        }
    }, [buildUrl]);

    // Public: Update URL with new tool and inputs
    const updateUrl = useCallback((toolId: string, inputs: Record<string, unknown> = {}) => {
        updateUrlInternal(toolId, inputs, true); // Immediate for tool selection
    }, [updateUrlInternal]);

    // Public: Update only inputs (debounced)
    const updateInputs = useCallback((inputs: Record<string, unknown>) => {
        const currentToolId = currentStateRef.current.toolId || searchParams.get('tool');
        if (currentToolId) {
            updateUrlInternal(currentToolId, inputs, false); // Debounced for input changes
        }
    }, [updateUrlInternal, searchParams]);

    // Public: Clear URL params
    const clearUrl = useCallback(() => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }
        currentStateRef.current = { toolId: null, inputs: {} };

        if (typeof window !== 'undefined') {
            window.history.pushState({}, '', pathname);
        }
    }, [pathname]);

    // Initialize current state ref from URL on mount
    useEffect(() => {
        currentStateRef.current = urlState;
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Cleanup debounce timer on unmount
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    return {
        toolId: urlState.toolId,
        inputs: urlState.inputs,
        updateUrl,
        updateInputs,
        clearUrl,
    };
}

/**
 * Hook to listen for browser back/forward navigation (popstate events).
 * Calls the provided callback when navigation occurs.
 */
export function usePopStateListener(
    onNavigate: (state: { toolId: string | null; inputs: Record<string, unknown> }) => void
) {
    useEffect(() => {
        const handlePopState = (event: PopStateEvent) => {
            // Parse state from event or from URL
            if (event.state && typeof event.state === 'object') {
                onNavigate({
                    toolId: event.state.toolId || null,
                    inputs: event.state.inputs || {},
                });
            } else {
                // Fallback: parse from URL
                const params = new URLSearchParams(window.location.search);
                const toolId = params.get('tool');
                let inputs: Record<string, unknown> = {};

                const configEncoded = params.get('config');
                if (configEncoded) {
                    try {
                        const decoded = atob(configEncoded);
                        const parsed = JSON.parse(decoded);
                        if (parsed?.inputs) {
                            inputs = parsed.inputs;
                        }
                    } catch {
                        // Ignore parse errors
                    }
                }

                onNavigate({ toolId, inputs });
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [onNavigate]);
}
