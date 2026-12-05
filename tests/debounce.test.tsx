// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { useDebouncedAsync } from '@/hooks/use-debounced-async';

it('settles cancelled debounce promises and keeps a newer run cancellable', async () => {
  vi.useFakeTimers(); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div'); const root = createRoot(container);
  let hook!: ReturnType<typeof useDebouncedAsync<[], string>>;
  const runs: { signal: AbortSignal; resolve: (value: string) => void }[] = [];
  function Harness() {
    hook = useDebouncedAsync(signal => new Promise<string>(resolve => runs.push({ signal, resolve })), { delay: 10 });
    return null;
  }
  try {
    await act(async () => root.render(<Harness />));
    let first!: Promise<unknown>;
    await act(async () => { first = hook.run().catch(e => e); hook.cancel(); });
    expect(await first).toMatchObject({ name: 'AbortError' });
    await act(async () => { void hook.run().catch(() => {}); await vi.advanceTimersByTimeAsync(11); });
    await act(async () => { void hook.run().catch(() => {}); await vi.advanceTimersByTimeAsync(11); });
    expect(runs[0].signal.aborted).toBe(true);
    await act(async () => runs[0].resolve('stale'));
    expect(hook.pending).toBe(true);
    await act(async () => hook.cancel());
    expect(runs[1].signal.aborted).toBe(true);
    await act(async () => runs[1].resolve('cancelled'));
  } finally {
    await act(async () => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals();
  }
});
