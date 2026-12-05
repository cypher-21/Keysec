import { it, expect, vi, afterEach } from 'vitest';
import { executeTool } from '@/core/execution';
import { adaptFiles } from '@/core/input-validation';
import type { Tool } from '@/core/types';
import { randomString } from '@/lib/secure-random';
import { wrapTool } from '@/core/helpers';

const tool: Tool = { id: 'test', name: 'test', description: 'Test fixture', category: 'test', inputs: [], keywords: [], execution: 'worker', execute: async () => ({ success: true, output: 'ok' }) };
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
it('terminates a stuck worker at the deadline', async () => {
  vi.useFakeTimers(); const terminate = vi.fn();
  vi.stubGlobal('window', {});
  vi.stubGlobal('Worker', class { terminate = terminate; postMessage() {} });
  const pending = executeTool(tool, {}, { timeoutMs: 50 });
  await vi.advanceTimersByTimeAsync(51);
  expect(await pending).toMatchObject({ success: false, error: 'Execution timed out; worker stopped' });
  expect(terminate).toHaveBeenCalledOnce();
});
it('terminates a running worker when cancelled', async () => {
  const terminate = vi.fn(); vi.stubGlobal('window', {});
  vi.stubGlobal('Worker', class { terminate = terminate; postMessage() {} });
  const controller = new AbortController();
  const pending = executeTool(tool, {}, { signal: controller.signal });
  controller.abort();
  expect(await pending).toMatchObject({ success: false, error: 'Cancelled' });
  expect(terminate).toHaveBeenCalledOnce();
});
it('does not silently execute on the main thread without workers', async () => {
  vi.stubGlobal('window', {}); vi.stubGlobal('Worker', undefined);
  expect((await executeTool(tool, {})).success).toBe(false);
});
it('preserves native files and explicitly adapts binary consumers', async () => {
  const file = new File(['abc'], 'a.txt');
  const image = { ...tool, inputs: [{ name: 'file', label: 'File', type: 'file' as const }] };
  expect((await adaptFiles(image, { file })).file).toBe(file);
  const forensic = { ...tool, inputs: [{ name: 'file', label: 'File', type: 'file' as const, fileMode: 'buffer' as const }] };
  expect((await adaptFiles(forensic, { file })).file).toMatchObject({ name: 'a.txt', size: 3, data: expect.any(ArrayBuffer) });
});
it('clears wrapper timers after successful execution', async () => {
  vi.useFakeTimers(); await wrapTool(() => 'ok'); expect(vi.getTimerCount()).toBe(0);
});
it('fails closed when secure random is unavailable', () => {
  vi.stubGlobal('crypto', undefined); expect(() => randomString(32, 'abc')).toThrow('Secure randomness');
});
