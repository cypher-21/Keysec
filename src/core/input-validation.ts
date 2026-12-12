import type { Tool, ToolInput } from './types';
import { validateToolInput } from '@/lib/validation';

export function inputRules(input: ToolInput) {
  return { ...input.validation, required: input.required ?? input.validation?.required,
    ...(input.type === 'number' ? { type: 'number' as const } : {}),
    min: input.min ?? input.validation?.min, max: input.max ?? input.validation?.max };
}

export function prepareInputs(tool: Tool, supplied: Record<string, unknown>): Record<string, unknown> {
  const inputs: Record<string, unknown> = {};
  for (const field of tool.inputs) {
    let value = supplied[field.name] ?? field.defaultValue;
    if ((tool.inputKind === 'bytes' || (tool.inputKind === 'text-or-bytes' && value instanceof Uint8Array)) && field.name === tool.primaryInput) {
      if (typeof value === 'string' && /^(?:[\da-f]{2})*$/i.test(value)) value = Uint8Array.from(value.match(/../g) ?? [], byte => parseInt(byte, 16));
      if (!(value instanceof Uint8Array) || value.length > 32 * 1024 * 1024) throw new Error(`${field.label}: expected bytes or even-length hex (maximum 32 MiB)`);
      if (field.required && tool.inputKind === 'bytes' && value.length === 0) throw new Error(`${field.label}: input is required`);
      inputs[field.name] = value;
      continue;
    }
    const checked = validateToolInput(value, inputRules(field));
    if (!checked.valid) throw new Error(`${field.label}: ${checked.errors.join(', ')}`);
    if (['text', 'textarea', 'password', 'color'].includes(field.type) && value !== undefined && typeof value !== 'string') throw new Error(`${field.label}: expected text`);
    if (field.type === 'number' && value !== undefined && value !== '' && (typeof value !== 'number' || !Number.isFinite(value))) throw new Error(`${field.label}: a finite number is required`);
    if (field.type === 'select' && value !== undefined && !field.options?.some(o => o.value === value)) throw new Error(`${field.label}: invalid option`);
    if (field.type === 'checkbox' && value !== undefined && typeof value !== 'boolean') throw new Error(`${field.label}: expected boolean`);
    if (field.type === 'file' && value != null) {
      if (!(value instanceof Blob)) throw new Error(`${field.label}: select a file`);
      if (value.size > (field.maxSize ?? 20 * 1024 * 1024)) throw new Error(`${field.label}: file exceeds size limit`);
    }
    if (typeof value === 'string' && value.length > (field.validation?.maxLength ?? 1_000_000)) throw new Error(`${field.label}: input exceeds size limit`);
    inputs[field.name] = value;
  }
  return inputs;
}

export async function adaptFiles(tool: Tool, inputs: Record<string, unknown>) {
  const adapted = { ...inputs };
  for (const field of tool.inputs) {
    const file = inputs[field.name];
    if (field.type === 'file' && field.fileMode === 'buffer' && file instanceof Blob) {
      adapted[field.name] = { name: file instanceof File ? file.name : 'input', size: file.size, type: file.type, data: await file.arrayBuffer() };
    }
  }
  return adapted;
}

/** Preserve falsy defaults and use type-correct empty states in every form. */
export function defaultInputs(tool: Tool): Record<string, unknown> {
  return Object.fromEntries(tool.inputs.map(field => [field.name,
    field.defaultValue ?? (field.type === 'checkbox' ? false : field.type === 'file' ? undefined : '')]));
}
