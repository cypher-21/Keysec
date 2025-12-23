export interface WorkerRequest<TOp = string, TPayload = unknown> {
  id: string;
  op: TOp;
  payload: TPayload;
}

export interface WorkerResponse<TOutput = unknown> {
  id: string;
  success: boolean;
  output?: TOutput;
  error?: string;
}

export class WorkerClient<TOp = string> {
  private worker: Worker | null = null;
  private counter = 0;
  private workerScriptUrl: string | URL;

  constructor(workerScriptUrl: string | URL) {
    this.workerScriptUrl = workerScriptUrl;
  }

  private getWorker(): Worker | null {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;

    try {
      if (!this.worker) {
        // Try standard module worker via URL first
        try {
          this.worker = new Worker(this.workerScriptUrl, { type: 'module' });
        } catch {
          // Fallback: create a module worker from a Blob
          const blobCode = `import '${this.workerScriptUrl.toString()}';`;
          const blob = new Blob([blobCode], { type: 'application/javascript' });
          const blobUrl = URL.createObjectURL(blob);
          try {
            this.worker = new Worker(blobUrl, { type: 'module' });
          } catch {
            this.worker = null;
          }
        }
      }
      return this.worker;
    } catch {
      return null;
    }
  }

  public execute<TPayload = unknown, TOutput = unknown>(op: TOp, payload: TPayload, timeoutMs: number = 30000): Promise<TOutput> {
    const w = this.getWorker();
    if (!w) {
      return Promise.reject(new Error('Web Worker unavailable'));
    }

    return new Promise<TOutput>((resolve, reject) => {
      const id = `${Date.now()}_${this.counter++}`;
      let settled = false;

      const cleanup = (timeoutId: NodeJS.Timeout) => {
        w.removeEventListener('message', onMessage);
        w.removeEventListener('error', onError);
        w.removeEventListener('messageerror', onMsgError);
        clearTimeout(timeoutId);
      };

      const onMessage = (e: MessageEvent<WorkerResponse<TOutput>>) => {
        if (e.data.id !== id) return;
        if (settled) return;
        settled = true;
        cleanup(timeoutId);
        if (e.data.success) {
          resolve(e.data.output as TOutput);
        } else {
          reject(new Error(e.data.error || 'Unknown worker error'));
        }
      };

      const onError = (err: ErrorEvent) => {
        if (settled) return;
        settled = true;
        cleanup(timeoutId);
        // Terminate to be safe if it's a fatal error, but usually we just want to reject
        // w.terminate(); 
        // this.worker = null; 
        reject(new Error(err.message || 'Worker error'));
      };

      const onMsgError = () => {
        if (settled) return;
        settled = true;
        cleanup(timeoutId);
        reject(new Error('Worker message error'));
      };

      w.addEventListener('message', onMessage);
      w.addEventListener('error', onError);
      w.addEventListener('messageerror', onMsgError);

      const timeoutId: NodeJS.Timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup(timeoutId);
        // Don't terminate the whole worker for a timeout, just reject this request
        reject(new Error(`Worker operation timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      const req: WorkerRequest<TOp, TPayload> = { id, op, payload };
      w.postMessage(req);
    });
  }

  public terminate() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}