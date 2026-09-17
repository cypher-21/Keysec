# KeySec Recipe Engine & Pipeline Guide

> **Architecture, Compatibility Rules, and Integration Guide for Multi-Step Data Pipelines**  
> **Route:** `/recipes` | **Core Engine:** `src/core/recipe/`

---

## 1. Overview of Recipes

Recipes in KeySec allow users to compose multiple individual tools into sequential data transformation pipelines. For example:

```
[Raw Payload] ──> Base64 Decode ──> Gzip Decompress ──> SHA-256 Hash ──> Output
```

Each operation consumes the textual output of the previous step as its primary input, applies its transformation (configured with customizable parameters), and passes the result downstream.

### Key Capabilities
- **Sequential Chaining:** Chain an arbitrary number of operations.
- **Per-Step Parameter Controls:** Configure individual settings (e.g., delimiters, secret keys, iterations) on each pipeline node.
- **Step-by-Step Timing & Status:** Live status indicators, individual step execution durations, and granular error isolation.
- **One-Click Presets:** UI-level preset support in the Recipe Builder (see `src/components/recipe-builder.tsx`; there is no `src/core/recipe/samples.ts` in the current tree).
- **Shareable Recipes:** Entire pipelines can be serialized into URL hashes or JSON configurations for team sharing.

---

## 2. Recipe Engine Architecture

The Recipe Engine is implemented in `src/core/recipe/engine.ts`:

```mermaid
sequenceDiagram
    participant UI as RecipeBuilder UI
    participant Engine as RecipeEngine
    participant Reg as ToolRegistry
    participant Tool as Tool.execute()

    UI->>Engine: executeRecipe(recipe, initialInput)
    loop For each Operation in recipe.operations
        Engine->>Reg: getToolById(op.toolId)
        Reg-->>Engine: Tool definition
        Engine->>Tool: execute({ ...op.inputs, text: currentData })
        alt Execution Succeeded
            Tool-->>Engine: { success: true, output: nextData }
            Engine->>Engine: currentData = nextData
        else Execution Failed
            Tool-->>Engine: { success: false, error: "..." }
            Engine-->>UI: Halt with Step Index & Error
        end
    end
    Engine-->>UI: RecipeResult (Final output, per-step metrics)
```

### 2.1 The Data Flow Contract
- **Text-In / Text-Out:** The pipeline contract specifies that the output of Operation $N$ is mapped directly to the primary `text` (or `textarea`) parameter of Operation $N+1$.
- **Parameter Merging:** Any additional parameters defined on the operation (e.g., cipher key, shift amount, hashing rounds) are passed alongside the piped text input.

---

## 3. Centralized Compatibility System

Not every tool can participate in an automated pipeline. For instance, tools that require interactive canvas drawing, binary file drag-and-drop, or custom 3-pane UIs cannot execute headlessly.

Compatibility is governed by `src/core/recipe/compatibility.ts`:

```typescript
import {
  isToolRecipeCompatible,        // Validates a single tool
  getRecipeCompatibleTools,      // Filters an array of tools
  getRecipeCompatibleCategories, // Filters categories, omitting empty ones
} from '@/core/recipe';
```

### 3.1 Priority-Ordered Decision Tree

When evaluating whether a tool is allowed in the recipe builder:

| Priority | Check | Evaluation | Result |
|---|---|---|---|
| **1** | `tool.informational === true` | Tool is purely a reference guide or cheatsheet (e.g. SQLi Cheatsheet) | **Excluded** |
| **2** | `tool.recipeCompatible === false` | Tool explicitly declares incompatibility | **Excluded** |
| **3** | `tool.recipeCompatible === true` | Explicit opt-in override | **Included** |
| **4** | Excluded Category | Belongs to `generators`, `color`, `math`, `security`, `forensics`, or `image` (see `EXCLUDED_CATEGORIES` in `compatibility.ts`) | **Excluded** |
| **5** | File Input Present | Tool has any input of `type: 'file'` | **Excluded** |
| **6** | Custom Route Component | Tool declares `tool.customComponent` (`jwt-interactive`, `hex-editor`) | **Excluded** |
| **7** | Default Fallback | Tool transforms text input into text output | **Included** |

---

## 4. Authoring Recipe-Compatible Tools

If you are developing a new tool and want it to work seamlessly inside recipes:

### 4.1 Requirements Checklist
1. **Primary Input Naming:** Name your primary input field `text`:
   ```typescript
   inputs: [
     {
       name: 'text',
       type: 'textarea',
       label: 'Input Text',
       required: true,
     },
     // Optional secondary parameters:
     {
       name: 'shift',
       type: 'number',
       label: 'Shift Amount',
       defaultValue: 3,
     }
   ]
   ```
2. **Stateless String Output:** Ensure `execute()` returns a plain string inside `ToolResult.output`.
3. **No Heavy Browser DOM Dependencies:** Do not query DOM elements or trigger file download popups inside `execute()`.

### 4.2 Overriding Category Exclusions
If your tool resides in an excluded category (e.g., `forensics`), but performs a pure string transformation (e.g., stripping non-printable characters), explicitly set:
```typescript
{
  id: 'strip-non-printable',
  category: 'forensics',
  recipeCompatible: true, // Forces inclusion in Recipe Builder
  // ...
}
```

---

## 5. Built-in Recipe Samples

There is currently no `src/core/recipe/samples.ts` file in the repository. Recipe presets, if any, live in the UI layer (`src/components/recipe-builder.tsx` and `src/app/recipes/page.tsx`). If you add canonical samples, register them there and document the exact recipe IDs here. Example pipeline shapes that only use verified registered tools:

1. **Base64 Decode + Format JSON:** `base64-decode` → JSON formatter/parser tool.
2. **Multi-stage decoding:** `base64-decode` → ROT/caesar transform → `url-decode`.
3. **Hash chain:** compute SHA-256 (or MD5/SHA-1) over the piped output in a single pass.

---

## 6. CyberChef Comparison & Future Roadmap

| Recipe Feature | CyberChef | KeySec (Current) | Roadmap Target |
|---|---|---|---|
| Linear Pipeline | Yes | **Yes** | Fully supported |
| Auto-Bake (Live Updates) | Yes | **Yes** | Debounced auto-execution |
| Step Timing & Profiling | Yes | **Yes** | Granular millisecond metrics |
| Export / Share Link | Yes | **Yes** | Base64 URL state |
| Flow Control (Fork / Merge) | Yes | Missing | Planned (P2) |
| Conditional Branches (If/Else)| Yes | Missing | Planned (P2) |
| Registers / Variables | Yes | Missing | Planned (P2) |
| CyberChef Recipe Import | N/A | Missing | Planned (P2) |
