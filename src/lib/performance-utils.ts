/**
 * Performance optimization utilities for handling large inputs
 * and preventing memory leaks
 */

export class PerformanceUtils {
  private static readonly MAX_INPUT_SIZE = 10 * 1024 * 1024; // 10MB
  private static readonly CHUNK_SIZE = 512 * 1024; // 512KB chunks
  private static readonly WORKER_TIMEOUT = 30000; // 30 seconds

  /**
   * Check if input size is within acceptable limits
   */
  static validateInputSize(input: string | Uint8Array): { valid: boolean; size: number; message?: string } {
    const size = typeof input === 'string' ? input.length : input.byteLength;
    
    if (size > this.MAX_INPUT_SIZE) {
      return {
        valid: false,
        size,
        message: `Input size (${this.formatBytes(size)}) exceeds maximum allowed (${this.formatBytes(this.MAX_INPUT_SIZE)})`
      };
    }
    
    return { valid: true, size };
  }

  /**
   * Process large input in chunks to avoid blocking
   */
  static async processInChunks<T>(
    input: string,
    chunkSize: number = this.CHUNK_SIZE,
    processor: (chunk: string, offset: number) => T | Promise<T>
  ): Promise<T[]> {
    const results: T[] = [];
    const totalLength = input.length;
    
    for (let offset = 0; offset < totalLength; offset += chunkSize) {
      const chunk = input.substring(offset, Math.min(offset + chunkSize, totalLength));
      const result = await processor(chunk, offset);
      results.push(result);
      
      // Yield to event loop every chunk
      await this.yieldToEventLoop();
    }
    
    return results;
  }

  /**
   * Yield to event loop to prevent blocking
   */
  static yieldToEventLoop(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 0));
  }

  /**
   * Debounced execution with automatic cleanup
   */
  static debounce<TArgs extends unknown[], R>(
    fn: (...args: TArgs) => R,
    delay: number
  ): (...args: TArgs) => void {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    return (...args: TArgs) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      timeoutId = setTimeout(() => {
        fn(...args);
        timeoutId = null;
      }, delay);
    };
  }

  /**
   * Throttle function execution
   */
  static throttle<TArgs extends unknown[], R>(
    fn: (...args: TArgs) => R,
    limit: number
  ): (...args: TArgs) => void {
    let inThrottle = false;
    return (...args: TArgs) => {
      if (!inThrottle) {
        fn(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  }

  /**
   * Memory-safe string concatenation for large outputs
   */
  static concatenateChunks(chunks: string[]): string {
    // For small arrays, use join
    if (chunks.length < 1000) {
      return chunks.join('');
    }
    
    // For large arrays, concatenate in batches to avoid stack overflow
    const batchSize = 1000;
    const batches: string[] = [];
    
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      batches.push(batch.join(''));
    }
    
    return batches.join('');
  }

  /**
   * Format bytes to human-readable string
   */
  static formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Estimate memory usage for operation
   */
  static estimateMemoryUsage(input: string, operationType: 'encode' | 'decode' | 'hash' | 'transform'): number {
    const baseSize = input.length * 2; // Assume UTF-16 encoding
    
    switch (operationType) {
      case 'encode':
        return baseSize * 1.5; // Encoding typically increases size
      case 'decode':
        return baseSize * 1.2; // Decoding may decrease size
      case 'hash':
        return baseSize + 1024; // Hash has fixed output size
      case 'transform':
        return baseSize * 2; // Transformation may double size temporarily
      default:
        return baseSize;
    }
  }

  /**
   * Check if operation is memory-safe
   */
  static isMemorySafe(estimatedUsage: number): boolean {
    // Allow up to 50MB of estimated memory usage
    return estimatedUsage <= 50 * 1024 * 1024;
  }

  /**
   * Create a memory-safe copy of large data
   */
  static safeCopy(data: string, maxLength: number = this.MAX_INPUT_SIZE): string {
    if (data.length <= maxLength) {
      return data.slice(0);
    }
    
    // For very large data, return a truncated copy
    return data.substring(0, maxLength);
  }

  /**
   * Clean up large strings from memory
   * (JavaScript GC hint)
   */
  static cleanup(data: unknown): void {
    if (typeof data === 'string' && data.length > 1024 * 1024) {
      // Large strings - nullify reference
      // no-op: allow GC by letting caller drop references
    }
  }

  /**
   * Sample large input for preview
   */
  static sampleLargeInput(input: string, maxLength: number = 1000): string {
    if (input.length <= maxLength) {
      return input;
    }
    
    const halfLength = Math.floor(maxLength / 2);
    return `${input.substring(0, halfLength)}...[${input.length - maxLength} characters omitted]...${input.substring(input.length - halfLength)}`;
  }

  /**
   * Monitor performance of an operation
   */
  static async monitorPerformance<T>(
    operationName: string,
    operation: () => Promise<T> | T
  ): Promise<{ result: T; duration: number; memory?: number }> {
    const startTime = performance.now();
    const startMemory = (performance as { memory?: { usedJSHeapSize?: number } }).memory?.usedJSHeapSize;
    
    try {
      const result = await Promise.resolve(operation());
      const duration = performance.now() - startTime;
      const endMemory = (performance as { memory?: { usedJSHeapSize?: number } }).memory?.usedJSHeapSize;
      
      const memoryDelta = startMemory && endMemory ? endMemory - startMemory : undefined;
      
      if (duration > 1000) {
        console.warn(`Slow operation detected: ${operationName} took ${duration.toFixed(2)}ms`);
      }
      
      return {
        result,
        duration,
        memory: memoryDelta
      };
    } catch (error) {
      const duration = performance.now() - startTime;
      console.error(`Operation failed: ${operationName} after ${duration.toFixed(2)}ms`, error);
      throw error;
    }
  }

  /**
   * Rate limit for rapid executions
   */
  static createRateLimiter(maxCalls: number, windowMs: number) {
    const calls: number[] = [];
    
    return {
      canExecute: (): boolean => {
        const now = Date.now();
        // Remove old calls outside the window
        while (calls.length > 0 && calls[0] < now - windowMs) {
          calls.shift();
        }
        
        if (calls.length < maxCalls) {
          calls.push(now);
          return true;
        }
        
        return false;
      },
      getRemainingTime: (): number => {
        if (calls.length < maxCalls) return 0;
        const oldestCall = calls[0];
        return Math.max(0, windowMs - (Date.now() - oldestCall));
      }
    };
  }

  /**
   * Progressive loading for large inputs
   */
  static *progressiveLoad(input: string, chunkSize: number = this.CHUNK_SIZE): Generator<string> {
    for (let i = 0; i < input.length; i += chunkSize) {
      yield input.substring(i, Math.min(i + chunkSize, input.length));
    }
  }

  /**
   * Batch process with concurrency limit
   */
  static async batchProcess<T, R>(
    items: T[],
    processor: (item: T) => Promise<R>,
    concurrency: number = 5
  ): Promise<R[]> {
    const results: R[] = new Array(items.length);
    const executing: Promise<void>[] = [];
    
    for (let i = 0; i < items.length; i++) {
      const promise = processor(items[i]).then(result => {
        results[i] = result;
      });
      
      executing.push(promise);
      
      if (executing.length >= concurrency) {
        await Promise.race(executing);
        executing.splice(executing.findIndex(p => p === promise), 1);
      }
    }
    
    await Promise.all(executing);
    return results;
  }
}
