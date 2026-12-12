# Competitive roadmap — beating CyberChef for security audiences

> **Audience:** penetration testers, blue-team analysts, binary/forensics practitioners, CTF players.
> **Thesis:** CyberChef wins on *workflow density*, not tool count. KeySec wins by combining that workflow with what CyberChef lacks: hex editing, file triage, HAR/email/Sigma analysis, certificates, JWT tooling, password hashing, and 34 web-security cheatsheets.
> **Rule for this roadmap:** no new filler categories. Every addition must be something a security practitioner does weekly, or a CyberChef-parity operation. Removals/merges are first-class work, with redirects for old URLs.

Baseline at plan start: 344 tools / 20 categories, `npm run check` green (155 tests). Version 1.11.0 unreleased.

---

## Phase 0 — Baseline and contracts (done)

- Registry (`src/core/registry.ts`) is the single source of truth for counts; docs/tests derive from it.
- Every tool: deterministic, client-side only, `S()/N()/wrapTool()`, structured result with valid plain-text output.
- Gates for every phase: `npm run check` (ESLint + TypeScript + Vitest + static build), catalog execution + options audits, independent test vectors where a standard exists, docs/counts updated in the same change.

## Phase 1 — Magic front-and-center (in progress)

**Problem:** the magic engine (`src/lib/magic-detection.ts`, `runMagicChain`) only surfaces inside the Recipe Builder. CyberChef puts Magic on the home page; a pentester pasting a blob should get a decode chain in one click, not a scavenger hunt.

**Architecture:**
- Home (`src/app/home-client.tsx`) gains a **Magic Bar**: textarea + "Detect & decode" → `runMagicChain` (synchronous, depth-capped, client-side) → chain chips (tool name + confidence, each linking to its tool page), final output preview, copy-output action, and a fallback link to Guided Decode when nothing is confidently detected.
- No new detection logic: reuse `detectEncoding`/`runMagicChain` exactly as Recipe Builder does. Input length-capped in the handler.
- Follow-up inside this phase (later): quick-bake strip of top operations on the home page, and carrying Magic Bar input into Recipe Builder.

**Testing:** lock `runMagicChain` behavior with unit tests (nested base64/hex chains, no-detection case); browser-verify the card renders and decodes; screenshots for README refresh.

**Status:** Magic Bar implemented + verified. Quick-bake strip and recipe handoff pending.

## Phase 2 — Crypto parity pack (in progress)

**Problem:** `ModernCiphers` already implements TripleDES and Rabbit but no tools expose them; OpenSSL `enc` format (the `Salted__` blob every CTF/dump contains) has no decrypt tool; HMAC is limited to SHA-256/MD5 tools.

**Architecture (`src/toolkits/cipher/modern-ciphers.ts` + `tools.ts`, `src/toolkits/hash/`):**
- Wire `tripleDesEncrypt/Decrypt` as `triple-des-encrypt/decrypt`, mirroring DES tool inputs (CBC/ECB, key format, IV auto-prepend). Add explicit 8/16/24-byte key validation (previously unchecked).
- Rewrite Rabbit to the standard raw-key form (16-byte key, 8-byte IV, `iv:ciphertext` auto-prepend like DES) replacing the unused SHA-256(passphrase) variant — no callers exist. Tools: `rabbit-encrypt/decrypt`.
- OpenSSL tools: `openssl-encrypt/decrypt` via CryptoJS passphrase mode (EVP_BytesToKey/MD5, AES-256-CBC, random salt, `Salted__` header), base64 in/out, header validation with a clear error on non-OpenSSL input.
- Generic `hmac` tool (hash category): algorithm select (SHA-1/224/256/384/512, MD5) + key format (UTF-8/hex), backed by `HashFunctions` CryptoJS helpers; verified against `node:crypto` HMAC.

**Testing:** roundtrips + independent oracles (`node:crypto` HMAC; OpenSSL format cross-checked by decrypting tool output with raw CryptoJS passphrase mode and vice-versa); key/IV length negatives; catalog fixtures for every new tool (including hex-key variants in `optionFixture`); e2e cases where cheap.

**Status:** implemented + verified. Blowfish/CAST/TEA-class ciphers deferred (library support varies; reassess with `@noble/ciphers` coverage).

## Phase 3 - Cleanup and merges (3a implemented; 3b merges planned)

Remove/merge filler with redirects (`next.config.ts` redirects old tool paths to successors):

- Delete `converters` (11) and `color` (11) categories; fold Data Size/Time Duration concepts into Forensics/Developer where already duplicated.
- Dissolve `image` (8): move `image-info` + `image-color-extractor` to Forensics; delete the rest.
- Dissolve `ai` (5): move Log Analyzer + YARA Helper to Forensics; delete TOON pair + Prompt Cleaner.
- Delete filler: Lorem Ipsum, Slug, Fake Data generators; Markdown Table (developer); Latency Calculator, Network-Speed Converter, TLS Version Checker (networking — misleading name, not a live check); custom LZ pair (non-interoperable `lz-*`); `eth-checksum` (fold into Ethereum Validator); `hd-wallet-derivation` (explain-only trivia).
- Dedupe Math (`percentage-calculator`, `scientific-notation`, `unit-converter` duplicate Converters) and Text micro-tools (6 line tools → one mode-select tool).
- Merge Hash (29 pages → one Hash tool with algorithm select incl. HMAC) and encode/decode pairs in Encoding/Cipher into direction-toggle tools.
- **Gate:** redirect map tested (old URLs land on successors), catalog counts/docs updated, `npm run check` green. Accept the SEO trade-off explicitly: workflow density over per-operation pages.

**Execution inventory (generated 2026-12-12, reference counts per tool id across src/tests/e2e/docs):**
Most candidates are referenced only by their own definition (`src=1`) plus their category e2e spec — deletions are clean. Exceptions needing care: `lorem-ipsum` (src=6, generator dashboards/utils), `slug-generator` (src=4), `fake-data-generator` (src=3), `barcode-generator` (src=5, dashboard + symbology handling) — delete their dashboard/utils files with the tools. `hex-to-rgb`/`rgb-to-hex` (src=2) are referenced by other color tools being deleted together.

- **3a deletions (46 tools):** converters category (11), color category (11), image delete 6 (`image-format-converter`, `image-resizer`, `image-compressor`, `image-transform`, `image-grayscale`, `image-invert`), ai delete 3 (`toon-to-json`, `json-to-toon`, `prompt-cleaner`), generators filler 4 (`lorem-ipsum`, `slug-generator`, `fake-data-generator`, `barcode-generator`), `markdown-table`, networking 3 (`latency-calculator`, `network-speed-converter`, `tls-version-checker`), compression `lz-compress`/`lz-decompress`, blockchain 2 (`eth-checksum` → successor `ethereum-validator`, `hd-wallet-derivation`), math dupes 3 (`percentage-calculator`, `scientific-notation`, `unit-converter`).
- **3a moves (same ids, URLs unchanged):** `image-info`, `image-color-extractor` → forensics; `log-analyzer`, `yara-helper` → forensics. Categories 20 → 16, tools 358 → 312.
- **Redirects:** every deleted id gets a `next.config.ts` redirect: successor tools where one exists (`eth-checksum` → `/tools/ethereum-validator`), otherwise `/`. Moved tools keep their ids, no redirect needed.
- **e2e:** delete `converters.spec.mjs`, `color.spec.mjs`, `ai.spec.mjs`; trim image cases from `workbench.spec.mjs` (keep `image-info`/`image-color-extractor` cases).
- **3b merges (separate commit):** Hash pages → one Hash tool; Encoding/Cipher pairs → direction-toggle tools; Text line micro-tools → one mode tool. Redirects from every merged page to its successor.
- **Gate:** grep shows zero references to deleted ids outside redirects/docs history; `npm run check` green; sidebar shows 16 categories.

**Status 3a:** implemented (46 deletions, 4 moves, redirects for every deleted id — `eth-checksum` → `/tools/ethereum-validator`, others → `/`). Categories 20 → 16, tools 358 → 312. Executed before merges so Phase 3b (Hash/pair merges) lands as its own commit.

## Phase 4 - Format pack (implemented)

Protobuf decode (wire-format → JSON tree), CBOR decode, MessagePack decode (dependency `@msgpack/msgpack` already present but unused), generic ASN.1 DER decode tree, Luhn credit-card validator, IBAN validator, multi-format date/time parser (any log timestamp → epoch + UTC). All via existing parser libraries where possible; bounded input sizes; malformed-input tests per format.

**Status:** implemented (executed before Phase 3 by design — additive before destructive). Decoders are scratch implementations in `src/toolkits/parsers/binary-formats.ts` (Protobuf wire format, RFC 8949 CBOR, DER TLV tree); MessagePack via the existing `@msgpack/msgpack` dependency. Luhn/IBAN/date-time are Developer validators. Tests: `tests/format-pack.test.ts`.

## Phase 5 - Crypto-forensics and JWT depth (implemented)

RSA attack helpers for CTF/forensics: Pollard-rho + Fermat factorization, Wiener's attack, common-modulus and Håstad broadcast (BigInt, bounded ranges, honest limits). JWT additions: JWKS paste-to-verify, offline HMAC secret dictionary check (capped wordlist input, no network). RSA helpers vs `node:crypto`/known-vector fixtures.

**Status:** implemented. Math gains `factorize-number` (trial division + Fermat + Brent Pollard rho, probable-prime reporting), `wiener-attack`, `common-modulus-attack`, and `hastad-attack` (CRT + exact integer root, e=3). JWT gains `jwks-verify` (kid selection over RSA/EC keys, private components stripped) and `jwt-secret-dictionary` (offline HMAC check over the original signing input, 5,000-candidate cap). Tests: `tests/rsa-jwt-depth.test.ts`.

## Phase 6 — Payload UX for security cheatsheets (planned)

For all 34 cheatsheets in `SecurityCheatsheetDashboard`: payload search/filter, copy-as encodings (raw/URL/Base64/hex/HTML-entity/JSON/shell), copy-filtered/export (Markdown/JSON), pinned payloads in localStorage. Raw copy stays primary; transformed copies labeled as encodings, not tested payloads.

## Phase 7 — PCAP parser, staged (planned, largest)

Stage 1: classic pcap + pcapng global headers, packet list (time, src/dst, length, protocols). Stage 2: Ethernet/IPv4/IPv6/TCP/UDP dissection, DNS/HTTP/TLS client-hello hints. Stage 3: flow summary + stream export. Client-side only, capped file sizes, fixture pcaps generated in tests. CyberChef has no PCAP support — this is a genuine blue-team differentiator; do it after Phases 1–6.

---

## Execution order and release discipline

1. Phases 1–2 (parity + workflow) ship next; version bump when published.
2. Phase 3 cleanup in one dedicated commit with redirects — never mixed with feature commits.
3. Phases 4–7 each land with tests + catalog fixtures + docs in the same change; `npm run check` green at every phase boundary.
