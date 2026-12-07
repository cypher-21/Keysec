
// Generic tool worker: offloads heavy non-cipher operations
import { Compress } from '@/toolkits/compression/utils';
import { ParseUtils } from '@/lib/parse';

export type ToolWorkerOp =
  | 'gzip-compress'
  | 'gzip-decompress'
  | 'zlib-deflate'
  | 'zlib-inflate'
  | 'json-format'
  | 'json-minify'
  | 'xml-format';

export type ToolWorkerRequest = {
  id: string;
  op: ToolWorkerOp;
  payload: { text: string; indent?: number };
};

export type ToolWorkerResponse = {
  id: string;
  success: boolean;
  output?: string;
  error?: string;
};

self.onmessage = async (e: MessageEvent<ToolWorkerRequest>) => {
  const { id, op, payload } = e.data;
  try {
    let output = '';
    switch (op) {
      case 'gzip-compress':
        output = await Compress.compressText(payload.text, 'gzip');
        break;
      case 'gzip-decompress':
        output = await Compress.decompressText(payload.text, 'gzip');
        break;
      case 'zlib-deflate':
        output = await Compress.compressText(payload.text, 'deflate');
        break;
      case 'zlib-inflate':
        output = await Compress.decompressText(payload.text, 'deflate');
        break;
      case 'json-format':
        output = ParseUtils.formatJson(payload.text, payload.indent ?? 2);
        break;
      case 'json-minify':
        output = ParseUtils.minifyJson(payload.text);
        break;
      case 'xml-format':
        output = ParseUtils.formatXml(payload.text);
        break;
      default:
        throw new Error(`Unknown op: ${op}`);
    }
    const res: ToolWorkerResponse = { id, success: true, output };
    (self as unknown as { postMessage: (msg: unknown) => void }).postMessage(res);
  } catch (err) {
    const res: ToolWorkerResponse = { id, success: false, error: (err as Error).message };
    (self as unknown as { postMessage: (msg: unknown) => void }).postMessage(res);
  }
};
