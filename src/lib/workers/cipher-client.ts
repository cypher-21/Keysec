import { WorkerClient } from '@/lib/workers/worker-client';
import type { CipherWorkerRequest } from '@/lib/workers/cipher-worker';

const client = new WorkerClient<CipherWorkerRequest['op']>(new URL('./cipher-worker.ts', import.meta.url));

export function runCipher<TPayload = unknown, TOutput = string>(op: CipherWorkerRequest['op'], payload: TPayload): Promise<TOutput> {
  return client.execute<TPayload, TOutput>(op, payload, 30000);
}
