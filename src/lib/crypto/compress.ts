// Compression utilities using Web Streams API with graceful fallbacks
// Note: CompressionStream/DecompressionStream are supported in Chromium-based browsers.
// We provide friendly errors if unavailable.

export class Compress {
  private static async strToUint8(input: string): Promise<Uint8Array> {
    return new TextEncoder().encode(input);
  }
  private static async uint8ToStr(buf: Uint8Array): Promise<string> {
    return new TextDecoder().decode(buf);
  }

  private static async streamProcess(
    data: Uint8Array,
    transformer: TransformStream<Uint8Array, Uint8Array>
  ): Promise<Uint8Array> {
    // Ensure BodyInit compatibility by wrapping exact bytes in a Blob
    const ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    const readable = new Response(new Blob([ab])).body as ReadableStream<Uint8Array>;
    const processed = readable.pipeThrough(transformer);
    const res = await new Response(processed).arrayBuffer();
    return new Uint8Array(res);
  }

  static async gzipCompress(input: string): Promise<string> {
    if (typeof CompressionStream === 'undefined') {
      throw new Error('CompressionStream API not supported in this browser.');
    }
    const data = await this.strToUint8(input);
    const out = await this.streamProcess(
      data,
      (new CompressionStream('gzip') as unknown) as TransformStream<Uint8Array, Uint8Array>
    );
    // Return as base64 for convenient transport
    return btoa(String.fromCharCode(...out));
  }

  static async gzipDecompress(base64Input: string): Promise<string> {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream API not supported in this browser.');
    }
    const binary = atob(base64Input);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const out = await this.streamProcess(
      bytes,
      (new DecompressionStream('gzip') as unknown) as TransformStream<Uint8Array, Uint8Array>
    );
    return this.uint8ToStr(out);
  }

  static async zlibDeflate(input: string): Promise<string> {
    if (typeof CompressionStream === 'undefined') {
      throw new Error('CompressionStream API not supported in this browser.');
    }
    const data = await this.strToUint8(input);
    // 'deflate' (zlib) may not be supported everywhere; try deflate-raw as fallback
    try {
      const out = await this.streamProcess(
        data,
        (new CompressionStream('deflate') as unknown) as TransformStream<Uint8Array, Uint8Array>
      );
      return btoa(String.fromCharCode(...out));
    } catch {
      const out = await this.streamProcess(
        data,
        (new CompressionStream('deflate-raw') as unknown) as TransformStream<Uint8Array, Uint8Array>
      );
      return btoa(String.fromCharCode(...out));
    }
  }

  static async zlibInflate(base64Input: string): Promise<string> {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream API not supported in this browser.');
    }
    const binary = atob(base64Input);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    try {
      const out = await this.streamProcess(
        bytes,
        (new DecompressionStream('deflate') as unknown) as TransformStream<Uint8Array, Uint8Array>
      );
      return this.uint8ToStr(out);
    } catch {
      const out = await this.streamProcess(
        bytes,
        (new DecompressionStream('deflate-raw') as unknown) as TransformStream<Uint8Array, Uint8Array>
      );
      return this.uint8ToStr(out);
    }
  }
}
