# Security and privacy model

KeySec performs tool computation in the browser. This is a local-processing design, not a cryptographic zero-knowledge protocol or a guarantee against a compromised browser, host or dependency.

## Execution boundary

`src/core/execution.ts` is the entry point used by the shared tool UI and recipe engine. Inputs pass through `prepareInputs`. Most computations run in a dedicated module worker. Cancellation and deadlines terminate the worker; unsupported worker environments fail explicitly. DOM-dependent image operations run on the main thread and cannot be forcibly interrupted by JavaScript timers. Files and strings have explicit size limits. Streaming decompression stops after 32 MiB of output. These limits reduce risk; they do not prove a strict upper bound on all library allocations.

`wrapTool` catches errors and clears asynchronous timeout timers. It does not claim to interrupt synchronous work. Tool implementations must not add external fetches, analytics or remote analysis. Worker module loading and application asset caching are same-origin infrastructure requests, not data uploads.

## Cryptography

SHA-3 uses standardized FIPS 202 implementations; Keccak remains separately named. Argon2 and scrypt use hash-wasm. KDF results disclose salt encoding, cost and output encoding. BCrypt rejects passwords exceeding its 72-byte limit instead of silently truncating. Blockchain validators check checksums, payload lengths and supported networks; they do not check account existence.

API-key randomness fails if secure randomness is unavailable and uses rejection sampling. CUID2 delegates to its maintained library with an explicitly supplied CSPRNG. MD5, SHA-1 and historical ciphers are interoperability/learning tools, not recommendations for new security systems.

## Data lifetime

Source input and results live in component/worker memory. Workers are terminated after each job. JavaScript cannot guarantee secure memory zeroization. The recipe engine does not retain an unbounded execution history or mutate recipe definitions with results.

Saved/exported/shared recipes contain a versioned allowlisted schema. They omit tool functions, results, source text, files and sensitive parameters. Text settings are private unless explicitly marked shareable. Names and descriptions are user-authored and retained. Result downloads intentionally contain results; inspect them before sharing.

Share links use fragments, which are not sent in HTTP requests. Fragments remain visible to recipients, browser history and page scripts. Legacy query links are read for migration, stripped from the address bar, and sanitized; the initial request may already have reached hosting infrastructure. Remove old sensitive links from bookmarks and logs where applicable.

LocalStorage contains preferences, favorite/recent tool IDs and sanitized saved recipes. The privacy page offers a control to clear KeySec local data. Service-worker caches contain application routes/assets, not arbitrary input-bearing query requests.

## Hosting and CSP

Production CSP blocks general JavaScript eval but permits WebAssembly compilation. Inline scripts remain permitted for statically generated Next.js hydration and JSON-LD; this is a documented limitation, not a strict script-injection boundary. `connect-src 'self'` permits same-origin connections and is not proof that data cannot leave a browser. No third-party fonts are needed.

The hosting operator can receive IP addresses, request paths and ordinary connection metadata. HTTPS is required outside localhost. Review headers when deploying to a different hosting platform. Next.js security updates matter even when tool execution is local.

## Offline

Visited clean navigation routes and assets are cached. `/offline` downloads the production manifest's routes and assets with bounded concurrency. Client navigation switches to full HTML navigation when the browser reports offline. Browser storage eviction, incomplete downloads and inaccurate online-state reporting remain limitations. Verify the intended tools after disconnecting; use a local installation for durable availability.

## Verification and disclosure

Tests establish specific properties and known-answer results, not an independent security certification. Run `npm run check` and `npm audit`. Report security issues privately through the project's GitHub security advisory channel; avoid including real secrets or confidential files in issue reports.
