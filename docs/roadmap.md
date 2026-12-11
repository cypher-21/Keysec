# Product direction and remaining work

KeySec is a browser-local analysis workbench. It should earn trust through demonstrable correctness and useful workflows rather than tool counts or unsupported competitor comparisons.

## Implemented direction

The reliability implementation introduces real KDFs, standardized SHA-3, checksum-aware address validation, a shared validated worker runner, explicit pipeline inputs/bytes, privacy-safe recipe serialization, native file handling, safe randomness, production offline preparation and regression tests. The investigation hub groups guided decoding, IOC extraction, timestamps, email headers, HAR summaries, file triage and Sigma structure checks.

See `implementation-plan.md` for acceptance gates and `verification.md` for completed checks. A passing build is not evidence that every algorithm or option has been audited.

## Deliberate limits

- Native Brotli support varies; unsupported browsers receive an error, never a substitute format.
- Email analysis reports supplied headers; it does not independently verify SPF/DKIM/DMARC or parse all MIME bodies.
- Sigma checks are structural. YARA assistance is rule generation, not a compiler or scanner.
- Portable operation arrays can be imported for four text conversions.
- DOM-dependent image tools run on the main thread; a browser cannot forcibly cancel their synchronous work.
- CSP retains inline scripts for static Next.js hydration. Local processing is not a zero-knowledge security guarantee.
- Offline reliability depends on completed downloads, browser storage and online-state reporting. Durable offline use is best served by a local installation.

## Next product validation

Recruit a small group of learners, SOC analysts and developers. Observe them completing realistic decoding, indicator-extraction and file-triage tasks. Record completion, uncertainty, repeated use and missing steps without collecting tool input. Improve workflow evidence and explanations before adding more algorithms.

Broader recipe interoperability, a headless library/CLI and full detection engines require demonstrated demand and their own implementation plans. Cloud AI, remote reputation services, account systems and active scanning remain deferred to preserve the local-processing model. Publishing, deployment operations and user recruitment are separate human follow-up tasks.

The security-audience competitive plan (Magic-first workflow, crypto parity, cleanup/merges, format pack, RSA/JWT depth, payload UX, and staged PCAP parsing) is tracked in [competitive-roadmap.md](competitive-roadmap.md).
