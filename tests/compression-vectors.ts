import { brotliCompressSync, brotliDecompressSync, deflateRawSync, deflateSync, gunzipSync, inflateRawSync, inflateSync, gzipSync } from 'node:zlib';
import { expect } from 'vitest';
import { executeTool } from '@/core/execution';
import { getToolById } from '@/core/registry';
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
  if (tool.id === 'lz-compress') {
    // Hand-calculated runs: marker, A, B, dictionary entry AB, dictionary entry ABA.
    const result = await executeTool(tool, { text: 'ABABABA' });
    expect(result.output).toBe(Buffer.from([255,255,0,65,0,66,1,0,1,2]).toString('base64'));
    let seed = 1;
    const large = Array.from({ length: 600000 }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return String.fromCharCode(32 + ((seed >>> 16) % 90));
    }).join('') + text;
    const compressed = await executeTool(tool, { text: large });
    expect(compressed.success).toBe(true);
    expect(await executeTool(getToolById('lz-decompress')!, { text: compressed.output }))
      .toMatchObject({ success: true, output: large });
    return true;
  }
  if (tool.id === 'lz-decompress') {
    const modern = Buffer.from([255,255,0,65,0,66,1,0,1,2]).toString('base64');
    const legacy = Buffer.from([0,0,0,65,0,66,1,1,1,3]).toString('base64');
    const unicode = Buffer.from([255,255,0,206,0,169,0,240,0,159,0,153,0,130]).toString('base64');
    for (const [input, output] of [[modern,'ABABABA'],[legacy,'ABABABA'],[unicode,'Ω🙂']]) {
      expect(await executeTool(tool, { text: input })).toMatchObject({ success: true, output });
    }
    expect((await executeTool(tool, { text: '////AA==' })).success).toBe(false);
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
