# Verification record — 17 November 2026

## Automated acceptance

- `npm run check`: **passed**. ESLint, application and test TypeScript checks, Vitest, production build, and offline manifest generation.
- Regression suite: 33 tests across six files.
- Independent crypto comparisons: SHA3-256/512 against Node/OpenSSL; scrypt against Node/OpenSSL with multiple cost settings; Argon2id against the separate noble implementation and a fixed expected result; PBKDF2 against Node using the serialized salt and parameters.
- Address fixtures: EIP-55, corrupted Base58Check, witness-version checksum mismatches and decoded Solana length.
- Shared contracts: explicit recipe inputs, unique registry IDs, byte preservation, rejection of implicit binary/text conversion, strict validation, secret-free recipe serialization and bounded portable recipe import.
- Execution: worker cancellation/deadlines, no silent main-thread fallback, native-file adaptation, timer cleanup, secure randomness failure, and debounce cancellation races.
- Analysis fixtures: indicators, decoding, exact timestamps, email headers, HAR redaction, Sigma structure and local file triage.
- Service-worker tests: query/external/non-GET exclusion, cached navigation after network failure, namespaced cache cleanup and manifest download.
- Production build: all routes static or statically generated, including the home page; 308 tool routes. Offline manifest includes 312 routes and the release assets.
- Dependency audit after updates: zero known vulnerabilities reported. This is an advisory snapshot, not proof of dependency safety.

## Production browser checks performed

A production Next.js server was started locally. The initial sandboxed server could not be reached by the browser; restarting outside the network sandbox resolved this.

1. `/tools/sha3-256` returned the standard SHA3-256 digest of `abc` through the browser worker.
2. `/tools/argon2` returned `a8b9a5e5c6ea1403ba63154786b4811cfd1459dc6b23190d70cf1a317ddb9735` for `password` / `somesalt`, with time cost 3, memory 4096 KiB and parallelism 1. The JSON retained the algorithm, salt and parameters. This also exercised WebAssembly under the production CSP.
3. The investigation hub rendered its task groups and links. Guided Decode displayed `Hello` for `SGVsbG8=` with the `Base64 → UTF-8` path and a candidate-use control.
4. Offline preparation completed its 364-resource download for the tested build. The server was then stopped and a separate HTTP request confirmed it was unavailable. The cached SHA3-256 route reopened and computed the expected digest again, exercising cached HTML, JavaScript and worker loading.
5. HTTP verification returned status 200 and the intended CSP, including same-origin workers and WebAssembly support without general `unsafe-eval`.

The owned production server was stopped after verification. Later source changes covered debounce cancellation, descriptive text and test configuration; those are covered by the final automated check rather than an additional full browser pass.

## Scope and remaining limits

This is targeted regression coverage, not an exhaustive audit of all 308 tools or every parameter. Cross-browser/mobile layout, every image upload path, recipe UI interactions and Docker execution have not received a complete end-to-end test in this session. CI configuration is present but has not run on a remote host.

Native Brotli support is browser-dependent and fails explicitly when unavailable. DOM-dependent image operations cannot be forcibly interrupted by worker termination. Email authentication is reported from supplied headers, Sigma validation is structural, and YARA assistance does not execute a detection engine. Portable operation arrays support only the documented text operations. Browser cache eviction and inaccurate online-state reporting remain offline limitations.

A release should receive representative user testing and broader browser coverage. Publishing and user recruitment were not performed.
