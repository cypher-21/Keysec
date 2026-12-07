# KeySec

A browser-local security analysis workbench for understanding data, composing transformations, and inspecting files.

Start with **Investigate** for guided decoding, indicator extraction, email headers, HAR summaries, file triage, forensic timestamps, and Sigma structure checks. Individual tools remain available through search and the category browser. The registry in `src/core/registry.ts` is the source of truth for the catalog.

## Run locally

Use Node.js 24 and npm. Install dependencies with `npm ci`, run `npm run dev` for development, or run `npm run check` followed by `npm start` for a verified production build. The check command runs ESLint, TypeScript, regression tests and static route generation. Fonts use system stacks; the build does not download Google Fonts.

```sh
npm ci
npm run check
npm start
```

For self-hosting, build the included Dockerfile and map port 3000. HTTPS is required outside localhost for WebCrypto, workers and service workers. The Next.js server serves pre-rendered pages and static assets; it does not execute user tools or store tool inputs.

```sh
docker build -t keysec .
docker run --rm -p 3000:3000 keysec
```

## Processing and privacy

Tool computation stays in the browser. Most tools run in a dedicated worker, which is terminated on cancellation or deadline. DOM-dependent image tools run on the main thread. Input validation is shared by standalone tools and recipes.

Share links contain public settings in URL fragments. Source text, files, secrets and execution results are excluded from recipe sharing, export and persistence by default. Recipe names and descriptions are retained: do not put secrets in them. Explicit result downloads contain the displayed output. Local preferences and sanitized saved recipes use localStorage. Hosting infrastructure still receives ordinary page and asset requests. See `docs/security.md` and the in-app privacy page for the precise boundaries.

Offline access is opt-in at `/offline`. The production build generates a release-specific manifest. Download it while connected and verify reopening before disconnecting. After a release, close all KeySec tabs and reopen before preparing the new offline cache. Browser cache eviction can remove offline assets. A locally hosted installation is more durable.

## Correctness and limits

- Standardized SHA3-256/SHA3-512 and Keccak-256 are separate algorithms.
- Argon2id and scrypt use real implementations, with bounded parameters. KDF JSON results include salts and parameters.
- Bitcoin validation checks Base58Check or Bech32/Bech32m witness encodings. Ethereum validates EIP-55 using Keccak. Address existence and ownership are not checked.
- Brotli requires native browser support and fails explicitly if unavailable. It never substitutes gzip.
- CUID2 uses the maintained CUID2 library with a required cryptographic random source.
- Analysis tools report candidates and observations, not malware verdicts or independently verified email authentication.
- Sigma assistance checks basic structure only. The YARA helper generates rule text; it does not compile or scan.
- Recipes preserve binary output as bytes. Use explicit byte conversion operations before a text-only operation.
- Portable JSON imports support four documented text operations with default arguments; unsupported operations/options fail explicitly.

Regression tests cover critical algorithms, malformed inputs, contracts, privacy serialization, worker lifecycle and analysis fixtures. They do not constitute a complete cryptographic audit or exhaustive validation of every tool and option.

## Development

Read `AGENTS.md`, `docs/development.md`, `docs/recipes.md` and `docs/security.md`. Add independently sourced correctness fixtures for new standards-based operations. CI runs `npm run check` and a high-severity dependency audit.

The implementation plan and acceptance gates are in `docs/implementation-plan.md`. Product follow-up and known verification limits are recorded in `docs/roadmap.md`.
