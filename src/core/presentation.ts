import type { ToolResult } from './types';

export interface ResultField { label: string; value: string | number | boolean }
export interface ResultReport { title: string; fields: ResultField[] }
export interface ResultImage { dataUrl: string; filename: string }

export function reportResult(title: string, values: Record<string, string | number | boolean>): ToolResult {
  const fields = Object.entries(values).map(([label, value]) => ({ label, value }));
  return { success: true, output: `${title}\n\n${fields.map(f => `${f.label}: ${f.value}`).join('\n')}`, metadata: { report: { title, fields } satisfies ResultReport } };
}
export function imageResult(values: Record<string, string | number | boolean>): ToolResult {
  const { dataUrl, downloadName, ...details } = values;
  if (typeof dataUrl !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(dataUrl)) throw new Error('The browser could not produce the requested image format');
  const result = reportResult('Image result', details);
  return { ...result, metadata: { ...result.metadata, image: { dataUrl, filename: String(downloadName) } satisfies ResultImage } };
}
