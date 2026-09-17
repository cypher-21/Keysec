# AGENTS.md — AI Agent Context & Repository Guide

> **Primary entry point and operating manual for AI coding agents working on the KeySec codebase.**  
> Read this file first before navigating or making modifications. For specialized topics, follow the links to the `/docs/` directory.

---

## 1. Project Identity & Invariants

- **What it is:** **KeySec** (package name `keysec`, branded in UI as `KeySec`/`Keyora`) is a client-side cryptographic workbench and security analysis toolkit.
- **Scale:** **288 tools** across **20 registered categories**. Source of truth: `src/core/registry.ts`.
- **Core Invariant 1 (Strict Client-Side Only):** All cryptographic hashing, encryption, parsing, and analysis MUST run in the user's browser. **Never add external network calls (`fetch`, telemetry beacons, third-party APIs) inside tool execution.**
- **Core Invariant 2 (Deterministic Execution):** Tools are stateless functions accepting a key-value record of inputs and returning structured `ToolResult` objects.
- **Core Invariant 3 (Static Generation):** The entire application pre-renders statically at build time (`generateStaticParams`). Dynamic server-side rendering is not used.
- **Stack:** Next.js 16 (App Router + Turbopack), React 19, TypeScript 5 (Strict), Tailwind CSS 4.

---

## 2. Repository Map

```
Keyora-main/
├── docs/                             # Deep technical specifications
│   ├── architecture.md               # Data flow, routing, and component architecture
│   ├── development.md                # Step-by-step tool authoring guide
│   ├── toolkits.md                   # 288-tool catalog across 20 registered categories (+1 placeholder)
│   ├── security.md                   # Threat model, CSP headers, crypto audit
│   ├── recipes.md                    # Recipe Engine & pipeline compatibility
│   └── roadmap.md                    # Health audit, CyberChef comparison, feature roadmap
│
├── src/
│   ├── app/                          # Next.js App Router routes & layouts
│   │   ├── layout.tsx                # Root HTML layout, font setup, theme provider
│   │   ├── page.tsx / home-client.tsx# Landing page & search interface
│   │   ├── recipes/page.tsx          # Multi-step Recipe Builder
│   │   └── tools/
│   │       ├── layout.tsx            # Persistent sidebar + Command Palette shell
│   │       └── [id]/                 # Pre-rendered tool routes (288 tool pages)
│   │           ├── page.tsx          # Static params & SEO metadata
│   │           └── tool-page-client.tsx # Renders ToolExecutor or custom components
│   │
│   ├── components/                   # Shared UI Components
│   │   ├── tool-executor.tsx         # Universal tool runner (inputs, outputs, visual cards)
│   │   ├── recipe-builder.tsx        # Recipe composer and live execution viewer
│   │   ├── sidebar.tsx               # Navigation sidebar with categorization & search
│   │   ├── command-palette.tsx       # Global search dialog (Ctrl+K / Cmd+K)
│   │   └── ui/                       # UI primitives (Buttons, Inputs, Selects, Cards)
│   │
│   ├── core/                         # Core Domain & Engine
│   │   ├── types.ts                  # Central TypeScript definitions (Tool, Category, ToolInput)
│   │   ├── registry.ts               # Tool registry aggregating 20 registered toolkits (`allTools`, 288 tools)
│   │   ├── helpers.ts                # Coercion helpers: S(), N(), B(), wrapTool()
│   │   ├── smart-suggestions.ts      # Contextual tool recommendations graph
│   │   ├── nlp-search.ts             # Natural language query parsing
│   │   └── recipe/                   # Pipeline execution engine and compatibility rules (`engine.ts`, `compatibility.ts`)
│   │
│   ├── toolkits/                     # 20 registered toolkits (288 tools)
│   │   ├── hash/                     # MD5, SHA-1/2/3, BLAKE2/3, Keccak, Whirlpool (28 tools)
│   │   ├── encoding/                 # Base64, Hex, URL, Morse, Base58Check/85/36 (39 tools)
│   │   ├── cipher/                   # AES, DES, RC4, Caesar, Vigenère, Playfair, Hill, A1Z26 (28 tools)
│   │   ├── jwt/                      # JWT debugger, encoder, JWK converters (7 tools)
│   │   ├── forensics/                # Hex editor, strings, magic bytes, PE/ELF/Mach-O (14 tools)
│   │   ├── generators/               # UUID, CUID2, Snowflake, Key, Password, TOTP (14 tools)
│   │   ├── networking/               # CIDR, IP to binary, DNS, subnetting (21 tools)
│   │   ├── text/                     # Case conversion, regex tester, analysis (15 tools)
│   │   ├── parsers/                  # JSON/YAML/XML/CSV bi-directional parsers (13 tools)
│   │   ├── developer/                # Diff viewer, minifiers, ULID, INI/ENV, timestamps (12 tools)
│   │   ├── security/                 # Injection & reverse shell cheatsheets (12 tools)
│   │   ├── color/                    # HEX/RGB/HSL, contrast, palette builder (11 tools)
│   │   ├── converters/               # Units, durations, Roman numerals, scientific notation (11 tools)
│   │   ├── math/                     # Arbitrary precision bignum, RSA validator (10 tools)
│   │   ├── compression/              # Gzip, Deflate, Brotli, Zlib (10 tools)
│   │   ├── blockchain/               # BTC/ETH/SOL validators, BIP39, Wei converter (8 tools)
│   │   ├── certificates/             # RSA/ECDSA/ECDH/Ed25519, X.509, ChaCha20 (17 tools)
│   │   ├── image/                    # Resizer, compressor, color extractor (8 tools)
│   │   ├── password-hashing/         # Argon2, bcrypt, scrypt, PBKDF2 (5 tools)
│   │   ├── ai/                       # TOON/JSON, prompt cleaner, log analyzer, YARA helper (5 tools)
│   │
│   ├── hooks/                        # Custom React Hooks
│   │   ├── use-favorites.ts          # LocalStorage pinned tool favorites
│   │   ├── use-recent-tools.ts       # LocalStorage recent tools list
│   │   ├── use-keyboard-shortcuts.ts # Global hotkey listeners
│   │   └── use-url-state.ts          # URL query-string state serialization (?config=...)
│   │
│   └── lib/                          # Shared Utility Library
│       ├── magic-detection.ts        # Automated data format classifier (~1065 lines)
│       ├── telemetry.ts              # Local console-only event logger (no network calls)
│       ├── validation.ts             # Shared form input validation (`validateToolInput`)
│       └── utils.ts                  # Classnames merge (`cn`), clipboard, byte formatting
```

---

## 3. Change Map ("Where to Edit")

| If you need to... | Target Files / Directories | Reference Documentation |
|---|---|---|
| **Add or edit a tool** | `src/toolkits/<category>/tools.ts` and `utils.ts` | [docs/development.md](docs/development.md) |
| **Add a brand new category** | Create `src/toolkits/<new-category>/` and register in `src/core/registry.ts` | [docs/development.md](docs/development.md) |
| **Modify execution forms or outputs** | `src/components/tool-executor.tsx` | [docs/architecture.md](docs/architecture.md) |
| **Modify recipe pipeline logic** | `src/core/recipe/engine.ts` and `compatibility.ts` | [docs/recipes.md](docs/recipes.md) |
| **Add or update an interactive dashboard** | `src/toolkits/<category>/<tool>-dashboard.tsx` + `tool-executor.tsx` | [docs/toolkits.md](docs/toolkits.md) |
| **Modify full custom route tools (Hex Editor, JWT)** | `src/app/tools/[id]/tool-page-client.tsx` | [docs/architecture.md](docs/architecture.md) |
| **Update global styling, themes, or colors** | `src/app/globals.css` (Tailwind CSS 4 tokens) | [docs/architecture.md](docs/architecture.md) |
| **Update SEO metadata or sitemap** | `src/app/sitemap.ts` and `src/app/tools/[id]/page.tsx` | [docs/architecture.md](docs/architecture.md) |
| **Adjust security headers or CSP** | `next.config.ts` | [docs/security.md](docs/security.md) |

---

## 4. Coding Conventions & Invariants for Agents

### 4.1 Input Coercion & Tool Wrapping
Always use `S()`, `N()`, `B()`, and `wrapTool()` from `@/core/helpers`:
```typescript
import { S, N, wrapTool } from '@/core/helpers';

execute: async (inputs) => wrapTool(async () => {
  const text = S(inputs.text);
  const rounds = N(inputs.rounds, 10);
  if (!text) throw new Error('Input text is required');
  return performTransform(text, rounds);
}, { label: 'My Tool' })
```

### 4.2 Handling Visual Dashboards
If a tool produces structured visual output:
1. Return structured data inside `ToolResult.metadata`.
2. Do not break the string output (`ToolResult.output`) — it must remain valid for clipboard copy, download, and plain-text view.

### 4.3 Styling Guidelines
- Use **Tailwind CSS 4** utility classes.
- Support both Dark and Light themes by using semantic CSS variables (`bg-background`, `text-foreground`, `border-border`, `bg-muted`).
- Avoid hardcoded pixel values or inline hex styles (`#ffffff`, `rgb(...)`).

### 4.4 Verification Command
Whenever you modify code, always verify the repository with:
```bash
npm run check
```
This runs TypeScript checking (`tsc --noEmit`), ESLint, and Next.js static build generation. Never consider a task done if `npm run check` fails.

---

## 5. Documentation Directory Links

For complete technical specifications:
- [docs/architecture.md](docs/architecture.md) — Comprehensive architectural specification and diagrams
- [docs/development.md](docs/development.md) — Complete developer workflow and tool-authoring handbook
- [docs/toolkits.md](docs/toolkits.md) — Exhaustive inventory of all 288 tools and 20 categories
- [docs/security.md](docs/security.md) — Zero-knowledge threat model, CSP headers, and cryptographic audit
- [docs/recipes.md](docs/recipes.md) — Recipe builder pipeline engine and compatibility contract
- [docs/roadmap.md](docs/roadmap.md) — Codebase health audit, CyberChef gap analysis, and future roadmap
