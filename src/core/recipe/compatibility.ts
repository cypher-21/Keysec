/** Recipe compatibility requires a declared primary input and an executable, non-file tool. */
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
    'forensics',          // File analysis, metadata extraction — not text pipelines
    'image',              // File-based image tools — incompatible with text pipelines
]);

export function isToolRecipeCompatible(tool: Tool): boolean {
    if (tool.informational || tool.recipeCompatible === false || tool.customComponent) return false;
    if (!tool.primaryInput || !tool.inputs.some(input => input.name === tool.primaryInput)) return false;
    if (tool.inputs.some(input => input.type === 'file')) return false;
    return tool.recipeCompatible === true || !EXCLUDED_CATEGORIES.has(tool.category);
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
