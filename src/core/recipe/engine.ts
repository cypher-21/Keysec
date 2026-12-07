import type { Tool, Recipe, RecipeOperation, RecipeExecution, RecipeState } from '@/core/types';
import { convertPortableRecipe } from './portable-recipe';
import { appVersion } from '@/lib/version';
import { getToolById } from '@/core/registry';
import { executeTool } from '@/core/execution';
import { isToolRecipeCompatible } from './compatibility';
import { publicInputs, encodeState, decodeState } from '@/core/privacy';
export type { Recipe, RecipeOperation, RecipeExecution, RecipeState } from '@/core/types';

export class RecipeEngine {
  private static instance: RecipeEngine;
  private currentState: RecipeState | null = null;
  static getInstance(): RecipeEngine { return this.instance ??= new RecipeEngine(); }
  getCurrentState() { return this.currentState; }
  // Execution inputs/results are deliberately not retained in a singleton history.
  clearExecutions() { this.currentState = null; }

  async executeRecipe(recipe: Recipe, input: string, autoBake = true, signal?: AbortSignal): Promise<RecipeExecution> {
    const start = performance.now();
    const operations = recipe.operations.map(op => ({ ...op, inputs: { ...op.inputs }, result: undefined, executionTime: undefined })) as RecipeOperation[];
    const execution: RecipeExecution = { id: crypto.randomUUID(), recipeId: recipe.id, input, operations, executionTime: 0, timestamp: new Date().toISOString(), success: false, autoBake };
    const state: RecipeState = { input: '', currentOperation: 0, operationResults: new Map(), isExecuting: true, executionId: execution.id };
    this.currentState = state;
    try {
      if (operations.length > 100) throw new Error('Recipes are limited to 100 steps');
      let data: string | Uint8Array = input;
      for (const [index, operation] of operations.entries()) {
        if (signal?.aborted) throw new Error('Cancelled');
        if (!operation.enabled) continue;
        if (operation.breakpoint) break;
        const tool = operation.tool;
        if (!tool || !isToolRecipeCompatible(tool) || !tool.primaryInput) throw new Error(`Unsupported recipe tool: ${operation.toolId}`);
        state.currentOperation = index;
        if (data instanceof Uint8Array && tool.inputKind !== 'bytes' && tool.inputKind !== 'text-or-bytes') throw new Error(`${tool.name} requires text. Add an explicit binary-to-text conversion first.`);
        if (typeof data === 'string' && tool.inputKind === 'bytes') throw new Error(`${tool.name} requires bytes. Add an explicit text-to-binary conversion first.`);
        const opStart = performance.now();
        const result = await executeTool(tool, { ...operation.inputs, [tool.primaryInput]: data }, { signal });
        operation.result = result;
        operation.executionTime = performance.now() - opStart;
        state.operationResults.set(operation.id, result);
        if (!result.success || result.output === undefined) throw new Error(`${tool.name}: ${result.error || 'No output'}`);
        data = result.output;
      }
      if (signal?.aborted) throw new Error('Cancelled');
      if (data instanceof Uint8Array) {
        execution.output = Array.from(data, b => b.toString(16).padStart(2, '0')).join('');
        execution.outputEncoding = 'hex';
      } else { execution.output = data; execution.outputEncoding = 'text'; }
      execution.success = true;
    } catch (error) { execution.error = error instanceof Error ? error.message : String(error); }
    finally { state.isExecuting = false; execution.executionTime = performance.now() - start; }
    return execution;
  }
  validateRecipe(recipe: Recipe): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!recipe.name.trim()) errors.push('Recipe name is required');
    if (!recipe.operations.length || recipe.operations.length > 100) errors.push('A recipe must contain 1–100 steps');
    if (new Set(recipe.operations.map(op => op.id)).size !== recipe.operations.length) errors.push('Duplicate operation IDs');
    for (const op of recipe.operations) {
      if (!op.enabled) continue;
      if (!op.tool || !isToolRecipeCompatible(op.tool)) { errors.push(`Unsupported tool: ${op.toolId}`); continue; }
      for (const field of op.tool.inputs) {
        if (field.required && field.name !== op.tool.primaryInput && (op.inputs[field.name] ?? field.defaultValue ?? '') === '') errors.push(`${op.tool.name}: ${field.label} is required`);
      }
    }
    return { valid: !errors.length, errors };
  }
  createEmptyRecipe(): Recipe {
    const now = new Date().toISOString();
    return { id: crypto.randomUUID(), name: 'New Recipe', operations: [], metadata: { created: now, modified: now, version: appVersion } };
  }
  private touch(recipe: Recipe) {
    recipe.operations.forEach((op, i) => { op.position = i; });
    recipe.metadata.modified = new Date().toISOString();
  }
  addOperationToRecipe(recipe: Recipe, tool: Tool, position?: number, initialInputs?: Record<string, unknown>): RecipeOperation {
    if (!isToolRecipeCompatible(tool)) throw new Error(`${tool.name} is not recipe compatible`);
    const op: RecipeOperation = { id: crypto.randomUUID(), toolId: tool.id, tool, inputs: { ...Object.fromEntries(tool.inputs.map(f => [f.name, f.defaultValue ?? ''])), ...initialInputs }, enabled: true, breakpoint: false, position: position ?? recipe.operations.length };
    recipe.operations.splice(position ?? recipe.operations.length, 0, op);
    this.touch(recipe); return op;
  }
  removeOperationFromRecipe(recipe: Recipe, id: string): boolean {
    const index = recipe.operations.findIndex(op => op.id === id);
    if (index < 0) return false;
    recipe.operations.splice(index, 1); this.touch(recipe); return true;
  }
  moveOperation(recipe: Recipe, id: string, position: number): boolean {
    const index = recipe.operations.findIndex(op => op.id === id);
    if (index < 0 || position < 0 || position >= recipe.operations.length) return false;
    recipe.operations.splice(position, 0, recipe.operations.splice(index, 1)[0]); this.touch(recipe); return true;
  }
  /** Portable versioned schema excludes live functions, input text, secrets and previous results. */
  exportRecipe(recipe: Recipe): string {
    return JSON.stringify({ schemaVersion: 1, id: recipe.id, name: recipe.name, description: recipe.description,
      operations: recipe.operations.map(op => ({ id: op.id, toolId: op.toolId, inputs: publicInputs(op.tool, op.inputs), enabled: op.enabled, breakpoint: op.breakpoint })), metadata: recipe.metadata }, null, 2);
  }
  importRecipe(json: string): Recipe {
    if (json.length > 140_000) throw new Error('Recipe exceeds size limit');
    const value = JSON.parse(json);
    return this.rehydrateRecipe(Array.isArray(value) ? convertPortableRecipe(value) : value);
  }
  rehydrateRecipe(value: unknown): Recipe {
    if (!value || typeof value !== 'object') throw new Error('Invalid recipe');
    const raw = value as Partial<Recipe> & { schemaVersion?: number };
    if (raw.schemaVersion !== undefined && raw.schemaVersion !== 1) throw new Error('Unsupported recipe schema version');
    if (typeof raw.name !== 'string' || raw.name.length > 200 || !Array.isArray(raw.operations) || raw.operations.length > 100) throw new Error('Invalid recipe structure');
    const recipe = this.createEmptyRecipe();
    recipe.name = raw.name;
    recipe.id = typeof raw.id === 'string' ? raw.id : recipe.id;
    recipe.description = typeof raw.description === 'string' ? raw.description.slice(0, 2000) : '';
    recipe.operations = raw.operations.map((op, index) => {
      if (!op || typeof op.toolId !== 'string') throw new Error('Invalid recipe operation');
      const tool = getToolById(op.toolId);
      if (!tool || !isToolRecipeCompatible(tool)) throw new Error(`Unsupported tool: ${op.toolId}`);
      const inputs = op.inputs && typeof op.inputs === 'object' && !Array.isArray(op.inputs) ? publicInputs(tool, op.inputs) : {};
      return { id: crypto.randomUUID(), toolId: tool.id, tool, inputs: { ...Object.fromEntries(tool.inputs.map(f => [f.name, f.defaultValue ?? ''])), ...inputs }, enabled: op.enabled !== false, breakpoint: op.breakpoint === true, position: index };
    });
    return recipe;
  }
  serializeToUrl(recipe: Recipe, _input?: string): string { return encodeState(JSON.parse(this.exportRecipe(recipe))); }
  deserializeFromUrl(encoded: string): { recipe: Recipe; input?: string } | null {
    try {
      const value = decodeState(encoded) as Record<string, unknown>;
      if (Array.isArray(value.o)) {
        // Legacy links are migrated without retaining their source input or secrets.
        return { recipe: this.rehydrateRecipe({ name: value.n, description: value.d, operations: value.o.map(op => ({ toolId: op.t, inputs: op.i, enabled: op.e })) }) };
      }
      return { recipe: this.rehydrateRecipe(value) };
    } catch { return null; }
  }
  generateShareUrl(recipe: Recipe, _input?: string): string {
    return `${typeof window !== 'undefined' ? window.location.origin : ''}/recipes#r=${this.serializeToUrl(recipe)}`;
  }
}
export default RecipeEngine;
