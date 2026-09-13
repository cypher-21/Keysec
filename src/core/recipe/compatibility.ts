/**
 * Recipe Compatibility System
 * 
 * Centralized logic for determining which tools can participate in recipe pipelines.
 * This module provides a single source of truth — instead of relying solely on per-tool
 * flags scattered across dozens of toolkit files, it combines:
 * 
 *   1. Explicit per-tool flags (`recipeCompatible`, `informational`)
 *   2. Category-level exclusions (entire categories that don't fit pipelines)
 *   3. Auto-detection heuristics (file inputs, custom components, generators)
 * 
 * ## How It Works
 * 
 * A tool is included in recipes if ALL of the following are true:
 *   - It is NOT marked `informational: true`
 *   - It is NOT marked `recipeCompatible: false`
 *   - Its category is not in the excluded list
 *   - It does not have `file`-type inputs (incompatible with text pipelines)
 *   - It does not use a custom component (custom UI can't be embedded in pipelines)
 * 
 * A tool that is explicitly marked `recipeCompatible: true` ALWAYS passes,
 * even if its category would otherwise be excluded (override).
 * 
 * @see DEVELOPER_GUIDE.md → "Recipe System" section for full documentation
 */

import { Tool, Category } from '@/core/types';

/**
 * Categories whose tools are excluded from recipes by default.
 * Individual tools within these categories can still opt in via `recipeCompatible: true`.
 */
const EXCLUDED_CATEGORIES: ReadonlySet<string> = new Set([
    'generators',         // Standalone data producers — not pipeline transformers
    'color',              // Graphical color pickers — not text stream transformers
    'math',               // Multi-number calculators & formulas — not text pipelines
    'security',           // Payload generators, cheatsheets — not data transformers
    'security-analysis',  // Log analysis, YARA rules — analysis, not transformation
    'forensics',          // File analysis, metadata extraction — not text pipelines
    'image',              // File-based image tools — incompatible with text pipelines
]);

/**
 * Determine if a single tool is compatible with recipe pipelines.
 * 
 * Priority order:
 *   1. `informational: true`  →  always excluded
 *   2. `recipeCompatible: false`  →  always excluded
 *   3. `recipeCompatible: true`  →  always included (overrides category exclusion)
 *   4. Category exclusion  →  excluded unless explicitly opted in
 *   5. Has file inputs  →  excluded (file inputs can't receive piped text)
 *   6. Has custom component  →  excluded (custom UI can't run in pipeline)
 *   7. Otherwise  →  included
 */
export function isToolRecipeCompatible(tool: Tool): boolean {
    // 1. Informational tools are never pipeline-compatible
    if (tool.informational === true) return false;

    // 2. Explicitly excluded
    if (tool.recipeCompatible === false) return false;

    // 3. Explicitly included — overrides all heuristics
    if (tool.recipeCompatible === true) return true;

    // 4. Category-level exclusion
    if (EXCLUDED_CATEGORIES.has(tool.category)) return false;

    // 5. File inputs are incompatible with text-based pipelines
    if (tool.inputs.some(input => input.type === 'file')) return false;

    // 6. Custom components have specialized UIs that can't run headlessly
    if (tool.customComponent) return false;

    // 7. Default: tool is compatible
    return true;
}

/**
 * Filter a list of tools to only those compatible with recipe pipelines.
 */
export function getRecipeCompatibleTools(tools: Tool[]): Tool[] {
    return tools.filter(isToolRecipeCompatible);
}

/**
 * Filter categories to only include recipe-compatible tools,
 * and remove categories that end up empty.
 */
export function getRecipeCompatibleCategories(categories: Category[]): Category[] {
    return categories
        .map(cat => ({
            ...cat,
            tools: cat.tools.filter(isToolRecipeCompatible),
        }))
        .filter(cat => cat.tools.length > 0);
}
