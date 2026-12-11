> Reliability update: see `security.md`, `recipes.md` and `implementation-plan.md` for the current execution/privacy contracts. The registry is authoritative for tool counts.

# KeySec Architecture Guide

> **System Architecture & Technical Design Specification**  
> **Framework:** Next.js 16 (App Router + Turbopack) | **Runtime:** React 19 | **Language:** TypeScript 5 (Strict) | **Styling:** Tailwind CSS 4

---

## 1. High-Level Architecture Overview

KeySec is a 100% client-side security and cryptography workbench. A Next.js server serves generated pages and assets; there is no tool-processing backend or database. All computational workloads (hashing, encryption, parsing, encoding, forensic file carving, token generation) execute strictly within the user's browser sandbox.

### Core Architectural Principles
1. **Local processing:** Tool execution makes no external requests. Explicit exports, clipboard actions and ordinary hosting requests have separate privacy boundaries; see `security.md`.
2. **Stateless execution (random generators deliberately use a CSPRNG):** Core tool logic is isolated in stateless `execute()` functions taking a key-value record and returning structured `ToolResult` objects.
3. **Static Generation (SSG):** All 327 tool routes are pre-rendered at build time via Next.js `generateStaticParams()`.
4. **Dual UI Pipeline:** Universal generic runner (`ToolExecutor`) for standard inputs/outputs, paired with dedicated custom dashboards for complex interactions (Hex Editor, JWT Interactive, Visual Generators).
5. **Composability:** Tools adhering to the string-transformation contract can be chained dynamically into multi-stage pipelines via the Recipe Engine.

---

## 2. Directory Structure & Component Map

```
src/
├── app/                              # Next.js App Router
│   ├── layout.tsx                    # Root layout (fonts, theme provider, global metadata)
│   ├── page.tsx                      # Landing page server component
│   ├── home-client.tsx               # Landing page UI (search, categories, favorites, quick run)
│   ├── globals.css                   # Tailwind CSS 4 imports, theme CSS variables
│   ├── robots.ts                     # SEO robots configuration
│   ├── sitemap.ts                    # Dynamic XML sitemap generator (5 static + 327 tool routes = 332 URLs)
│   ├── recipes/                      # Recipe Builder
│   │   ├── layout.tsx                # Recipe layout wrapper
│   │   └── page.tsx                  # Interactive pipeline composer
│   └── tools/                        # Tool execution pages
│       ├── layout.tsx                # Persistent sidebar shell + Command Palette
│       ├── tools-layout-context.tsx  # Sidebar collapse/expand context
│       └── [id]/                     # Dynamic tool route
│           ├── page.tsx              # Server: generates static params & SEO metadata
│           └── tool-page-client.tsx  # Client: switches between custom UI and ToolExecutor
│
├── components/                       # Shared UI Components
│   ├── tool-executor.tsx             # Universal tool runner (forms, validation, output, visual cards)
│   ├── recipe-builder.tsx            # Multi-step pipeline builder and runner UI
│   ├── sidebar.tsx                   # Categorized navigation with search and pinning
│   ├── command-palette.tsx           # Global modal search (Ctrl+K / Cmd+K)
│   ├── TopNavbar.tsx                 # Header navigation, theme toggle, shortcuts modal
│   ├── help-dialog.tsx               # Keyboard shortcuts and usage documentation modal
│   ├── top-progress-bar.tsx          # Route-change progress indicator
│   ├── theme-provider.tsx            # next-themes provider wrapper
│   ├── toaster.tsx / use-toast hook  # Toast notification system
│   ├── structured-data.tsx / tool-structured-data.tsx # SEO JSON-LD helpers
│   ├── hydration-fix.tsx             # Client hydration guard
│   ├── service-worker-registration.tsx # PWA service-worker registration
│   ├── sidebar-toggle.tsx            # Sidebar collapse control
│   └── ui/                           # Primitive UI components (shadcn-compatible Tailwind components)
│
├── core/                             # Core Domain & Engine Logic
│   ├── types.ts                      # Central TypeScript types (Tool, Category, ToolInput, etc.)
│   ├── registry.ts               # Central registry combining 20 registered toolkits into `allTools` (327 tools)
│   ├── helpers.ts                    # Coercion (S, N, B), error wrappers (wrapTool)
│   ├── data-pipeline.ts              # Low-level encoding/decoding conversions (hex, base64, bytes)
│   ├── smart-suggestions.ts          # Related tool recommendations and graph mappings
│   ├── nlp-search.ts                 # Natural language query parsing and intent extraction
│   ├── patterns/                     # Pattern detectors (CTF flags, hashes, identifiers)
│   └── recipe/                       # Pipeline Execution Engine
│       ├── engine.ts                 # RecipeEngine class and execution loop
│       ├── compatibility.ts          # Tool compatibility heuristics and filter rules
│       └── samples.ts                # Built-in sample recipes (e.g., Defang URL, Base64+Hash)
│
├── toolkits/                         # 20 registered toolkits (327 tools)
│   ├── hash/                         # Cryptographic and checksum hash algorithms (29 tools)
│   ├── encoding/                     # Base64, Hex, URL, HTML, ASCII, Base58Check, etc. (44 tools)
│   ├── cipher/                       # Classic and modern symmetric ciphers (28 tools)
│   ├── jwt/                          # JWT decode, verify, encode, and interactive inspector (7 tools)
│   ├── developer/                    # Diff viewer, minifiers, ULID, INI/ENV parsers, timestamps (12 tools)
│   ├── forensics/                    # Hex editor, file carving, EXIF metadata, strings extractor, investigation tools (22 tools)
│   ├── generators/                   # UUID, CUID2, Snowflake, Key, Password, TOTP, Barcode, QR (14 tools)
│   ├── text/                         # Text transforms, regex tester, string metrics, text analysis (15 tools)
│   ├── networking/                   # IP subnet calculators, CIDR, DNS, URL parsing (21 tools)
│   ├── math/                         # Bignum / modular arithmetic, RSA validator (10 tools)
│   ├── certificates/                 # RSA/ECDSA/ECDH/Ed25519 keygen + ops, X.509 parser, ChaCha20 (17 tools)
│   ├── compression/                  # Gzip, Deflate, Brotli, Zlib, LZ-string compression (10 tools)
│   ├── security/                     # XSS/SQLi/NoSQL/GraphQL/LDAP/XPath/deserialization/SAML/SSTI/SSRF/LFI/XXE/CSRF/CSP/CORS/WAF/clickjacking/host header/file upload/OAuth cheatsheets (34 tools)
│   ├── parsers/                      # JSON/YAML/XML/CSV/TOML converters and validators (13 tools)
│   ├── color/                        # HEX/RGB/HSL conversion, contrast checker, palette tools (11 tools)
│   ├── converters/                   # Unit converters: temperature, length, data size, etc. (11 tools)
│   ├── blockchain/                   # BTC/ETH/SOL validators, BIP39, Wei converter, HD wallet info (8 tools)
│   ├── image/                        # SVG optimizer, image metadata, color extractors (8 tools)
│   ├── ai/                           # TOON/JSON conversion, prompt cleaner, log analyzer, YARA helper (5 tools)
│   ├── password-hashing/             # Argon2, bcrypt, scrypt, PBKDF2 (8 tools)
│
├── hooks/                            # Custom React Hooks
│   ├── use-favorites.ts              # LocalStorage tool bookmarking
│   ├── use-recent-tools.ts           # LocalStorage recent tool history
│   ├── use-keyboard-shortcuts.ts     # Global hotkey event listener
│   ├── use-url-state.ts              # URL query-string state serialization (?config=...)
│   ├── use-toast.ts                  # Toast notification management
│   └── use-debounced-async.ts        # Input debouncing hook for asynchronous operations
│
└── lib/                              # Shared Library Functions
    ├── utils.ts                      # `cn()` helper, clipboard utils, byte formatting
    ├── magic-detection.ts            # ~1065-line automated data format classifier
    ├── telemetry.ts                  # Privacy-preserving client-only event counter (no fetch/beacon)
    ├── export-utils.ts               # Markdown, JSON, and shareable link formatters
    ├── search-utils.ts               # Fuzzy match with Levenshtein distance
    ├── category-ui.ts                # Lucide icon bindings and theme color tokens
    ├── constants.ts                  # Shared app constants
    ├── parse.ts                      # Shared parsing helpers
    ├── version.ts                    # Version string loader (reads `package.json`)
    └── workers/                      # Web Worker offloading (`tool-worker.ts`, `cipher-worker.ts`, `worker-client.ts`)
```

---

## 3. Data Flow & Execution Pipeline

The execution architecture separates data transformation logic from presentation.

```
[ User Input / URL State / Piped Data ]
                   │
                   ▼
┌───────────────────────────────────────┐
│     src/components/tool-executor.tsx  │
│  - Input sanitization & state binding │
│  - Live debounce vs manual execution  │
│  - File reading (ArrayBuffer/Text)    │
└──────────────────┬────────────────────┘
                   │ inputs: Record<string, unknown>
                   ▼
┌───────────────────────────────────────┐
│          tool.execute(inputs)         │
│  - Coercion via S(), N(), B() helpers │
│  - wrapTool() error & timeout sandbox │
│  - Web Crypto / WASM / pure JS logic  │
└──────────────────┬────────────────────┘
                   │ Promise<ToolResult>
                   ▼
┌───────────────────────────────────────┐
│        ToolResult Standard Output     │
│  { success: boolean,                  │
│    output?: string,                   │
│    error?: string,                    │
│    metadata?: Record<string, any> }   │
└──────────────────┬────────────────────┘
                   │
         ┌─────────┴─────────┐
         ▼                   ▼
┌─────────────────┐ ┌──────────────────────────────────┐
│ Plain Output    │ │ Visual Dashboard Mode            │
│ Text/Code Area  │ │ (when outputMetadata is present) │
│ Download/Export │ │ UUID, Entropy, QR, Barcode, etc. │
└─────────────────┘ └──────────────────────────────────┘
```

### 3.1 Input Binding
- Each tool defines an `inputs: ToolInput[]` schema declaring names, types (`text`, `textarea`, `number`, `select`, `checkbox`, `file`, `color`), default values, and requirements.
- `ToolExecutor` binds these to component state `inputs: Record<string, unknown>`.
- Parameter changes trigger auto-execution (debounced at 150ms for normal tools, queued asynchronously for tools marked `heavy: true`).

### 3.2 Pure Execution Contract
Every tool conforms to the standard signature:
```typescript
execute: (inputs: Record<string, unknown>) => Promise<ToolResult>;
```
- Inputs are safely extracted using helper coercions (`S(inputs.text)`, `N(inputs.length, 16)`).
- Execution is wrapped inside `wrapTool(async () => { ... }, { label: 'Tool Name' })` which catches uncaught exceptions, normalizes errors, and enforces execution timeouts.

---

## 4. UI Architecture & Custom Dashboards

KeySec utilizes a hybrid UI model:

### 4.1 Route Level Custom Components
Managed at `src/app/tools/[id]/tool-page-client.tsx`. When a tool has a `customComponent` field set, the page renders a specialized layout rather than `ToolExecutor`:

| Tool ID | Custom Component Identifier | Implementation Path | Description |
|---|---|---|---|
| `jwt-interactive` | `jwt-interactive` | `src/toolkits/jwt/jwt-interactive.tsx` | 3-pane interactive JWT debugger (Header, Payload, Signature) with live verification |
| `jwt-encode` | `jwt-encode` | `src/toolkits/jwt/jwt-encode.tsx` | Claims builder, secret injector, and algorithm selector |
| `advanced-diff` | `diff-viewer` | `src/toolkits/developer/diff-viewer.tsx` | Side-by-side and unified git-style text difference visualizer |
| `hex-editor` | `hex-editor` | `src/toolkits/forensics/hex-editor-dashboard.tsx` | Binary file viewer/editor with byte inspector, chunk navigation, and offset jumping |

### 4.2 Embedded Visual Dashboards (via ToolExecutor)
15 tools run their standard `execute()` logic but return enriched structured data in `result.metadata`. `ToolExecutor` detects this metadata and renders an interactive visual dashboard toggle (`[Visual] | [Plain Text]`):

1. **Text Analysis:** `outputMetadata.textAnalysis` -> `TextAnalysisDashboard`
2. **Password Strength:** `outputMetadata.passwordStrength` -> `PasswordStrengthDashboard`
3. **Entropy Analyzer:** `outputMetadata.entropyData` -> `EntropyDashboard`
4. **UUID Generator:** `outputMetadata.uuidData` -> `UUIDDashboard`
5. **Key Generator:** `outputMetadata.keyData` -> `KeyGeneratorDashboard`
6. **Password Generator:** `outputMetadata.passwordData` -> `PasswordGeneratorDashboard`
7. **Slug Generator:** `outputMetadata.slugData` -> `SlugGeneratorDashboard`
8. **Lorem Ipsum Generator:** `outputMetadata.loremData` -> `LoremIpsumDashboard`
9. **TOTP Generator:** `outputMetadata.totpData` -> `TOTPDashboard`
10. **Fake Data Generator:** `outputMetadata.fakeData` -> `FakeDataDashboard`
11. **CUID2 Generator:** `outputMetadata.cuid2Data` -> `CUID2Dashboard`
12. **Snowflake Generator:** `outputMetadata.snowflakeData` -> `SnowflakeDashboard`
13. **API Key Generator:** `outputMetadata.apiKeyData` -> `ApiKeyDashboard`
14. **QR Code Generator:** `outputMetadata.qrData` -> `QRCodeDashboard`
15. **Barcode Generator:** `outputMetadata.barcodeData` -> `BarcodeDashboard`

---

## 5. Recipe Pipeline Architecture

The Recipe System (`src/core/recipe/`) allows arbitrary chaining of compatible tools into reusable pipelines.

```mermaid
graph LR
    Input[Initial Input] --> Op1[Operation 1: Base64 Decode]
    Op1 -->|output -> text| Op2[Operation 2: Decrypt AES]
    Op2 -->|output -> text| Op3[Operation 3: SHA256 Hash]
    Op3 --> Output[Final Output]
```

### 5.1 Pipeline Compatibility Matrix
Compatibility is resolved dynamically in `src/core/recipe/compatibility.ts`:
- **Explicit Inclusions:** `recipeCompatible: true` overrides category bans.
- **Explicit Exclusions:** `recipeCompatible: false` or `informational: true`.
- **Category Exclusions:** By default, categories `generators`, `color`, `math`, `security`, `forensics`, and `image` are excluded (see `EXCLUDED_CATEGORIES`).
- **Input Shape Check:** Tools with any `file` input or requiring custom interactive UIs cannot run headless in a recipe.
- **Data Contract:** The output string of Step $N$ is piped into the primary `text` or `textarea` input of Step $N+1$.

### 5.2 Recipe Engine
`src/core/recipe/engine.ts` implements the recipe execution loop:
- Runs steps sequentially in an `async` loop.
- Intercepts errors at intermediate steps and halts execution with the failing step index and error description.
- Computes execution time per step and total pipeline duration.
- Note: there is no `src/core/recipe/samples.ts` in the current tree; presets live in the UI layer if present.

---

## 6. Format Detection (Magic Detection Engine)

`src/lib/magic-detection.ts` contains an automated multi-stage heuristic engine (~1065 lines):
1. **Structural Pattern Analysis:** Checks for standard formats (JWT, UUID, IP address, CIDR, PEM certificates, JSON, XML, URL, Email).
2. **Character Set & Entropy Evaluation:** Calculates Shannon entropy to differentiate between random ciphertext, compressed payloads, and hex/base64 strings.
3. **Prefix & Delimiter Sniffing:** Identifies Hashes (MD5, SHA-1, SHA-256, bcrypt), Unix timestamps, binary representations, and Morse code.
4. **Suggested Actions:** Supplies the UI with one-click transition links (e.g., detecting a JWT payload automatically suggests opening the JWT Debugger).

---

## 7. State Management & Persistence

KeySec adheres to a decentralized state model without heavyweight state libraries:

1. **URL State Synchronization (`use-url-state.ts`):** Tool input states can be encoded into shareable Base64 parameters (`?config=<base64>`) allowing reproducible results to be bookmarked or shared.
2. **Local Storage:**
   - `use-favorites.ts`: Stores pinned tool IDs.
   - `use-recent-tools.ts`: Tracks recently used tools with a capped MRU list.
   - Theme preference: Managed via `next-themes` (`theme` key).
3. **React Context:**
   - `ToolsLayoutContext`: Tracks sidebar expansion/collapse state across navigation events.

---

## 8. Offline & PWA Architecture

KeySec is configured as an installable Progressive Web App:
- **Manifest:** `public/manifest.json` configures icons, standalone display mode, and background colors.
- **Service Worker:** `public/sw.js` implements a Cache-First strategy for static JS/CSS assets and fonts, and Network-First with offline fallback for navigational routes.
- **Static Export Friendly:** Because all data operations run client-side, the entire application can be hosted on static CDN storage (Vercel, Cloudflare Pages, GitHub Pages) without Node.js server dependencies.
