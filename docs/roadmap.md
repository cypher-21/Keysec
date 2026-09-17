# KeySec Project Health, CyberChef Comparison & Strategic Roadmap

> **Comprehensive Technical Audit, Gap Analysis, CyberChef Comparison, and Strategic Development Roadmap**  
> **Target Version:** v2.0.0+ | **Current Version:** v1.9.3 (`package.json`) | **Total Registered Tools:** 288

---

## 1. Project Health & Current State Assessment

KeySec is a mature, production-grade cryptographic and security workbench. An audit of the codebase confirms the application builds with full static pre-rendering across all 293 routes (5 static pages + 288 tool pages; see `src/app/sitemap.ts` and `src/core/registry.ts`).

### 1.1 Verified Strengths
- **288 Production Tools:** Across 20 categories, covering standard and specialized crypto, networking, encoding, forensics, and developer utilities.
- **19 Custom User Experiences:**
  - 4 full custom route components (JWT Interactive, JWT Encode, Diff Viewer, Hex Editor).
  - 15 embedded visual dashboard cards (UUID, TOTP, Entropy, Passwords, QR, Barcodes, Text Analysis, etc.).
- **Zero-Knowledge Security:** Strict CSP, no backend exfiltration, client-side only telemetry and computation.
- **Recipe Pipeline System:** Dynamic multi-step transformation engine with real-time feedback and execution profiling.
- **Magic Detection:** ~1065 lines of regex, Shannon entropy, and format heuristics (`src/lib/magic-detection.ts`) to classify inputs and suggest matching tools.
- **PWA & Offline Readiness:** Service worker caching and full offline functionality.
- **Modern Tech Stack:** Next.js 16 (App Router + Turbopack), React 19, TypeScript 5 (Strict), Tailwind CSS 4.

---

## 2. Technical Debt & Immediate Remediation Items

While the application builds cleanly, the following technical debt and inconsistencies were identified during the audit:

| Issue | Location | Severity | Description | Recommendation |
|---|---|---|---|---|
| **Zero Automated Test Suites** | Root / `tsconfig.test.json` | **High** | `vitest` is installed and `tsconfig.test.json` exists, but there are **zero `.test.ts` or `.spec.ts` files** in the repository. | Implement unit tests for core helpers, cryptographic wrappers, and recipe engine. |
| **Deprecated Import Assertion** | `src/lib/version.ts:4` | Low | Uses `assert { type: 'json' }` syntax, which is superseded by ECMAScript `with { type: 'json' }`. | Update to modern import attribute syntax or dynamic reader. |
| **Duplicate Type Definition** | `core/types.ts` & `core/recipe/engine.ts` | Low | `RecipeOperation` interface is declared in two locations. | Consolidate into `src/core/types.ts` and import across files. |
| **Test Config Mismatch** | `tsconfig.test.json` | Low | Config references `jest` types in `compilerOptions.types`, while dependencies use `vitest`. | Align test configuration to Vitest. |
| **Search Suggestions Tool Drift** | `src/core/smart-suggestions.ts` | Medium | `TOOL_RELATIONSHIPS` references legacy tool IDs like `md5-hash` and `sha1-hash` instead of `md5` and `sha1`. | Sync tool IDs to match actual registry identifiers. |

---

## 3. CyberChef Comparison Matrix

CyberChef (developed by GCHQ) is the gold standard for web-based data transformation. The following matrix contrasts KeySec's current capabilities against CyberChef to identify where KeySec excels and where feature gaps exist:

### 3.1 Comparison Table

| Capability / Dimension | KeySec | CyberChef | KeySec Status / Opportunity |
|---|---|---|---|
| **User Interface & Aesthetics** | Modern, sleek dark mode, responsive, Tailwind CSS 4 | Dated 2017 desktop-centric web UI | **KeySec Wins**: Far superior modern UX and mobile experience |
| **Interactive Visual Dashboards** | 19 rich visual components (gauges, QR renders, interactive hex editor) | Basic monospace input/output boxes | **KeySec Wins**: Much richer visualization for specialized tools |
| **Search & Discovery** | NLP search, fuzzy matching, smart suggestions, Ctrl+K palette | Standard keyword filter list | **KeySec Wins**: Intuitive natural language queries |
| **PWA & Offline Usability** | Native PWA, installable, responsive on phones/tablets | Downloadable HTML zip, poor mobile layout | **KeySec Wins**: Installable app feel on all devices |
| **Hash Algorithms** | 28+ hash tools (BLAKE3, Keccak, Whirlpool, xxHash) | Comprehensive hash set | **Parity** |
| **Password Hashing** | Argon2, bcrypt, scrypt, PBKDF2 | Argon2, bcrypt, scrypt, PBKDF2 | **Parity** |
| **Linear Recipe Pipeline** | Full step chaining with timing | Full step chaining with timing | **Parity** |
| **Pipeline Flow Control** | Linear only | Fork, Merge, Jump, Register, Return | **CyberChef Advantage**: KeySec needs branching logic |
| **Public Key Cryptography** | RSA/ECDSA/ECDH/Ed25519 keygen + encrypt/decrypt/sign/verify, X.509 parser, SSH keygen | RSA encrypt/decrypt/sign/verify with PEM keys | **Parity** (KeySec also has Ed25519/ECDH/ChaCha20) |
| **Magic Auto-Decode** | Single-pass classifier + suggestions (`src/lib/magic-detection.ts`); no recursive decode tool | Recursive `Magic` op: depth-controlled speculative execution, intensive XOR/bit-rotate brute-forcing, crib matching | **CyberChef Advantage**: KeySec needs a `magic-decode` tool |
| **Forensic IOC Extraction** | IPs, URLs, Domains, Hashes, Emails, CVEs | Extract URLs, IP addresses, Domains | **KeySec Wins**: Integrated defanging, refanging & multi-type extraction |
| **Forensic Epochs & Dates** | Unix, Windows FileTime, WebKit, Mac HFS+ | Windows FileTime & Unix timestamps | **KeySec Wins**: Comprehensive multi-system epoch conversion |
| **Bitwise / Byte Operations** | High-level math and bitwise calculator | Byte-level bitwise operations (Rotate, Bit Shift, NOT) | **CyberChef Advantage**: Add byte-level manipulation tools |
| **Protobuf & Binary Schemas** | PE, ELF, Mach-O, Exif | Protobuf decode/encode, BSON | **CyberChef Advantage**: Add Protobuf parser |
| **Compression Formats** | Gzip, Zlib, Deflate, Brotli, LZ-String | Bzip2, Tar, Zip, 7z, Gzip, Zlib, Deflate | **CyberChef Advantage**: Add Bzip2 and archive unpackers |
| **Code Syntax Highlighting** | Diff viewer has syntax highlighting | Output syntax highlighting for JSON, XML, Code | **CyberChef Advantage**: Enhance generic output panel |

---

## 4. Strategic Feature Roadmap

### Phase 1: High Impact & Quick Wins (Priority 0 & 1)

#### Proposed / Not Yet Present (verified against registry):
- [ ] **P0: "Magic Decode" Tool (`magic-decode`):** Not present in `src/toolkits/encoding/tools.ts`. Proposed: recursively detect and unwind multi-layered encodings (Base64, Hex, URL, Binary, Morse, Base32, Unicode, ASCII, ROT) with step-by-step layer tracking.
- [ ] **P1: Comprehensive Forensic Indicators Extractor (`ioc-extractor`):** Not present in `src/toolkits/forensics/tools.ts`. Proposed: extract IPv4, IPv6, URLs, domains, MD5/SHA-1/SHA-256 hashes, emails, and CVEs with built-in defanging and refanging.
- [ ] **P1: Universal Timestamp & Epoch Converter (`timestamp-converter`):** Not present as a standalone tool. Timestamp handling is currently split across `developer/unix-timestamp`, Snowflake/ULID/UUID generators, and EXIF tools. Proposed: convert Unix (sec/ms/μs/ns), Windows FileTime / Active Directory, WebKit/Chrome, and Mac HFS+ epochs in one place.

#### Next in Queue:
#### P1: Core Automated Test Suite
- **Description:** Implement Vitest unit tests covering:
  - `src/core/helpers.ts` (`S`, `N`, `B`, `wrapTool`)
  - `src/core/recipe/engine.ts` (Pipeline ordering, error halting, parameter passing)
  - Core cryptographic invariants (AES encrypt -> decrypt, Base64 encode -> decode)
- **Feasibility:** High. Eliminates regression risks across 288 tools.

#### P1: Legacy Symmetric Ciphers (3DES, Blowfish)
- **Description:** Add Triple-DES and Blowfish encrypt/decrypt tools to the `cipher` category (currently only AES, DES, and RC4 are present). Both run fully client-side (e.g., via `crypto-js`, already a dependency).
- **Why:** CyberChef ships both; they are still routinely encountered in legacy captures and CTFs. Small, well-understood scope.

---

### Phase 2: Workflow & Power User Features (Priority 2)

#### P2: CyberChef Recipe Compatibility & Importer
- **Description:** Allow users to paste a CyberChef recipe URL or JSON definition, automatically mapping CyberChef operations to KeySec tool IDs.
- **Impact:** Immediately bridges the gap for thousands of analysts transitioning from CyberChef.

#### P2: Flow Control in Recipe Engine
- **Description:** Introduce conditional operations in recipes:
  - `Fork`: Split lines or delimiters and run operations in parallel.
  - `Merge`: Recombine forks with custom separators.
  - `Register`: Store intermediate values in named registers (`$key`, `$token`) for use in subsequent steps.

#### P2: Detection-Content Helpers (YARA / Sigma / Log Parsing)
- **Description:** Add a new toolkit (or extend `forensics`/`ai`) with:
  - **YARA Rule Syntax Validator & String Matcher**
  - **Web Log Parser:** Parses Common Log Format (Nginx/Apache), Syslog, and AWS CloudTrail JSON into structured tables.
  - **Sigma Rule Explorer:** Search and render open-source detection rules.

#### P2: Output Syntax Highlighting
- **Description:** Automatically detect JSON, XML, YAML, SQL, or HTML in the `ToolExecutor` output pane and render syntax-highlighted code blocks with line numbers.

---

### Phase 3: Advanced Capabilities (Priority 3)

#### P3: Binary Disassembly & Opcode Viewer
- **Description:** Minimal client-side disassembler (using Capstone.js or WebAssembly) to inspect x86/x64 and ARM machine code directly in the browser.

#### P3: Extended Archive & Compression Support
- **Description:** Add Bzip2, Tar, and ZIP archive extraction tools directly in the browser via WebAssembly.

#### P3: Steganography Toolkit
- **Description:** LSB (Least Significant Bit) text injection and extraction for PNG/BMP images.
