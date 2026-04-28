# Keyora (KeySec) — Developer's Master Guide

> **Version:** 1.9.2 | **Framework:** Next.js 16 (App Router + Turbopack) | **Language:** TypeScript 5 | **Styling:** Tailwind CSS 4

---

## 1. Project Overview

**KeySec** (package name `keysec`, branded as **Keyora**) is a **client-side cryptographic toolkit** with 280+ tools for hashing, encoding/decoding, cipher operations, security analysis, and data transformation. All processing runs in the browser — no data ever leaves the user's machine.

### Key Capabilities
- **21 toolkit categories** (hash, encoding, cipher, JWT, networking, etc.)
- **Recipe Builder** — chain multiple tools into reusable pipelines
- **Magic Detection** — auto-detect input format (Base64, Hex, Morse, JWT, etc.)
- **Smart Suggestions** — context-aware tool recommendations
- **NLP Search** — natural language query parsing ("decode base64 then encrypt")
- **PWA** — installable, offline-capable
- **SEO** — per-tool metadata, structured data, sitemap

---

## 2. Build & Health Status

| Check | Status |
|-------|--------|
| `next build` | ✅ Pass (298 static pages) |
| TypeScript | ✅ Pass (strict mode) |
| Static Generation | ✅ All tool pages pre-rendered via `generateStaticParams` |

### Known Non-Blocking Notes

| Item | Location | Severity | Notes |
|------|----------|----------|-------|
| `security-analysis` toolkit is empty placeholder | `src/toolkits/security-analysis/index.ts` | Low | Exports empty `securityTools[]` array. Tools = 0. Registry still imports it but it contributes nothing. Safe — just dead weight. |
| Duplicate `RecipeOperation` type | `src/core/types.ts` + `src/core/recipe/engine.ts` | Low | Same interface defined in two places. Not a bug since they're structurally identical. |
| `version.ts` uses `assert { type: 'json' }` | `src/lib/version.ts` | Low | Works with current bundler but `assert` syntax is being deprecated in favor of `with`. |
| `parseShareableLink` receives wrong type | `src/app/page.tsx:16` | Low | Casts `searchParams` to `URLSearchParams` but it's actually a plain object. Works because the function only calls `.get()` which exists on both. |

---

## 3. Architecture Diagram

```
src/
├── app/                    # Next.js App Router (pages & layouts)
│   ├── layout.tsx          # Root layout (fonts, theme, SEO metadata)
│   ├── page.tsx            # Landing page (server component)
│   ├── home-client.tsx     # Landing page UI (client component)
│   ├── globals.css         # Global styles + Tailwind config
│   ├── robots.ts           # SEO robots.txt
│   ├── sitemap.ts          # SEO sitemap
│   ├── recipes/            # Recipe Builder page
│   │   ├── layout.tsx
│   │   └── page.tsx
│   └── tools/              # Tool pages
│       ├── layout.tsx      # Persistent sidebar + command palette
│       ├── tools-layout-context.tsx  # Sidebar state context
│       └── [id]/           # Dynamic route per tool
│           ├── page.tsx    # Server: metadata + static params
│           └── tool-page-client.tsx  # Client: renders ToolExecutor or custom component
│
├── components/             # Shared UI components
│   ├── tool-executor.tsx   # ⭐ CORE: Universal tool runner (input forms, execution, output)
│   ├── recipe-builder.tsx  # Recipe pipeline UI
│   ├── sidebar.tsx         # Category/tool navigation
│   ├── command-palette.tsx # Ctrl+K search dialog
│   ├── TopNavbar.tsx       # Top navigation bar
│   ├── help-dialog.tsx     # Help/shortcuts dialog
│   └── ui/                 # Primitive UI components (Button, Input, Select, etc.)
│
├── core/                   # ⭐ CORE: Type system, registry, search
│   ├── types.ts            # All TypeScript interfaces (Tool, Category, ToolInput, etc.)
│   ├── registry.ts         # Central tool registry — imports ALL toolkits
│   ├── helpers.ts          # Shared helpers: S(), N(), B(), wrapTool()
│   ├── data-pipeline.ts    # Hex/Base64/UTF8 byte conversion utilities
│   ├── index.ts            # Barrel export
│   ├── smart-suggestions.ts # Context-aware tool recommendations
│   ├── nlp-search.ts       # Natural language query parser
│   ├── patterns/           # CTF pattern detection
│   └── recipe/             # Recipe execution engine
│       └── engine.ts       # RecipeEngine singleton
│
├── toolkits/               # ⭐ CORE: All 21 tool categories
│   ├── hash/               # Example toolkit structure:
│   │   ├── index.ts        #   Barrel exports
│   │   ├── category.ts     #   Category metadata (id, name, icon)
│   │   ├── tools.ts        #   Tool definitions (inputs, execute fn, keywords)
│   │   └── utils.ts        #   Utility functions for this toolkit
│   ├── encoding/
│   ├── cipher/
│   ├── developer/          # Has extra files: diff-engine.ts, diff-viewer.tsx
│   ├── jwt/                # Has custom components: jwt-interactive.tsx, jwt-encode.tsx
│   ├── security/
│   ├── security-analysis/  # Empty placeholder (no tools)
│   └── ... (18 more)
│
├── hooks/                  # React hooks
│   ├── use-favorites.ts    # localStorage favorites management
│   ├── use-recent-tools.ts # Recently used tools tracking
│   ├── use-keyboard-shortcuts.ts # Global keyboard shortcut system
│   ├── use-toast.ts        # Toast notification hook
│   ├── use-url-state.ts    # URL state synchronization
│   └── use-debounced-async.ts
│
├── lib/                    # Shared utilities
│   ├── utils.ts            # cn(), copyToClipboard(), formatBytes()
│   ├── constants.ts        # TOOL_OUTPUT_SEPARATOR
│   ├── category-ui.ts      # Icon & color mappings per category
│   ├── export-utils.ts     # Shareable links, markdown export
│   ├── search-utils.ts     # Fuzzy search with Levenshtein distance
│   ├── magic-detection.ts  # Auto-detect input encoding (1200+ lines)
│   ├── telemetry.ts        # Client-side event logging (no external calls)
│   ├── parse.ts            # Data parsing utilities
│   ├── version.ts          # App version from package.json
│   └── workers/            # Web Worker infrastructure
│
├── styles/
│   └── mobile.css          # Mobile-specific styles
│
└── types/
    ├── index.ts            # Re-exports from core/types.ts
    └── shims.d.ts          # Module declarations for hash-wasm, crypto-js
```

---

## 4. How the Tool System Works

### 4.1 The `Tool` Interface (the foundation of everything)

Every tool implements this interface from `src/core/types.ts`:

```typescript
interface Tool {
  id: string;              // Unique slug: "base64-encode", "md5-hash"
  name: string;            // Display name: "Base64 Encode"
  description: string;     // Short description
  category: string;        // Must match parent category.id
  inputs: ToolInput[];     // Input field definitions
  execute: (inputs: Record<string, unknown>) => Promise<ToolResult>;
  keywords: string[];      // Search terms
  // Optional:
  example?: string;        // Example input
  customComponent?: string; // "jwt-interactive", "jwt-encode", "diff-viewer"
  heavy?: boolean;         // If true, queues re-runs instead of instant execution
  informational?: boolean; // If true, excluded from recipes
  recipeCompatible?: boolean; // If false, excluded from recipes
  featured?: boolean;
  autoDetect?: (text: string) => boolean;
}
```

### 4.2 Data Flow: User Input → Output

```
User types in input
       ↓
ToolExecutor.handleInputChange()  →  validates input  →  auto-executes
       ↓
tool.execute(inputs)  →  Promise<ToolResult>
       ↓
{ success: true, output: "result string" }  →  displayed in output panel
```

### 4.3 Custom Components

Three tools use custom React components instead of the generic `ToolExecutor`:

| `customComponent` value | Component | File |
|------------------------|-----------|------|
| `jwt-interactive` | `JWTInteractive` | `src/toolkits/jwt/jwt-interactive.tsx` |
| `jwt-encode` | `JWTEncode` | `src/toolkits/jwt/jwt-encode.tsx` |
| `diff-viewer` | `DiffViewer` | `src/toolkits/developer/diff-viewer.tsx` |

Routing is in `src/app/tools/[id]/tool-page-client.tsx` — a chain of `if/else` checks.

### 4.4 Input Types

The `ToolInput.type` field supports: `text`, `textarea`, `number`, `select`, `checkbox`, `file`, `color`.

### 4.5 Helper Functions

Always use these from `src/core/helpers.ts`:

| Helper | Purpose |
|--------|---------|
| `S(v, default)` | Safely coerce `unknown` → `string` |
| `N(v, default)` | Safely coerce `unknown` → `number` |
| `B(v, default)` | Safely coerce `unknown` → `boolean` |
| `wrapTool(fn, opts)` | Wrap execution with error handling + timeout |

---

## 5. Step-by-Step: Add a New Tool

### 5.1 Add to an Existing Toolkit

**Example: Adding a "ROT47" tool to the `cipher` toolkit.**

**Step 1:** Edit `src/toolkits/cipher/tools.ts`

```typescript
import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';

// Add to the exported array:
export const cipherTools: Tool[] = [
  // ... existing tools ...
  {
    id: 'rot47',                          // Unique slug
    name: 'ROT47',
    description: 'Apply ROT47 cipher to printable ASCII characters',
    category: 'cipher',                    // Must match category.id
    inputs: [
      {
        name: 'text',
        type: 'textarea',
        label: 'Input Text',
        placeholder: 'Enter text to encode/decode...',
        required: true,
      },
    ],
    execute: async (inputs) => wrapTool(() => {
      const text = S(inputs.text);
      if (!text) throw new Error('Input text is required');
      // ROT47 logic here
      return result;
    }),
    keywords: ['rot47', 'rotation', 'cipher', 'ascii'],
  },
];
```

**Step 2:** That's it! The tool is auto-registered because:
- `cipher/tools.ts` exports `cipherTools`
- `cipher/category.ts` creates `cipherCategory` with `tools: cipherTools`
- `cipher/index.ts` exports `cipherCategory`
- `core/registry.ts` imports `cipherCategory` and adds it to `categories[]`
- `allTools` is computed as `categories.flatMap(c => c.tools)`

**Step 3:** Run `npm run build` to verify.

### 5.2 Create a New Toolkit Category

**Step 1:** Create the directory: `src/toolkits/my-toolkit/`

**Step 2:** Create 4 files following this exact pattern:

**`utils.ts`** — Helper functions specific to this toolkit
```typescript
export function myHelper(input: string): string {
  // ...
}
```

**`tools.ts`** — Tool definitions
```typescript
import { Tool } from '@/core/types';
import { S, wrapTool } from '@/core/helpers';

export const myTools: Tool[] = [
  {
    id: 'my-tool-1',
    name: 'My Tool',
    description: 'Does something useful',
    category: 'my-toolkit',       // Must match category.id below
    inputs: [/* ... */],
    execute: async (inputs) => wrapTool(() => { /* ... */ }),
    keywords: ['my', 'tool'],
  },
];
```

**`category.ts`** — Category metadata
```typescript
import { Category } from '@/core/types';
import { myTools } from './tools';

export const myCategory: Category = {
  id: 'my-toolkit',
  name: 'My Toolkit',
  description: 'Description for sidebar and SEO',
  icon: 'Wrench',   // Lucide icon name (lowercase)
  tools: myTools,
};
```

**`index.ts`** — Barrel export
```typescript
export { myTools } from './tools';
export { myCategory } from './category';
export * from './utils';
```

**Step 3:** Register in `src/core/registry.ts`:
```typescript
import { myCategory } from '@/toolkits/my-toolkit';

export const categories: Category[] = [
  // ... existing categories ...
  myCategory,
];
```

**Step 4:** Add icon and color in `src/lib/category-ui.ts`:
```typescript
// In categoryIcons:
'my-toolkit': Wrench,

// In categoryColors:
'my-toolkit': 'bg-amber-500/10 text-amber-500',
```

**Step 5:** Run `npm run build` to verify.

### 5.3 Add a Custom Component Tool

If your tool needs a fully custom UI (not the generic input→output form):

1. Create your component in the toolkit folder (e.g., `src/toolkits/my-toolkit/my-custom.tsx`)
2. Set `customComponent: 'my-custom'` on the tool definition
3. Lazy-import and render it in `src/app/tools/[id]/tool-page-client.tsx`:

```typescript
const MyCustom = dynamic(() => import('@/toolkits/my-toolkit/my-custom').then(m => ({ default: m.MyCustom })));

// In the render chain:
} else if (selectedTool.customComponent === 'my-custom') {
    <MyCustom key={selectedTool.id} onMenuToggle={toggleSidebar} ... />
```

---

## 6. Step-by-Step: Modify an Existing Tool

1. **Find the tool:** Search by `id` in `src/toolkits/*/tools.ts`
2. **Edit the `execute` function** for logic changes
3. **Edit `inputs[]`** to add/remove/modify input fields
4. **Edit `keywords[]`** to improve searchability
5. **Test:** Run `npm run dev` and navigate to the tool

### Common Modifications

| What | Where |
|------|-------|
| Change tool logic | `execute` function in `tools.ts` |
| Add an input field | `inputs[]` array in `tools.ts` |
| Change input options | `options[]` on a `select` input |
| Change default value | `defaultValue` on the input |
| Add validation | `validation` object on the input |
| Make tool heavy (queue re-runs) | Set `heavy: true` on the tool |
| Exclude from recipes | Set `recipeCompatible: false` |
| Mark as informational | Set `informational: true` |

---

## 7. Debugging Guide

### 7.1 Build Errors

```bash
npm run build    # Full production build
npm run check    # lint + typecheck + build
```

### 7.2 Common Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| Tool doesn't appear | Not in `tools[]` array, or category not in `registry.ts` | Check the registration chain |
| "Tool Not Found" on page | Tool `id` doesn't match URL slug | Ensure `id` uses lowercase-kebab-case |
| Input not received | `inputs.text` vs `inputs.input` mismatch | Match `name` field in `inputs[]` with `execute` param access |
| `S()` returns empty string | Input value is a number, not string | Use `N()` for numbers, `B()` for booleans |
| Tool runs but output is empty | `execute` returns `{ success: true }` without `output` | Always return `output` string |
| Validation blocks execution | `validateToolInput` fails | Check `validation` rules on the input config |
| Custom component not loading | Dynamic import path wrong | Check the import path and module export name |

### 7.3 Runtime Debugging

- All tools have a **30-second timeout** (in both `ToolExecutor` and `RecipeEngine`)
- Heavy tools (`heavy: true`) queue re-runs instead of firing instantly
- Check browser console for execution errors
- The `ToolExecutor` shows execution time in the UI

---

## 8. Key Dependencies

| Package | Purpose | Used In |
|---------|---------|---------|
| `@noble/hashes` | Audited hash implementations | hash toolkit |
| `hash-wasm` | WebAssembly hash (bcrypt, argon2, etc.) | password-hashing toolkit |
| `crypto-js` | AES/DES/3DES encryption | cipher toolkit |
| `bcryptjs` | bcrypt password hashing | password-hashing toolkit |
| `@scure/bip32`, `@scure/bip39` | BIP32/BIP39 key derivation | blockchain toolkit |
| `diff` (jsdiff) | Text diffing engine | developer toolkit |
| `ajv` | JSON Schema validation | parsers/developer toolkit |
| `js-beautify` | Code formatting (JS/CSS/HTML) | developer toolkit |
| `fast-xml-parser` | XML parsing | parsers toolkit |
| `js-yaml` | YAML parsing | parsers toolkit |
| `papaparse` | CSV parsing | parsers toolkit |
| `gpt-tokenizer` | GPT token counting | AI toolkit |
| `fflate` | Gzip/Zlib compression | compression toolkit |
| `qrcode`, `jsqr`, `html5-qrcode` | QR code generation & reading | generators toolkit |
| `highlight.js` | Syntax highlighting | developer toolkit |
| `marked` | Markdown rendering | developer toolkit |
| `framer-motion` | Animations | UI components |
| `lucide-react` | Icons | UI throughout |
| `@radix-ui/*` | Accessible UI primitives | select, dialog, tabs, toast, checkbox |
| `cmdk` | Command palette | command-palette component |

---

## 9. Coding Conventions & Rules

### 9.1 Must Follow

1. **All tool IDs** must be unique, lowercase-kebab-case: `base64-encode`, `md5-hash`
2. **All `execute` functions** must return `Promise<ToolResult>` — use `wrapTool()` for safety
3. **Use `S()`, `N()`, `B()`** to coerce `unknown` inputs — never cast directly
4. **Category `id`** must match the directory name and the `category` field on tools
5. **Never make external network requests** — everything is client-side
6. **Keep `keywords[]` populated** — this powers search, command palette, and magic detection
7. **Imports use `@/` alias** — maps to `src/` via tsconfig paths

### 9.2 File Naming

- Toolkit directories: `lowercase-kebab-case` (e.g., `password-hashing`)
- TypeScript files: `lowercase-kebab-case.ts` or `.tsx`
- React components: `PascalCase` exports, `kebab-case` filenames
- Exception: `TopNavbar.tsx` uses PascalCase filename (legacy)

### 9.3 Styling

- Use Tailwind CSS utility classes
- Custom CSS variables defined in `src/app/globals.css`
- Use `cn()` from `src/lib/utils.ts` for conditional classes
- Theme colors: `primary`, `background`, `foreground`, `muted`, `card`, `border`, `destructive`

### 9.4 State Management

- **No global state library** — React hooks + context only
- Favorites/recents stored in `localStorage`
- URL state managed via `use-url-state.ts` hook
- Sidebar state via `ToolsLayoutContext`

---

## 10. Pre-Change Checklist

Before making any changes, verify:

- [ ] `npm run build` passes (exit code 0)
- [ ] Tool `id` is unique across ALL toolkits
- [ ] Category `id` matches directory name
- [ ] New toolkit registered in `src/core/registry.ts`
- [ ] New category has icon in `src/lib/category-ui.ts`
- [ ] New category has color in `src/lib/category-ui.ts`
- [ ] All `execute` functions handle errors gracefully (use `wrapTool`)
- [ ] No external API calls or network requests
- [ ] Keywords array is populated for search discovery

---

## 11. Quick Navigation Guide

### "I need to..."

| Task | Go To |
|------|-------|
| **Find a specific tool's code** | `src/toolkits/{category}/tools.ts`, search for the tool `id` |
| **Add a tool to existing category** | `src/toolkits/{category}/tools.ts` — append to the array |
| **Create a new category** | See Section 5.2 above |
| **Change how inputs render** | `src/components/tool-executor.tsx` → `renderInput()` (line ~533) |
| **Change how output displays** | `src/components/tool-executor.tsx` → output section (line ~900+) |
| **Change tool page layout** | `src/app/tools/layout.tsx` (sidebar + main area) |
| **Change landing page** | `src/app/home-client.tsx` |
| **Change SEO metadata** | `src/app/layout.tsx` (global) or `src/app/tools/[id]/page.tsx` (per-tool) |
| **Change theme/colors** | `src/app/globals.css` + `tailwind.config.ts` |
| **Add a keyboard shortcut** | `src/hooks/use-keyboard-shortcuts.ts` |
| **Change magic detection** | `src/lib/magic-detection.ts` |
| **Change search behavior** | `src/lib/search-utils.ts` or `src/core/nlp-search.ts` |
| **Change recipe execution** | `src/core/recipe/engine.ts` |
| **Change category icons/colors** | `src/lib/category-ui.ts` |
| **Add input validation** | Add `validation` object to `ToolInput` in the tool definition |
| **Add a custom component tool** | See Section 5.3 above |

### Key Files by Importance

| Priority | File | Why |
|----------|------|-----|
| ⭐⭐⭐ | `src/core/types.ts` | All interfaces — read this FIRST |
| ⭐⭐⭐ | `src/core/registry.ts` | Tool registration hub |
| ⭐⭐⭐ | `src/components/tool-executor.tsx` | Universal tool UI (1184 lines) |
| ⭐⭐ | `src/core/helpers.ts` | `S()`, `N()`, `B()`, `wrapTool()` |
| ⭐⭐ | `src/core/data-pipeline.ts` | Hex/Base64/byte conversion |
| ⭐⭐ | `src/app/tools/[id]/tool-page-client.tsx` | Tool routing + custom components |
| ⭐ | `src/lib/category-ui.ts` | Category icons and colors |
| ⭐ | `src/lib/magic-detection.ts` | Auto-detection engine |

---

## 12. Toolkit Reference

| Toolkit | Directory | Tools File Size | Has Utils | Has Extra Files |
|---------|-----------|----------------|-----------|-----------------|
| AI | `ai/` | 14.6KB | ✅ | — |
| Blockchain | `blockchain/` | 16KB | ✅ | — |
| Certificates | `certificates/` | 29.7KB | ✅ | `public-key.ts` |
| Cipher | `cipher/` | 40.3KB | ✅ | `modern-ciphers.ts` |
| Color | `color/` | 13.1KB | ✅ | — |
| Compression | `compression/` | 8KB | ✅ | — |
| Converters | `converters/` | 17.3KB | ✅ | — |
| Developer | `developer/` | 31.8KB | ✅ | `diff-engine.ts`, `diff-viewer.tsx` |
| Encoding | `encoding/` | 49.2KB | ✅ | `encoding-functions.ts` |
| Forensics | `forensics/` | 60.2KB | ✅ | — |
| Generators | `generators/` | 39.7KB | ✅ | `qr-barcode.ts` |
| Hash | `hash/` | 24KB | ✅ | `checksum.ts` |
| Image | `image/` | 14.9KB | ✅ | — |
| JWT | `jwt/` | 14.8KB | — | `jwt-encode.tsx`, `jwt-interactive.tsx` |
| Math | `math/` | 27.4KB | ✅ | — |
| Networking | `networking/` | 49.5KB | ✅ | — |
| Parsers | `parsers/` | 17.9KB | ✅ | — |
| Password Hashing | `password-hashing/` | 6.2KB | ✅ | — |
| Security | `security/` | 63KB | — | — |
| Security Analysis | `security-analysis/` | 0 tools | ✅ (validation utils) | — |
| Text | `text/` | 32.2KB | ✅ | `text-utils.ts` |

---

## 13. NPM Scripts

```bash
npm run dev      # Start dev server (Turbopack)
npm run build    # Production build
npm start        # Start production server
npm run lint     # Run ESLint
npm run typecheck # TypeScript type checking
npm run check    # lint + typecheck + build (full validation)
```

---

## 14. Important Gotchas

1. **`security-analysis/utils.ts` is NOT dead code** — `validateToolInput()` is imported by `tool-executor.tsx` for ALL tool input validation. Don't delete it.

2. **`security-analysis` toolkit has 0 tools** but is still registered. Its `securityCategory` export name collides with `security/index.ts` `securityCategory`, but they're imported with different paths so no conflict occurs.

3. **Recipe engine uses `require()`** in `findToolById()` (`src/core/recipe/engine.ts:512`) to avoid circular imports. This is intentional.

4. **`types/index.ts` is a re-export shim** — it re-exports everything from `core/types.ts`. Both import paths (`@/types` and `@/core/types`) work. Prefer `@/core/types` for new code.

5. **Custom components receive different props** than `ToolExecutor`. They get `onMenuToggle`, `toolId`, `toolName`, `toolDescription` — not the full `Tool` object.

6. **The `text` input name is special** in recipes — `RecipeEngine` always injects the pipeline data as `inputs.text`. Tools meant for recipes should have their primary input named `text`.

7. **`TOOL_OUTPUT_SEPARATOR`** is just `'\n\n'` — it was previously an ASCII art separator that was removed for cleaner output.

---

*Last updated: April 2026 | Generated from codebase analysis*
