import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { it, expect } from 'vitest';
import { allTools } from '@/core/registry';
import { RecipeEngine } from '@/core/recipe/engine';
import { generateSingleCUID2 } from '@/toolkits/generators/cuid2-generator-engine';
import { isCuid } from '@paralleldrive/cuid2';

it('preserves non-UTF8 bytes through a binary recipe', async () => {
  const engine = new RecipeEngine(), recipe = engine.createEmptyRecipe();
  for (const id of ['hex-to-bytes', 'bytes-to-base64']) engine.addOperationToRecipe(recipe, allTools.find(t => t.id === id)!);
  expect(await engine.executeRecipe(recipe, '00ff80')).toMatchObject({ success: true, output: 'AP+A' });
});
it('rejects implicit conversion of binary to text', async () => {
  const engine = new RecipeEngine(), recipe = engine.createEmptyRecipe();
  for (const id of ['hex-to-bytes', 'sha1']) engine.addOperationToRecipe(recipe, allTools.find(t => t.id === id)!);
  expect(await engine.executeRecipe(recipe, 'ff')).toMatchObject({ success: false, error: expect.stringContaining('explicit binary-to-text') });
});
it('imports portable operation arrays and rejects unsupported arguments', () => {
  const engine = new RecipeEngine();
  expect(engine.importRecipe('[{"op":"From Base64","args":[]}]').operations[0].toolId).toBe('base64-decode');
  expect(() => engine.importRecipe('[{"op":"From Base64","args":["custom"]}]')).toThrow('default');
  expect(() => engine.importRecipe('[{"op":"Magic","args":[]}]')).toThrow('Unsupported');
  expect(() => engine.importRecipe('[{"op":"constructor"}]')).toThrow('Unsupported operation at step 1');
});
it('generates actual CUID2 identifiers without fake time decomposition', () => {
  const values = Array.from({ length: 30 }, () => generateSingleCUID2(24));
  expect(new Set(values.map(v => v.id)).size).toBe(30);
  for (const value of values) { expect(isCuid(value.id)).toBe(true); expect(value.decomposition.timestamp).toBe(''); }
});

it('replays exported steps exactly and isolates a failed rerun', async () => {
  const engine = new RecipeEngine();
  const recipe = engine.createEmptyRecipe();
  for (const id of ['hex-to-bytes', 'bytes-to-utf8', 'sha256']) {
    engine.addOperationToRecipe(recipe, allTools.find(tool => tool.id === id)!);
  }
  const restored = engine.importRecipe(engine.exportRecipe(recipe));
  for (const automatic of [true, false]) {
    const run = await engine.executeRecipe(restored, '616263', automatic);
    expect(run.success).toBe(true);
    expect(run.operations.map(step => step.result?.output)).toEqual([
      Uint8Array.of(97, 98, 99), 'abc',
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    ]);
    expect(run.output).toBe(run.operations[2].result?.output);
  }
  const failed = await engine.executeRecipe(restored, 'ff');
  expect(failed.success).toBe(false);
  expect(failed.operations[1].result?.success).toBe(false);
  expect(failed.operations[2].result).toBeUndefined();
  expect(failed.output).toBeUndefined();
});

it('hashes the original bytes from a Base64-wrapped gzip file', async () => {
  const bytes = Buffer.from([0, 0xff, 0x80, 0x41]);
  const engine = new RecipeEngine();
  const recipe = engine.createEmptyRecipe();
  engine.addOperationToRecipe(recipe, allTools.find(t => t.id === 'gzip-decompress')!, 0, { outputMode: 'bytes' });
  engine.addOperationToRecipe(recipe, allTools.find(t => t.id === 'sha256')!);
  const restored = engine.importRecipe(engine.exportRecipe(recipe));
  const result = await engine.executeRecipe(restored, gzipSync(bytes).toString('base64'));
  expect(result.operations[0].result?.output).toEqual(Uint8Array.from(bytes));
  expect(result.output).toBe(createHash('sha256').update(bytes).digest('hex'));
});

it('passes raw Base64 bytes directly into SHA-256', async () => {
  const engine = new RecipeEngine();
  const recipe = engine.createEmptyRecipe();
  engine.addOperationToRecipe(recipe, allTools.find(t => t.id === 'base64-decode')!, 0, { outputMode: 'bytes' });
  engine.addOperationToRecipe(recipe, allTools.find(t => t.id === 'sha256')!);
  const bytes = Buffer.from([0, 255, 128]);
  const result = await engine.executeRecipe(engine.importRecipe(engine.exportRecipe(recipe)), bytes.toString('base64'));
  expect(result.operations[0].result?.output).toEqual(Uint8Array.from(bytes));
  expect(result.output).toBe(createHash('sha256').update(bytes).digest('hex'));
});
