# KeySec reliability and analysis implementation plan

## Scope and acceptance gates

This work follows the November 2026 review. Correctness and privacy precede new features. All tool computation remains local. No silent algorithm substitutions, cloud analysis, or external lookups are permitted.

1. **Correctness**: real Argon2/scrypt, explicit SHA-3/Keccak, checksum validation, portable KDF results, genuine Brotli or explicit unsupported errors, secure randomness. Gate: independent vectors and negative cases.
2. **Shared contracts**: declared primary inputs and data types, shared validation, isolated worker execution with termination, safe share/export/storage schemas, native file handling, bounded processing. Gate: regression tests through the common execution and recipe paths.
3. **Analysis workflows**: IOC extraction, bounded guided decoding, forensic timestamps, email headers, HAR inspection/redaction, file triage, Sigma structural validation and honest YARA assistance. Gate: fixture tests, useful structured metadata and portable output.
4. **Delivery quality**: offline startup, reproducible builds, self-host instructions, CI, corrected claims and consistent branding. Gate: `npm run check`, browser checks where available, explicit documentation of remaining limitations.

## Design decisions

- Tool metadata declares pipeline input and execution environment; runtime code does not guess by tool name.
- Text and bytes are distinct. Conversion must be explicit or lossless; binary is never silently decoded with replacement characters.
- Sensitive inputs are excluded from share/export/persistence by default. Share links use fragments. Legacy query links are read only for migration and removed from the address bar.
- Native File objects are retained; adapters supply binary data to legacy forensic functions at their boundary.
- Computational timeouts terminate workers; Promise timeouts alone are not advertised as cancellation.
- Standards, independent implementations and malformed fixtures establish correctness, not round trips alone.
- New analysis tools report observations and limitations, not unsupported security verdicts.

## Progress

- [x] Correct algorithms, validators, KDF serialization, randomness
- [x] Shared execution, validation, recipe and file contracts
- [x] Privacy-safe sharing and persistence
- [x] Analysis workflows and interoperability
- [x] Offline/build/CI/documentation
- [x] Final verification and review

Verification details and explicit coverage limits are recorded in [verification.md](verification.md). Checked items mean the implementation gates above were addressed; they do not imply an exhaustive audit of the catalog.

## External follow-up

Recruiting users, measuring repeat usage, publishing a release, and deciding on a future CLI require real-world follow-up. Cloud AI, reputation APIs, accounts, and active scanners remain deferred as recommended in the review.
