import type { Tool } from './types';

/** Allowlist configuration; source text, files, secrets and results are private by default. */
export function publicInputs(tool: Tool, inputs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(tool.inputs.flatMap(field => {
    if (field.sensitive || field.name === tool.primaryInput || field.type === 'file') return [];
    if (!field.shareable && !['number', 'select', 'checkbox', 'color'].includes(field.type)) return [];
    const value = inputs[field.name];
    if (!['string', 'boolean', 'number'].includes(typeof value)) return [];
    return [[field.name, value]];
  }));
}
export function encodeState(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  if (bytes.length > 100_000) throw new Error('Shared configuration exceeds 100 KB');
  return btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeState(value: string): unknown {
  if (value.length > 140_000) throw new Error('Shared configuration exceeds size limit');
  const text = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(text, c => c.charCodeAt(0))));
}
