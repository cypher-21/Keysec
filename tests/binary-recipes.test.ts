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
  for (const id of ['hex-to-bytes', 'sha256']) engine.addOperationToRecipe(recipe, allTools.find(t => t.id === id)!);
  expect(await engine.executeRecipe(recipe, 'ff')).toMatchObject({ success: false, error: expect.stringContaining('explicit binary-to-text') });
});
it('imports the declared CyberChef subset and rejects unsupported arguments', () => {
  const engine = new RecipeEngine();
  expect(engine.importRecipe('[{"op":"From Base64","args":[]}]').operations[0].toolId).toBe('base64-decode');
  expect(() => engine.importRecipe('[{"op":"From Base64","args":["custom"]}]')).toThrow('default');
  expect(() => engine.importRecipe('[{"op":"Magic","args":[]}]')).toThrow('Unsupported');
});
it('generates actual CUID2 identifiers without fake time decomposition', () => {
  const values = Array.from({ length: 30 }, () => generateSingleCUID2(24));
  expect(new Set(values.map(v => v.id)).size).toBe(30);
  for (const value of values) { expect(isCuid(value.id)).toBe(true); expect(value.decomposition.timestamp).toBe(''); }
});
