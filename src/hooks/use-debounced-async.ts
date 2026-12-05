import { useCallback, useEffect, useRef, useState } from 'react';

export type DebouncedAsyncOptions = {
  delay?: number; // ms
};

export function useDebouncedAsync<TArgs extends unknown[] = [], TResult = unknown>(
  fn: (signal: AbortSignal, ...args: TArgs) => Promise<TResult>,
  options: DebouncedAsyncOptions = {}
) {
  const { delay = 300 } = options;
  const [pending, setPending] = useState(false);
  const [lastError, setLastError] = useState<Error | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rejectRef = useRef<((error: Error) => void) | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (controllerRef.current) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }
    rejectRef.current?.(new DOMException('Cancelled', 'AbortError'));
    rejectRef.current = null;
    setPending(false);
  }, []);

  useEffect(() => cancel, [cancel]);

  const run = useCallback(
    (...args: TArgs) =>
      new Promise<TResult>((resolve, reject) => {
        // Cancel previous scheduled or in-flight run
        cancel();
        rejectRef.current = reject;

        // Debounce schedule
        timerRef.current = setTimeout(async () => {
          timerRef.current = null;
          const controller = new AbortController();
          controllerRef.current = controller;
          setPending(true);
          setLastError(null);
          try {
            const res = await fn(controller.signal, ...args);
            resolve(res);
          } catch (e) {
            const err = e instanceof Error ? e : new Error(String(e));
            if (controllerRef.current === controller) setLastError(err);
            reject(err);
          } finally {
            if (controllerRef.current === controller) {
              setPending(false);
              controllerRef.current = null;
              rejectRef.current = null;
            }
          }
        }, delay);
      }),
    [fn, delay, cancel]
  );

  return { run, cancel, pending, lastError } as const;
}
