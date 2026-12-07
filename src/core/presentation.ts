import type { ToolResult } from './types';

export interface ResultField { label: string; value: string | number | boolean }
export interface ResultReport { title: string; fields: ResultField[]; showOutput?: boolean }
export interface ResultImage { dataUrl: string; filename: string }
export interface ResultTable { title: string; columns: string[]; rows: string[][] }

export interface ResultKeyPair {
  title: string;
  publicKey: string;
  publicFilename?: string;
  privateKey: string;
}

export function keyPairResult(keyPair: ResultKeyPair): ToolResult {
  return {
    success: true,
    output: `${keyPair.publicKey.trimEnd()}\n\n${keyPair.privateKey.trimEnd()}\n`,
    metadata: { keyPair },
  };
}

export function reportResult(title: string, values: Record<string, string | number | boolean>): ToolResult {
  const fields = Object.entries(values).map(([label, value]) => ({ label, value }));
  return { success: true, output: `${title}\n\n${fields.map(f => `${f.label}: ${f.value}`).join('\n')}`, metadata: { report: { title, fields } satisfies ResultReport } };
}
/** A copyable artifact with separate information for the preview. */
export function artifactResult(output: string, title: string, values: Record<string, ResultField['value']>): ToolResult {
  const fields = Object.entries(values).map(([label, value]) => ({ label, value }));
  return { success: true, output, metadata: { report: { title, fields, showOutput: true } satisfies ResultReport } };
}

export function imageResult(values: Record<string, string | number | boolean>): ToolResult {
  const { dataUrl, downloadName, ...details } = values;
  if (typeof dataUrl !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(dataUrl)) throw new Error('The browser could not produce the requested image format');
  const result = reportResult('Image result', details);
  return { ...result, metadata: { ...result.metadata, image: { dataUrl, filename: String(downloadName) } satisfies ResultImage } };
}
