import { Tool, ToolResult } from '@/types';
import { appVersion } from '@/lib/version';
import { Telemetry } from '@/lib/telemetry';
import { getToolById } from '@/core/registry';

export interface RecipeOperation {
  id: string;
  toolId: string;
  tool: Tool;
  inputs: Record<string, unknown>;
  enabled: boolean;
  breakpoint: boolean;
  position: number;
  result?: ToolResult;
  executionTime?: number;
}

export interface Recipe {
  id: string;
  name: string;
  description?: string;
  operations: RecipeOperation[];
  metadata: {
    created: string;
    modified: string;
    author?: string;
    version: string;
  };
}

export interface RecipeExecution {
  id: string;
  recipeId: string;
  input: string;
  output?: string;
  error?: string;
  operations: RecipeOperation[];
  executionTime: number;
  timestamp: string;
  success: boolean;
  autoBake: boolean;
}

export interface RecipeState {
  input: string;
  currentOperation: number;
  operationResults: Map<string, ToolResult>;
  globalError?: string;
  isExecuting: boolean;
  executionId: string;
}

export class RecipeEngine {
  private static instance: RecipeEngine;
  private executions: Map<string, RecipeExecution> = new Map();
  private currentState: RecipeState | null = null;

  static getInstance(): RecipeEngine {
    if (!RecipeEngine.instance) {
      RecipeEngine.instance = new RecipeEngine();
    }
    return RecipeEngine.instance;
  }

  /**
   * Execute a recipe with the given input
   */
  async executeRecipe(recipe: Recipe, input: string, autoBake: boolean = true, signal?: AbortSignal): Promise<RecipeExecution> {
    const startTime = performance.now();
    const executionId = `exec_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

    const execution: RecipeExecution = {
      id: executionId,
      recipeId: recipe.id,
      input,
      operations: [...recipe.operations],
      executionTime: 0,
      timestamp: new Date().toISOString(),
      success: false,
      autoBake
    };

    this.currentState = {
      input,
      currentOperation: 0,
      operationResults: new Map(),
      isExecuting: true,
      executionId
    };

    try {
      Telemetry.logBakeStart(executionId, recipe.id);
      if (signal?.aborted) {
        throw new Error('Cancelled');
      }
      let currentData = input;
      let hasError = false;

      // Execute each operation in sequence
      for (let i = 0; i < recipe.operations.length; i++) {
        if (signal?.aborted) {
          throw new Error('Cancelled');
        }
        const operation = recipe.operations[i];

        if (!operation.enabled) {
          continue;
        }

        // Check for breakpoint
        if (operation.breakpoint) {
          // Breakpoint hit
          break;
        }

        this.currentState.currentOperation = i;

        try {
          const opStartTime = performance.now();

          // Validate operation and tool
          if (!operation.tool) {
            throw new Error(`Operation at position ${i} has no associated tool`);
          }

          // Prepare inputs with current data
          const inputs = {
            ...operation.inputs,
            text: currentData // Always pass the current data as 'text' input
          };

          // Check for required inputs
          const missingInputs = operation.tool.inputs
            .filter(input => input.required && (inputs[input.name as keyof typeof inputs] === undefined || inputs[input.name as keyof typeof inputs] === ''))
            .map(input => input.name);

          if (missingInputs.length > 0) {
            throw new Error(`Missing required inputs for ${operation.tool.name}: ${missingInputs.join(', ')}`);
          }

          // Execute the operation with timeout protection
          const timeoutMs = 30000; // 30 seconds max execution time
          let timeoutId: NodeJS.Timeout | null = null;

          const resultPromise = operation.tool.execute(inputs);
          const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => {
              reject(new Error(`Operation ${operation.tool.name} timed out after ${timeoutMs}ms`));
            }, timeoutMs);
          });

          const result = await Promise.race([resultPromise, timeoutPromise])
            .finally(() => {
              if (timeoutId) clearTimeout(timeoutId);
            });

          const opEndTime = performance.now();

          operation.result = result;
          operation.executionTime = opEndTime - opStartTime;

          this.currentState.operationResults.set(operation.id, result);

          if (signal?.aborted) {
            throw new Error('Recipe execution cancelled by user');
          }

          if (result.success && result.output !== undefined) {
            if (typeof result.output === 'string') {
              currentData = result.output;
            } else if (result.output instanceof Uint8Array || Array.isArray(result.output)) {
              // Convert binary output to latin1 (raw byte string) to preserve byte values
              // for chained operations. Each byte maps to a single char (charCode 0-255).
              try {
                let bin = '';
                for (let k = 0; k < result.output.length; k++) bin += String.fromCharCode(result.output[k]);
                currentData = bin;
              } catch (convError) {
                throw new Error(`Failed to convert binary output: ${String(convError)}`);
              }
            } else {
              throw new Error(`Unsupported output type from ${operation.tool.name}: ${typeof result.output}`);
            }
          } else {
            // Operation failed
            hasError = true;
            execution.error = result.error || `Operation ${operation.tool.name} failed with no specific error message`;
            break;
          }

        } catch (error) {
          hasError = true;
          const errorMessage = error instanceof Error ? error.message : String(error);
          execution.error = `Error in ${operation.tool.name}: ${errorMessage}`;
          operation.result = {
            success: false,
            error: errorMessage
          };
          break;
        }
      }

      if (!hasError) {
        execution.output = currentData;
        execution.success = true;
      }

    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      execution.error = message;
      execution.success = false;
    } finally {
      const endTime = performance.now();
      execution.executionTime = endTime - startTime;

      this.currentState.isExecuting = false;
      this.executions.set(executionId, execution);
      Telemetry.logBakeEnd({ id: execution.id, recipeId: execution.recipeId, success: execution.success, executionTime: execution.executionTime, error: execution.error });
    }

    return execution;
  }

  /**
   * Get the current execution state
   */
  getCurrentState(): RecipeState | null {
    return this.currentState;
  }

  /**
   * Get execution by ID
   */
  getExecution(id: string): RecipeExecution | undefined {
    return this.executions.get(id);
  }

  /**
   * Clear execution history
   */
  clearExecutions(): void {
    this.executions.clear();
  }

  /**
   * Validate a recipe before execution
   */
  validateRecipe(recipe: Recipe): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!recipe.name.trim()) {
      errors.push('Recipe name is required');
    }

    if (recipe.operations.length === 0) {
      errors.push('Recipe must contain at least one operation');
    }

    // Check for duplicate operation IDs
    const operationIds = recipe.operations.map(op => op.id);
    const duplicateIds = operationIds.filter((id, index) => operationIds.indexOf(id) !== index);
    if (duplicateIds.length > 0) {
      errors.push(`Duplicate operation IDs found: ${duplicateIds.join(', ')}`);
    }

    // Validate each operation
    recipe.operations.forEach((operation, index) => {
      if (!operation.tool) {
        errors.push(`Operation ${index + 1} is missing tool reference`);
        return;
      }

      // Check required inputs
      const requiredInputs = operation.tool.inputs.filter(input => input.required && input.name !== 'text');
      requiredInputs.forEach(input => {
        if (operation.inputs[input.name] === undefined || operation.inputs[input.name] === '') {
          errors.push(`Operation ${index + 1} (${operation.tool.name}) is missing required input: ${input.label}`);
        }
      });
    });

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Create a new empty recipe
   */
  createEmptyRecipe(): Recipe {
    return {
      id: `recipe_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
      name: 'New Recipe',
      description: '',
      operations: [],
      metadata: {
        created: new Date().toISOString(),
        modified: new Date().toISOString(),
        version: appVersion
      }
    };
  }

  /**
   * Add operation to recipe
   */
  addOperationToRecipe(recipe: Recipe, tool: Tool, position?: number, initialInputs?: Record<string, unknown>): RecipeOperation {
    const operation: RecipeOperation = {
      id: `op_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
      toolId: tool.id,
      tool,
      inputs: { ...this.getDefaultInputs(tool), ...initialInputs },
      enabled: true,
      breakpoint: false,
      position: position ?? recipe.operations.length
    };

    if (position !== undefined && position < recipe.operations.length) {
      recipe.operations.splice(position, 0, operation);
      // Update positions of subsequent operations
      for (let i = position + 1; i < recipe.operations.length; i++) {
        recipe.operations[i].position = i;
      }
    } else {
      recipe.operations.push(operation);
    }

    recipe.metadata.modified = new Date().toISOString();
    return operation;
  }

  /**
   * Remove operation from recipe
   */
  removeOperationFromRecipe(recipe: Recipe, operationId: string): boolean {
    const index = recipe.operations.findIndex(op => op.id === operationId);
    if (index === -1) return false;

    recipe.operations.splice(index, 1);

    // Update positions of subsequent operations
    for (let i = index; i < recipe.operations.length; i++) {
      recipe.operations[i].position = i;
    }

    recipe.metadata.modified = new Date().toISOString();
    return true;
  }

  /**
   * Move operation in recipe
   */
  moveOperation(recipe: Recipe, operationId: string, newPosition: number): boolean {
    const currentIndex = recipe.operations.findIndex(op => op.id === operationId);
    if (currentIndex === -1) return false;

    const operation = recipe.operations[currentIndex];
    recipe.operations.splice(currentIndex, 1);
    recipe.operations.splice(newPosition, 0, operation);

    // Update all positions
    recipe.operations.forEach((op, index) => {
      op.position = index;
    });

    recipe.metadata.modified = new Date().toISOString();
    return true;
  }

  /**
   * Get default inputs for a tool
   */
  private getDefaultInputs(tool: Tool): Record<string, unknown> {
    const inputs: Record<string, unknown> = {};
    tool.inputs.forEach(input => {
      inputs[input.name] = input.defaultValue ?? '';
    });
    return inputs;
  }

  /**
   * Export recipe to JSON
   */
  exportRecipe(recipe: Recipe): string {
    return JSON.stringify(recipe, null, 2);
  }

  /**
   * Import recipe from JSON
   */
  importRecipe(jsonString: string): Recipe {
    try {
      const imported = JSON.parse(jsonString);

      // Validate imported recipe structure
      if (!imported.id || !imported.name || !Array.isArray(imported.operations)) {
        throw new Error('Invalid recipe format');
      }

      // Rehydrate tool references from registry
      return this.rehydrateRecipe(imported as Recipe);
    } catch (error) {
      throw new Error(`Failed to import recipe: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Serialize recipe to a URL-safe string for sharing
   * Format: Compact JSON → Base64 → URL-safe encoding
   */
  serializeToUrl(recipe: Recipe, input?: string): string {
    const compact = {
      n: recipe.name,
      d: recipe.description || undefined,
      o: recipe.operations.map(op => ({
        t: op.toolId,
        i: op.inputs,
        e: op.enabled === false ? false : undefined,
      })),
      i: input || undefined, // Include input if provided
    };

    // Remove undefined values and minify
    const json = JSON.stringify(compact, (_, v) => v === undefined ? undefined : v);

    // Base64 encode (URL-safe variant) — using TextEncoder instead of deprecated unescape()
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const base64 = btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    return base64;
  }

  /**
   * Deserialize recipe from URL-safe string
   */
  deserializeFromUrl(encoded: string): { recipe: Recipe; input?: string } | null {
    try {
      // Restore Base64 padding and decode
      let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
      while (base64.length % 4) base64 += '=';

      // Decode Base64 to bytes and then to UTF-8 — using TextDecoder instead of deprecated escape()
      const binaryStr = atob(base64);
      const bytesArr = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) bytesArr[i] = binaryStr.charCodeAt(i);
      const json = new TextDecoder().decode(bytesArr);
      const compact = JSON.parse(json);

      if (!compact.n || !Array.isArray(compact.o)) {
        return null;
      }

      const recipe: Recipe = {
        id: `recipe_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
        name: compact.n,
        description: compact.d,
        operations: compact.o.map((op: { t: string; i: Record<string, unknown>; e?: boolean }, index: number) => {
          const tool = this.findToolById(op.t);
          if (!tool) {
            throw new Error(`Unknown tool: ${op.t}`);
          }
          return {
            id: `op_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 7)}`,
            toolId: op.t,
            tool,
            inputs: op.i || {},
            enabled: op.e !== false,
            breakpoint: false,
            position: index,
          };
        }),
        metadata: {
          created: new Date().toISOString(),
          modified: new Date().toISOString(),
          version: appVersion,
        },
      };

      return { recipe, input: compact.i };
    } catch {
      // Failed to deserialize recipe from URL
      return null;
    }
  }

  /**
   * Rehydrate a recipe loaded from localStorage/JSON.
   * Restores live tool references (including execute function) from the registry
   * since functions are lost during JSON serialization.
   * Returns the rehydrated recipe, or null if any tool could not be found.
   */
  rehydrateRecipe(recipe: Recipe): Recipe {
    const rehydratedOps = recipe.operations.map(op => {
      const liveTool = this.findToolById(op.toolId);
      if (liveTool) {
        return { ...op, tool: liveTool };
      }
      // If tool not found, keep original (will fail on execute but won't crash on display)
      return op;
    });

    return {
      ...recipe,
      operations: rehydratedOps,
    };
  }

  /**
   * Find tool by ID from registry
   */
  private findToolById(toolId: string): Tool | undefined {
    return getToolById(toolId);
  }

  /**
   * Generate a shareable URL for the current recipe
   */
  generateShareUrl(recipe: Recipe, input?: string): string {
    const encoded = this.serializeToUrl(recipe, input);
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    return `${baseUrl}/recipes?r=${encoded}`;
  }
}

export default RecipeEngine;