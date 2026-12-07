> Reliability update: see `security.md`, `recipes.md` and `implementation-plan.md` for the current execution/privacy contracts. The registry is authoritative for tool counts.

# KeySec Developer Guide

> **Developer Workflow, Contribution Guide & API Standards**  
> **Framework:** Next.js 16 (Turbopack) | **TypeScript:** 5.0+ (Strict) | **Tailwind CSS:** 4.0

---

## 1. Quick Start & Development Setup

### 1.1 Prerequisites
- Node.js 24
- npm 10.x or higher

### 1.2 Setup Commands
```bash
# Clone the repository
git clone https://github.com/cypher-21/keysec.git
cd keysec

# Install dependencies
npm ci

# Start local development server with Turbopack
npm run dev

# Run comprehensive verification (TypeScript + ESLint + regression tests + Next.js build)
npm run check
```

The application will be accessible at `http://localhost:3000`.

---

## 2. Core Tool Anatomy

Every tool in KeySec implements the `Tool` interface defined in `src/core/types.ts`:

```typescript
export interface Tool {
  id: string;                                   // Unique URL slug (kebab-case: e.g. "base64-encode")
  name: string;                                 // Human-readable display name
  description: string;                          // Concise explanation of function
  category: string;                             // Matches category ID (e.g. "hash", "cipher")
  inputs: ToolInput[];                          // Array of input field schemas
  execute: (inputs: Record<string, unknown>) => Promise<ToolResult>; // Pure execution function
  keywords: string[];                           // Search keywords for NLP & command palette
  
  primaryInput?: string;                       // Explicit recipe input field
  inputKind?: 'text' | 'bytes';              // Explicit pipeline type
  execution?: 'worker' | 'main';             // Main only for DOM dependencies

  // Optional parameters
  example?: string;                             // Pre-filled sample input
  customComponent?: string;                     // ID of full-page custom UI ('jwt-interactive', etc.)
  heavy?: boolean;                              // If true, debounces & runs asynchronously
  informational?: boolean;                      // If true, permanently excluded from recipe pipelines
  recipeCompatible?: boolean;                   // Explicit override for pipeline compatibility
  featured?: boolean;                           // Highlights tool on homepage
  autoDetect?: (text: string) => boolean;       // Heuristic check used by Magic Detection
}
```

### 2.1 The `ToolInput` Specification
```typescript
export interface ToolInput {
  name: string;                                 // Key used in the inputs object passed to execute()
  type: 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'file' | 'color';
  label: string;                                // User-facing label
  placeholder?: string;                         // Placeholder string
  defaultValue?: string | number | boolean;     // Initial value
  required?: boolean;                           // Enforce non-empty constraint
  options?: { label: string; value: string }[]; // For type: 'select'
  min?: number;                                 // For type: 'number'
  max?: number;                                 // For type: 'number'
  step?: number;                                // For type: 'number'
  accept?: string;                              // For type: 'file' (e.g. ".pem,.crt")
}
```

### 2.2 The `ToolResult` Specification
```typescript
export interface ToolResult {
  success: boolean;
  output?: string | Uint8Array;                              // Primary text/data output
  error?: string;                               // Descriptive error message if success is false
  metadata?: Record<string, unknown>;           // Structured payload for visual dashboards & metrics
}
```

---

## 3. Essential Helper Functions

Never access raw `unknown` inputs without safe coercion. KeySec provides validated coercion utilities in `src/core/helpers.ts`:

| Helper | Type Signature | Usage |
|---|---|---|
| `S(val, fallback = '')` | `(unknown, string?) => string` | Returns a string unchanged, or the fallback for non-strings |
| `N(val, fallback = 0)` | `(unknown, number?) => number` | Safely coerces input to valid finite number |
| `B(val, fallback = false)` | `(unknown, boolean?) => boolean` | Safely coerces input to boolean |
| `wrapTool(fn, options)` | `(() => Promise<string \| ToolResult>) => Promise<ToolResult>` | Wraps tool execution with standardized error handling and an asynchronous deadline (CPU cancellation is enforced by the worker runner) |

### Example using `wrapTool`:
```typescript
import { S, wrapTool } from '@/core/helpers';

execute: async (inputs) => wrapTool(async () => {
  const text = S(inputs.text);
  if (!text) throw new Error('Input text is required');
  
  const processed = performTransformation(text);
  return processed; // string is automatically converted to { success: true, output: processed }
}, { label: 'My Tool' })
```

---

## 4. How to Add a New Tool

### 4.1 Adding a Tool to an Existing Toolkit
Example: Adding `rot47` to `src/toolkits/cipher/`

**Step 1: Define the tool in `src/toolkits/cipher/tools.ts`**
```typescript
import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';
import { rot47Transform } from './utils';

export const cipherTools: Tool[] = [
  // ... existing tools ...
  {
    primaryInput: 'text',
    inputKind: 'text',
    execution: 'worker',
    id: 'rot47',
    name: 'ROT47 Cipher',
    description: 'Rotate ASCII characters by 47 positions (covers ASCII 33 to 126)',
    category: 'cipher',
    inputs: [
      {
        name: 'text',
        type: 'textarea',
        label: 'Input Text',
        placeholder: 'Enter text to encode/decode...',
        required: true,
      },
    ],
    execute: async (inputs) => wrapTool(async () => {
      const text = S(inputs.text);
      if (!text) throw new Error('Input text cannot be empty');
      return rot47Transform(text);
    }, { label: 'ROT47' }),
    keywords: ['rot47', 'rot', 'cipher', 'obfuscation', 'ascii'],
    example: 'The Quick Brown Fox Jumps Over The Lazy Dog',
  },
];
```

**Step 2: Add utility logic in `src/toolkits/cipher/utils.ts` (if needed)**
```typescript
export function rot47Transform(text: string): string {
  const result: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 33 && code <= 126) {
      result.push(String.fromCharCode(33 + ((code - 33 + 47) % 94)));
    } else {
      result.push(text[i]);
    }
  }
  return result.join('');
}
```

**Step 3: Verification**
Because `src/toolkits/cipher/index.ts` re-exports `cipherTools` and `src/core/registry.ts` imports the category, your tool is **automatically registered**. No further files need editing.
Run `npm run check` to verify build and static generation.

---

### 4.2 Adding a Visual Dashboard to a Tool
If your tool produces rich tabular data, charts, or visual metrics:

1. In your `execute()` function, return a structured `metadata` object:
   ```typescript
   return {
     success: true,
     output: plainTextSummary,
     metadata: {
       myDashboardData: {
         items: [...],
         score: 95,
       }
     }
   };
   ```
2. Build your visual component in `src/toolkits/<category>/my-tool-dashboard.tsx`.
3. In `src/components/tool-executor.tsx`:
   - Add your metadata key to the visual toggle condition.
   - Render `<MyToolDashboard data={outputMetadata.myDashboardData} />` when visual mode is selected.

---

### 4.3 Creating a New Category Toolkit

To create a brand new category (e.g., `cloud`):

1. Create directory `src/toolkits/cloud/`.
2. Create standard files:
   - `utils.ts`: Algorithms and domain logic.
   - `tools.ts`: Array of `Tool` definitions (`cloudTools`).
   - `category.ts`: Category descriptor:
     ```typescript
     import { Category } from '@/core/types';
     import { cloudTools } from './tools';

     export const cloudCategory: Category = {
       id: 'cloud',
       name: 'Cloud Security',
       description: 'AWS, GCP, and Azure policy and token tools',
       icon: 'Cloud', // Lucide icon name
       tools: cloudTools,
     };
     ```
   - `index.ts`: Re-export category, tools, and utils:
     ```typescript
     export { cloudTools } from './tools';
     export { cloudCategory } from './category';
     export * from './utils';
     ```
3. Register the category in `src/core/registry.ts`:
   - Import `cloudCategory` from `@/toolkits/cloud`.
   - Append to the `categories` array.
4. Bind category icon and colors in `src/lib/category-ui.ts`.

---

## 5. Recipe Compatibility Guidelines

When authoring tools, ensure they participate smoothly in Recipe pipelines:

- **String-in / String-out:** The primary input must be named `text` and have type `text` or `textarea`.
- **Statelessness:** The tool execution must not depend on external DOM state, localStorage, or user interaction prompts.
- **Handling Empty Strings:** Tools should either safely pass through empty input or throw a descriptive error handled gracefully by `wrapTool`.
- **Exclusion Rules:** If your tool requires a file upload, interactive user canvas, or external network context, add `recipeCompatible: false` or `informational: true` to the tool definition.

---

## 6. Code Style & Quality Checklist

Before submitting code changes:
- [ ] Run `npm run check` (validates TypeScript, runs ESLint, runs `next build`).
- [ ] Never introduce external network calls (`fetch` to remote URLs). KeySec is strictly offline/client-side.
- [ ] Ensure any newly added cryptographic dependencies are tree-shakeable and run in WebAssembly or browser JS.
- [ ] Ensure all inputs are sanitized with `S()`, `N()`, or `B()`.
- [ ] Use Tailwind CSS 4 utility classes for styling. Avoid inline styles or hardcoded RGB/HEX values.
- [ ] Ensure tool IDs are lowercase kebab-case and unique across all 20 registered toolkits (324 tools total).

## Shared runtime and privacy contract

UI and recipe execution must call `executeTool` from `src/core/execution.ts`; do not call a tool directly in a new runner. This validates input, adapts explicitly declared buffer files, and terminates worker jobs on timeout or cancellation. Native File objects remain intact for DOM image tools. Declare `fileMode: buffer` only for legacy consumers expecting `{ name, size, type, data }`.

The primary input and all text fields are private by default. Mark secrets `sensitive: true`; use `shareable: true` only for non-secret text configuration. Use `publicInputs` for persistence and sharing rather than serializing runtime state. Keep output portable and place visual data in metadata. Explicit result downloads can contain sensitive output.

Add independent known-answer vectors, malformed input cases and shared-runner regressions for standards-based tools. Round-trip tests alone cannot prove interoperability. Run `npm run check`; test files are also type-checked.
