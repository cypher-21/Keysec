// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { useAutoRunPreference } from '@/hooks/use-auto-run-preference';

const KEY = 'keysec-auto-run';

function mountHook(defaultValue: boolean) {
  const container = document.createElement('div');
  const root: Root = createRoot(container);
  const state: { current?: ReturnType<typeof useAutoRunPreference> } = {};
  function Harness() {
    state.current = useAutoRunPreference(defaultValue);
    return null;
  }
  return { root, state, Harness };
}

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
});

afterEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

it('keeps the auto-run choice when the tool remounts', async () => {
  const first = mountHook(false);
  await act(async () => first.root.render(<first.Harness />));
  expect(first.state.current?.hydrated).toBe(true);
  expect(first.state.current?.autoRun).toBe(false);

  await act(async () => first.state.current?.setAutoRun(true));
  expect(window.localStorage.getItem(KEY)).toBe('true');
  await act(async () => first.root.unmount());

  // Switching tools remounts ToolExecutor with a fresh hook instance.
  const second = mountHook(false);
  await act(async () => second.root.render(<second.Harness />));
  expect(second.state.current?.autoRun).toBe(true);
  await act(async () => second.root.unmount());
});

it('honours a saved "off" choice over a tool default of on', async () => {
  window.localStorage.setItem(KEY, 'false');
  const mounted = mountHook(true);
  await act(async () => mounted.root.render(<mounted.Harness />));
  expect(mounted.state.current?.autoRun).toBe(false);
  await act(async () => mounted.root.unmount());
});
