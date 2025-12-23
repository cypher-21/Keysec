import { WorkerClient } from '@/lib/workers/worker-client';
import type { ToolWorkerOp } from '@/lib/workers/tool-worker';

const client = new WorkerClient<ToolWorkerOp>(new URL('./tool-worker.ts', import.meta.url));

export function runToolWorker<TPayload = unknown, TOutput = string>(op: ToolWorkerOp, payload: TPayload): Promise<TOutput> {
  return client.execute<TPayload, TOutput>(op, payload, 30000);
}
