import type { ToolResult } from './types';

export interface ResultField { label: string; value: string | number | boolean }
export interface ResultReport { title: string; fields: ResultField[]; showOutput?: boolean }
export interface ResultImage { dataUrl: string; filename: string }
export interface ResultTable { title: string; columns: string[]; rows: string[][] }

/** A named group of raw payloads in a security cheat sheet. */
export interface CheatsheetSection {
  title: string;
  description?: string;
  items: string[];
}

/** Display-only context shown above the payload sections. */
export interface CheatsheetContext {
  label: string;
  value: string;
}

export interface ResultCheatsheet {
  title: string;
  context: CheatsheetContext[];
  sections: CheatsheetSection[];
  note?: string;
}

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

/**
 * Build a security cheat sheet result.
 *
 * `output` stays a clean, copyable plain-text document (no `---` separators)
 * while `metadata.cheatsheet` carries the structured sections used by the
 * visual dashboard. Raw payload text is preserved exactly.
 */
export function cheatsheetResult(
  title: string,
  sections: CheatsheetSection[],
  options: { context?: CheatsheetContext[]; note?: string } = {}
): ToolResult {
  const context = options.context ?? [];
  const visibleSections = sections.filter(section => section.items.length > 0);
  const parts: string[] = [title];

  if (context.length > 0) {
    parts.push(context.map(item => `${item.label}: ${item.value}`).join('\n'));
  }

  for (const section of visibleSections) {
    const header = section.description ? `${section.title}\n${section.description}` : section.title;
    parts.push(`${header}\n${section.items.join('\n')}`);
  }

  if (options.note) parts.push(options.note);

  const cheatsheet: ResultCheatsheet = {
    title,
    context,
    sections: visibleSections,
    ...(options.note ? { note: options.note } : {}),
  };

  return { success: true, output: parts.join('\n\n'), metadata: { cheatsheet } };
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
