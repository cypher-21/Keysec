<p align="center">
  <img src="public/icons/icon-512.png" width="96" alt="KeySec logo">
</p>

<h1 align="center">KeySec</h1>

<p align="center">
  A browser-local cryptography and developer workbench — <strong>318 tools, zero server-side processing</strong>.
</p>

<p align="center">
  <a href="https://keysec.in"><strong>Live site</strong></a> ·
  <a href="https://github.com/cypher-21/Keysec">GitHub</a> ·
  <a href="#tool-categories">Tool categories</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/security.md">Security model</a> ·
  <a href="LICENSE">MIT License</a> ·
  <a href="package.json"><strong>v1.11.0</strong></a>
</p>

---

KeySec is a client-side workbench for hashing, encoding, encryption, parsing, forensics, and security analysis. Every tool runs entirely in your browser: inputs are never sent to a server, there is no telemetry, no account system, and no third-party API calls during execution. The full application is pre-rendered as static pages, works offline after an opt-in download, and can be self-hosted with the included Dockerfile.

The catalog is defined by a single registry (`src/core/registry.ts`) — **16 categories, 318 tools** — and every tool is a stateless function returning a structured result that stays valid as plain text for copy, download, and recipes.

## Screenshots

<p align="center">
  <img src="docs/images/home.jpg" width="900" alt="KeySec home page with search, category stats, and the open-source GitHub star prompt">
</p>

<p align="center"><em>Home — paste anything into Magic, search 318 tools across 16 categories, or build a recipe.</em></p>

<p align="center">
  <img src="docs/images/tool-base64.jpg" width="900" alt="Base64 Encode tool converting Hello, KeySec! to SGVsbG8sIEtleVNlYyE= with auto-run enabled">
</p>

<p align="center"><em>A tool page — instant auto-run, with download, export, share, and copy actions.</em></p>

<p align="center">
  <img src="docs/images/recipes.jpg" width="900" alt="Recipe Builder empty state with create, auto-bake, and share & export cards">
</p>

<p align="center"><em>Recipe Builder — chain tools into reusable multi-step pipelines.</em></p>

## Features

- **318 tools across 16 categories** — hashes, encodings, ciphers, compression, JWT, parsers, generators, password hashing, certificates, blockchain, color, developer utilities, math, converters, image tools, networking, text, AI helpers, forensics, and web-security cheatsheets.
- **100% client-side execution** — tools run in dedicated Web Workers (with cancellation and deadlines); DOM-dependent image tools run on the main thread. Nothing is uploaded.
- **Recipes** — chain tools into multi-step pipelines (decode layers, transform repeatedly) with live execution, auto-bake, shareable links, and JSON export/import. Source text, files, and secrets are excluded from sharing by default.
- **Visual + plain-text output** — structured results (tables, reports, dashboards, cheat-sheet cards) render visually, with a plain-text view that remains safe for clipboard, downloads, and recipes.
- **Search everywhere** — `Ctrl+K` / `Cmd+K` command palette, category sidebar, favorites, and recent tools.
- **Investigation tools** — guided decoding, indicator extraction and defang/refang, email-header and HAR inspection, forensic timestamps, file triage, and Sigma structure checks.
- **Offline-capable** — opt in at `/offline`; the production build generates a release-specific manifest. A locally hosted install is the most durable offline option.
- **Light & dark themes**, keyboard shortcuts, and URL-encoded tool state (`?config=…`) for shareable configurations.

## Tool categories

| Category | Tools | Highlights |
|---|---:|---|
| Hash Functions | 30 | SHA-1/2/3, MD4/5, BLAKE2/3, Keccak, Whirlpool, xxHash, CRC, HMAC (any algorithm), hash identification |
| Encodings | 44 | Base64/32/36/58Check/85, Hex, URL, HTML, Binary, ASCII, Morse, Brainfuck, UUEncode, Quoted-Printable, Unicode, byte conversions |
| Ciphers | 34 | Caesar/ROT, Atbash, Vigenère, Rail Fence, Playfair, Hill, XOR, AES, DES, Triple DES, RC4, Rabbit, OpenSSL enc, brute-force & frequency analyzers |
| Compression | 10 | Gzip, Zlib, Raw Deflate, Brotli, LZ (paired compress/decompress) |
| JWT | 9 | Interactive debugger, encoder, RS256/ES256/JWKS verification, HMAC secret dictionary check, JWK ⇄ PEM converters |
| Parsers | 34 | Full JSON/YAML/XML/CSV/TOML conversion matrix, validators, Protobuf/CBOR/MessagePack/ASN.1 decoders, type detection |
| Generators | 14 | UUID, CUID2, Snowflake, ULID, passwords, API keys, QR/barcode, TOTP, fake data |
| Password Hashing | 8 | bcrypt, Argon2id, scrypt, PBKDF2 — hash & verify, PHC-string output, OWASP-aligned defaults |
| Certificates & Keys | 17 | RSA/ECDSA/ECDH/Ed25519 keygen, sign/verify, encrypt/decrypt, X.509 parsing, SSH keys, ChaCha20 |
| Blockchain | 8 | Bitcoin/Ethereum/Solana validation, EIP-55, BIP39, HD-path info, Wei/Gwei/ETH conversion |
| Developer Tools | 15 | Diff viewer, minifiers, beautifier, SQL formatter, JSON Schema validator, regex explainer, ULID, INI/ENV parsers, timestamps, Luhn/IBAN validators, date/time parser |
| Math & Calculations | 11 | Big-number & modular arithmetic, matrix, bitwise, Boolean algebra, RSA validation & attack helpers (factorization, Wiener, common-modulus, Håstad) |
| Networking | 21 | CIDR/subnetting, URL & HTTP builders, IP/MAC tools, DNS parsing, port/status/content-type lookups, TLS checker |
| Text Utilities | 15 | Case conversion, analysis, regex tester, line tools, extractors, Levenshtein distance, charset detection |
| Forensics & Binary | 22 | Hex editor, magic bytes, strings, file hashes, entropy, PE/ELF/Mach-O parsers, EXIF, QR/barcode readers, investigation tools |
| Security Testing | 34 | XSS, SQLi, NoSQL, GraphQL, LDAP, XPath, XXE, SSTI, SSRF, LFI, command injection, deserialization, prototype pollution, CORS, CSRF, clickjacking, host-header, file-upload, OAuth/OIDC, SAML, CSP, WAF, API BOLA/BFLA, race conditions, DOM clobbering, HPP, cache deception, session fixation, reverse shells — informational cheatsheets for authorized testing only |

See the [full toolkit catalog](docs/toolkits.md) for the per-tool inventory.

## Quick start

Requires **Node.js 24** and npm.

```sh
npm ci            # install dependencies
npm run dev       # development server (Turbopack)
npm run check     # lint + typecheck + tests + production build
npm start         # serve the verified production build
```

### Self-hosting with Docker

```sh
docker build -t keysec .
docker run --rm -p 3000:3000 keysec
```

The server delivers pre-rendered pages and static assets only — it never executes tools or stores inputs. Serve over **HTTPS** outside localhost: WebCrypto, workers, and service workers require a secure context.

## Privacy & security model

- All computation happens locally. Most tools run in a dedicated worker that is terminated on cancellation or deadline.
- Share links carry only public settings in the URL fragment. Source text, files, secrets, and results are excluded from recipe sharing, export, and persistence by default; local preferences and sanitized recipes live in `localStorage`.
- Recipe names/descriptions *are* retained — never put secrets in them.
- Hosting infrastructure still receives ordinary page/asset requests, exactly like any website.

Read the precise boundaries in [`docs/security.md`](docs/security.md) and the in-app privacy page.

## Correctness & known limits

KeySec earns trust through demonstrable correctness, not tool counts:

- Standardized **SHA3** and **Keccak** are separate algorithms and are kept distinct.
- Argon2id, scrypt, PBKDF2, and bcrypt use real implementations with bounded parameters; KDF results include salts and parameters needed to reproduce and verify them.
- Bitcoin validation covers Base58Check and Bech32/Bech32m; Ethereum validation checks EIP-55. Address existence and ownership are never checked.
- **Brotli** requires native browser support and fails explicitly when unavailable — it never silently substitutes another format.
- Analysis tools report candidates and observations, not verdicts: email tools report supplied headers without verifying SPF/DKIM/DMARC, Sigma checks are structural, and the YARA helper generates rule text without compiling or scanning.
- Security cheatsheets are informational (`informational: true`, not recipe-compatible) and intended for authorized testing only.
- Recipes preserve binary output as bytes; insert an explicit byte-conversion step before any text-only operation.

Regression tests cover critical algorithms, malformed inputs, execution/privacy contracts, worker lifecycle, and analysis fixtures — they are not a complete cryptographic audit or exhaustive validation of every tool and option. See [`docs/verification.md`](docs/verification.md).

## Development

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run check` | ESLint + TypeScript + Vitest + static production build |
| `npm run test` | Vitest regression suite |
| `npm run lint` | ESLint only |
| `npm run typecheck` | `tsc --noEmit` (app + tests) |
| `npm run test:browser` | Playwright end-to-end suite |
| `npm start` | Serve the production build |

CI (`.github/workflows/check.yml`) runs `npm run check`, the Playwright suite on Chromium, and a high-severity dependency audit on every push and pull request.

**Stack:** Next.js (App Router + Turbopack), React, TypeScript (strict), Tailwind CSS 4. Fonts use system stacks; the build downloads nothing at build time.

New tools must be deterministic, client-side only, and follow the registry/toolkits conventions — start with [`AGENTS.md`](AGENTS.md) and [`docs/development.md`](docs/development.md), and add independently sourced correctness fixtures for standards-based operations.

## Documentation

- [`docs/toolkits.md`](docs/toolkits.md) — complete 318-tool catalog by category
- [`docs/architecture.md`](docs/architecture.md) — routing, rendering, and component architecture
- [`docs/development.md`](docs/development.md) — tool-authoring guide
- [`docs/security.md`](docs/security.md) — threat model and privacy contracts
- [`docs/recipes.md`](docs/recipes.md) — Recipe Builder engine and pipeline compatibility
- [`docs/verification.md`](docs/verification.md) — what is verified, and what is not
- [`docs/roadmap.md`](docs/roadmap.md) — product direction and deliberate limits
- [`docs/competitive-roadmap.md`](docs/competitive-roadmap.md) — phased plan to compete on security-workflow depth (Magic-first UX, crypto parity, cleanup, format pack, PCAP)

## Contributing

KeySec is **free and open source (MIT)** — contributions from everyone are welcome. If KeySec is useful to you, please ★ star the repository on [GitHub](https://github.com/cypher-21/Keysec); it helps others discover the project.

1. Fork the repository and create a branch.
2. Make your change following `AGENTS.md` conventions (client-side only, shared input coercion, semantic Tailwind tokens).
3. Run `npm run check` — it must pass.
4. Open a pull request describing the change and how it was verified.

## License

[MIT](LICENSE) © 2026 cypher-21.
