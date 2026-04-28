# Keyora Developer Guide For Recipe Builder

## Table of Contents

- [Recipe System (Pipeline Builder)](#recipe-system-pipeline-builder)
  - [Overview](#overview)
  - [How Pipeline Compatibility Works](#how-pipeline-compatibility-works)
  - [Adding a New Pipeline-Compatible Tool](#adding-a-new-pipeline-compatible-tool)
  - [Excluding a Tool from Pipelines](#excluding-a-tool-from-pipelines)
  - [Category-Level Exclusions](#category-level-exclusions)
  - [Data Flow Contract](#data-flow-contract)
  - [Architecture Reference](#architecture-reference)
- [Tool Definitions](#tool-definitions)
  - [Tool Interface](#tool-interface)
  - [Key Flags](#key-flags)

---

## Recipe System (Pipeline Builder)

### Overview

Recipes allow users to chain multiple tools into multi-step data transformation workflows. For example:

```
Input Text → Base64 Encode → MD5 Hash → Hex Encode → Output
```

The pipeline passes the **output** of each operation as the `text` input of the next. This means only tools that conform to a **text-in → text-out** contract can participate in recipes.

### How Pipeline Compatibility Works

Recipe compatibility is determined by the **centralized system** in:

```
src/core/recipe/compatibility.ts
```

This module evaluates each tool through a priority-ordered decision tree:

| Priority | Check | Result |
|----------|-------|--------|
| 1 | `informational: true` | Always excluded |
| 2 | `recipeCompatible: false` | Always excluded |
| 3 | `recipeCompatible: true` | Always included (overrides category) |
| 4 | Category in excluded list | Excluded unless explicitly opted in |
| 5 | Has `file`-type input | Excluded (file inputs can't receive piped text) |
| 6 | Has `customComponent` | Excluded (custom UI can't run headlessly) |
| 7 | Default | Included |

**Key Functions:**

```typescript
import {
  isToolRecipeCompatible,       // Check a single tool
  getRecipeCompatibleTools,     // Filter a tool array
  getRecipeCompatibleCategories // Filter categories + remove empty ones
} from '@/core/recipe';
```

### Adding a New Pipeline-Compatible Tool

If your new tool **transforms text input into text output**, it will be included automatically — no extra flags needed. The centralized system includes tools by default unless they match an exclusion rule.

**Checklist for pipeline-compatible tools:**

1. Tool has a `text`/`textarea` input (not `file`)
2. Tool's `execute()` returns a string result (not an image, custom object, etc.)
3. Tool does NOT use a `customComponent`
4. Tool's category is NOT in the excluded list (`security`, `forensics`, `image`, `security-analysis`)
5. Tool is NOT marked `informational: true`

**Example — a pipeline-compatible tool:**

```typescript
{
  id: 'rot13',
  name: 'ROT13',
  description: 'Apply ROT13 substitution cipher',
  category: 'cipher',
  keywords: ['rot13', 'cipher', 'substitute'],
  // recipeCompatible: true is optional — auto-detected as compatible
  inputs: [
    { name: 'text', type: 'textarea', label: 'Input Text', required: true }
  ],
  execute: async (inputs) => wrapTool(() => {
    return S(inputs.text).replace(/[a-zA-Z]/g, c => {
      const base = c <= 'Z' ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
    });
  }, { label: 'ROT13' }),
}
```

**To force-include a tool in an excluded category:**

```typescript
{
  id: 'my-forensics-transform',
  category: 'forensics',
  recipeCompatible: true,  // Overrides category exclusion
  // ...
}
```

### Excluding a Tool from Pipelines

Set `recipeCompatible: false` on the tool definition:

```typescript
{
  id: 'password-generator',
  name: 'Password Generator',
  category: 'generators',
  recipeCompatible: false,  // Generators don't transform piped input
  // ...
}
```

**When to exclude:**

| Scenario | Example | Reason |
|----------|---------|--------|
| Tool generates from params | Password Generator, UUID Generator | No meaningful text input to pipe |
| Tool validates/analyzes | JSON Validator, Password Strength | Output is analysis, not transformed data |
| Tool requires structured input | RSA Key operations, TOTP | Needs specific formats, not arbitrary text |
| Tool produces non-text output | QR Code, Barcode | Image output can't be piped to next tool |
| Tool is a reference/cheatsheet | SQLi Cheatsheet, Reverse Shell | Informational content, not a transform |

### Category-Level Exclusions

The following categories are **excluded by default** (defined in `compatibility.ts`):

```typescript
const EXCLUDED_CATEGORIES = new Set([
  'security',           // Payload generators, cheatsheets
  'security-analysis',  // Log analysis, YARA rules
  'forensics',          // File analysis, metadata extraction
  'image',              // File-based image processing
]);
```

**To add a new excluded category**, update the `EXCLUDED_CATEGORIES` set in `src/core/recipe/compatibility.ts`.

**To include a specific tool from an excluded category**, set `recipeCompatible: true` on that tool.

### Data Flow Contract

Tools in a recipe pipeline must follow this contract:

```
+----------+    text    +----------+    text    +----------+
|  Input   | ---------> |  Tool A  | ---------> |  Tool B  | ---> Output
|  (text)  |            |          |            |          |
+----------+            +----------+            +----------+
```

**Rules:**

1. **Input**: The pipeline engine passes the previous tool's output as `inputs.text`
2. **Output**: The tool's `execute()` must return a string (via `wrapTool`)
3. **Side-effect free**: Tools should not depend on external state between runs
4. **Error handling**: Use `wrapTool()` — it catches errors and wraps them consistently
5. **Non-text outputs**: If your tool returns `{ output: string, metadata: { isImage: true } }`, it cannot be piped

### Architecture Reference

```
src/core/recipe/
  index.ts           # Public API exports
  compatibility.ts   # Centralized filtering logic (single source of truth)
  engine.ts          # Recipe execution engine

src/components/
  recipe-builder.tsx  # UI component (uses getRecipeCompatibleCategories)

src/toolkits/
  encoding/tools.ts   # Each tool has optional recipeCompatible flag
  hash/tools.ts
  cipher/tools.ts
  security/tools.ts   # Entire category excluded by default
  ...
```

**Flow:**

1. `recipe-builder.tsx` calls `getRecipeCompatibleCategories(allCategories)`
2. `compatibility.ts` evaluates each tool via `isToolRecipeCompatible()`
3. Only qualifying tools appear in the recipe sidebar
4. `engine.ts` executes the pipeline, passing `output -> text` between steps

---

## Tool Definitions

### Tool Interface

Every tool in Keyora implements the `Tool` interface defined in `src/core/types.ts`:

```typescript
interface Tool {
  id: string;                    // Unique identifier (used in URLs)
  name: string;                  // Display name
  description: string;           // Short description
  category: string;              // Category ID (must match a registered category)
  keywords: string[];            // Search keywords
  inputs: ToolInput[];           // Input field definitions
  execute: (inputs) => Promise<ToolResult>;  // Execution function

  // Optional flags
  recipeCompatible?: boolean;    // Pipeline compatibility (see above)
  informational?: boolean;       // If true, tool is display-only (no transformation)
  heavy?: boolean;               // If true, tool uses async/crypto operations
  customComponent?: string;      // Custom React component name
  example?: string;              // Example usage text
}
```

### Key Flags

| Flag | Default | Effect |
|------|---------|--------|
| `recipeCompatible` | `undefined` (auto-detected) | Explicitly opt-in (`true`) or opt-out (`false`) of recipe pipelines |
| `informational` | `false` | Mark as informational (excluded from recipes, may show differently in UI) |
| `heavy` | `false` | Hint that the tool performs expensive operations (affects UI loading) |
| `customComponent` | `undefined` | Use a custom React component instead of the default executor UI |

---

## Quick Reference

### "I want to add a new tool that works in recipes"

1. Define tool in the appropriate `src/toolkits/<category>/tools.ts`
2. Ensure it has a `text` or `textarea` input
3. Ensure `execute()` returns a string
4. That's it — auto-detected as compatible

### "I want to add a tool that should NOT be in recipes"

1. Define the tool normally
2. Add `recipeCompatible: false` to the tool definition

### "I want to exclude an entire category from recipes"

1. Edit `src/core/recipe/compatibility.ts`
2. Add the category ID to `EXCLUDED_CATEGORIES`

### "I want to include a specific tool from an excluded category"

1. Add `recipeCompatible: true` to that specific tool definition
