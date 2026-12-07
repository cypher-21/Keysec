import type { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';

const base = { category: 'encoding', execution: 'worker' as const, primaryInput: 'text', recipeCompatible: true, keywords: ['bytes', 'binary', 'recipe', 'lossless'] };
export const binaryTools: Tool[] = [
  { ...base, inputKind: 'text', id: 'hex-to-bytes', name: 'Hex to Bytes', description: 'Decode hexadecimal to lossless binary for recipes', inputs: [{ name: 'text', type: 'textarea', label: 'Hex', required: true, validation: { maxLength: 2_000_000, pattern: '^(?:[0-9a-fA-F]{2})+$' } }],
    execute: async inputs => ({ success: true, output: Uint8Array.from(S(inputs.text).match(/../g) ?? [], b => parseInt(b, 16)) }) },
  { ...base, inputKind: 'text', id: 'utf8-to-bytes', name: 'UTF-8 to Bytes', description: 'Encode Unicode text as UTF-8 binary for recipes', inputs: [{ name: 'text', type: 'textarea', label: 'Text', required: true, validation: { maxLength: 1_000_000 } }],
    execute: async inputs => ({ success: true, output: new TextEncoder().encode(S(inputs.text)) }) },
  ...(['hex', 'base64', 'utf8'] as const).map(format => ({ ...base, inputKind: 'bytes' as const, id: `bytes-to-${format}`, name: `Bytes to ${format === 'utf8' ? 'UTF-8' : format.toUpperCase()}`, description: 'Explicit binary conversion; invalid UTF-8 is rejected rather than replaced', inputs: [{ name: 'text', type: 'textarea' as const, label: 'Bytes (hexadecimal for standalone entry)', required: true }],
    execute: async (inputs: Record<string, unknown>) => wrapTool(() => {
      if (!(inputs.text instanceof Uint8Array)) throw new Error('Binary input required');
      if (format === 'hex') return Array.from(inputs.text, b => b.toString(16).padStart(2, '0')).join('');
      if (format === 'utf8') return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(inputs.text);
      let raw = ''; for (const byte of inputs.text) raw += String.fromCharCode(byte);
      return btoa(raw);
    }) })),
];
