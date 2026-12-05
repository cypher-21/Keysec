"use client";
import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getToolById } from '@/core/registry';
import { publicInputs, encodeState, decodeState } from '@/core/privacy';

interface UrlState { toolId: string | null; inputs: Record<string, unknown> }
function readState(): UrlState {
  if (typeof window === 'undefined') return { toolId: null, inputs: {} };
  const params = new URLSearchParams(window.location.hash.slice(1));
  const toolId = params.get('tool'); const tool = toolId ? getToolById(toolId) : undefined;
  try {
    const encoded = params.get('config');
    const decoded = encoded ? decodeState(encoded) as { inputs?: Record<string, unknown> } : {};
    return { toolId: tool?.id ?? null, inputs: tool && decoded.inputs ? publicInputs(tool, decoded.inputs) : {} };
  } catch { return { toolId: tool?.id ?? null, inputs: {} }; }
}
/** Only public settings enter history and fragments. Source inputs stay in component memory. */
export function useUrlState() {
  const pathname = usePathname();
  const [state, setState] = useState<UrlState>({ toolId: null, inputs: {} });
  useEffect(() => {
    const read = () => setState(readState()); read();
    window.addEventListener('popstate', read); window.addEventListener('hashchange', read);
    return () => { window.removeEventListener('popstate', read); window.removeEventListener('hashchange', read); };
  }, []);
  const updateUrl = useCallback((toolId: string, inputs: Record<string, unknown> = {}) => {
    const tool = getToolById(toolId); if (!tool) return;
    const safe = publicInputs(tool, inputs);
    const params = new URLSearchParams({ tool: toolId, config: encodeState({ inputs: safe }) });
    window.history.replaceState(null, '', `${pathname}#${params}`);
    setState({ toolId, inputs: safe });
  }, [pathname]);
  const updateInputs = useCallback((inputs: Record<string, unknown>) => { if (state.toolId) updateUrl(state.toolId, inputs); }, [state.toolId, updateUrl]);
  const clearUrl = useCallback(() => { window.history.replaceState(null, '', pathname); setState({ toolId: null, inputs: {} }); }, [pathname]);
  return { ...state, updateUrl, updateInputs, clearUrl };
}
export function usePopStateListener(onNavigate: (state: UrlState) => void) {
  useEffect(() => {
    const handler = () => onNavigate(readState()); window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, [onNavigate]);
}
