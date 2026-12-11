import { brotliCompressSync, brotliDecompressSync, deflateRawSync, deflateSync, gunzipSync, inflateRawSync, inflateSync, gzipSync } from 'node:zlib';
import { expect } from 'vitest';
import { executeTool } from '@/core/execution';
import type { Tool } from '@/core/types';

const decompressByEncoder: Record<string, (input: Buffer) => Buffer> = {
  'gzip-compress': gunzipSync,
  'zlib-deflate': inflateSync,
  'raw-deflate': inflateRawSync,
  'brotli-compress': brotliDecompressSync,
};

export async function checkCompressionVector(tool: Tool): Promise<boolean> {
  const text = '\uFEFFΩ🙂\r\n tail ';
  const decompress = decompressByEncoder[tool.id];
  if (decompress) {
    const result = await executeTool(tool, { text });
    expect(result.success, tool.id).toBe(true);
    expect(decompress(Buffer.from(String(result.output), 'base64')), tool.id).toEqual(Buffer.from(text));
    return true;
  }
  const compressors: Record<string, (input: string | Buffer) => Buffer> = {
    'gzip-decompress': gzipSync, 'zlib-inflate': deflateSync, 'raw-inflate': deflateRawSync, 'brotli-decompress': brotliCompressSync,
  };
  const compress = compressors[tool.id];
  if (compress) {
    const bytes = Buffer.from([0, 255, 128]);
    const encoded = compress(bytes).toString('base64');
    expect((await executeTool(tool, { text: encoded })).error).toContain('Raw bytes');
    expect((await executeTool(tool, { text: encoded, outputMode: 'bytes' })).output).toEqual(Uint8Array.from(bytes));
    const compressed = compress(text);
    expect((await executeTool(tool, { text: compressed.toString('base64').match(/.{1,8}/g)!.join('\n') })).output).toBe(text);
    expect((await executeTool(tool, { text: compressed.subarray(0, -1).toString('base64') })).success).toBe(false);
    if (tool.id === 'zlib-inflate') expect((await executeTool(tool, { text: deflateRawSync(text).toString('base64') })).success).toBe(false);
    return true;
  }
  return false;
}
