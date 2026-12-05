import type { Tool, ToolResult } from './types';
import { adaptFiles, prepareInputs } from './input-validation';

export function checkResult(result: ToolResult): ToolResult {
  if (result.output !== undefined && result.output.length > 32 * 1024 * 1024) throw new Error('Output exceeds the 32 MiB limit');
  return result;
}

/** One worker per computation allows termination without affecting other tools. */
export async function executeTool(tool: Tool, supplied: Record<string, unknown>, options: { signal?: AbortSignal; timeoutMs?: number } = {}): Promise<ToolResult> {
  try {
    const inputs = prepareInputs(tool, supplied);
    if (options.signal?.aborted) throw new Error('Cancelled');
    if (typeof window === 'undefined' || tool.execution === 'main') {
      const result = checkResult(await tool.execute(await adaptFiles(tool, inputs)));
      if (options.signal?.aborted) throw new Error('Cancelled');
      return result;
    }
    if (typeof Worker === 'undefined') throw new Error('This tool requires Web Workers. Use a supported browser.');
    return await new Promise<ToolResult>((resolve, reject) => {
      const worker = new Worker(new URL('./tool.worker.ts', import.meta.url), { type: 'module' });
      const cleanup = () => { clearTimeout(timer); options.signal?.removeEventListener('abort', abort); worker.terminate(); };
      const abort = () => { cleanup(); reject(new Error('Cancelled')); };
      const timer = setTimeout(() => { cleanup(); reject(new Error('Execution timed out; worker stopped')); }, options.timeoutMs ?? 30000);
      options.signal?.addEventListener('abort', abort, { once: true });
      worker.onmessage = event => {
        cleanup();
        try { resolve(checkResult(event.data as ToolResult)); } catch (error) { reject(error); }
      };
      worker.onerror = () => { cleanup(); reject(new Error('Tool worker failed to load or execute')); };
      worker.onmessageerror = () => { cleanup(); reject(new Error('Invalid worker response')); };
      try { worker.postMessage({ toolId: tool.id, inputs }); }
      catch (error) { cleanup(); reject(error); }
    });
  } catch (error) { return { success: false, error: error instanceof Error ? error.message : String(error) }; }
}
