# Per-tool implementation plan

Work in registry order: Hash, Encoding, Cipher, Compression, JWT, Parsers, Generators, Password Hashing, Certificates, Blockchain, Color, Developer, Math, Converters, Image, Networking, Text, AI, Forensics, and Security.

For each tool, complete three checks before marking its category verified:

1. **Inputs and controls.** Identify the required data, units, defaults, and options. Check that labels, error messages, and actions remain reachable in narrow and short layouts.
2. **Operation and output.** Run an independent known answer and an invalid or boundary case. Preserve the authoritative result and put optional explanation in its own presentation. Check whether the default output matches what users expect to copy.
3. **Browser workflow.** Exercise real controls, validate the visible result, and compare the download with the reference wherever the tool exposes a download. Exercise manual and automatic execution where relevant.

## First category: Hash

- Fixed digests and checksums: display copyable hex, and check each algorithm against a known answer.
- HMAC tools: mask the key field, check output against Node, and keep private form inputs out of report exports.
- SHAKE and BLAKE3: make the adjustable unit and valid increments clear. Check non-default output lengths.
- Hash Verify: check matching and nonmatching input separately from invalid digests.
- Hash Identifier: show candidates and explain that matching the string shape does not confirm the algorithm.
- CRC32 and NTLM: use the correct input bytes, with Unicode fixtures that expose encoding errors.
- Responsive layout: stack panes when the available space is narrow or short. Verify that RSA parameters remain reachable with a generated key below them.

Reference fixtures use Node crypto/zlib, separate Noble implementations, OpenSSL legacy digests, or fixed algorithm check values. Every tool has an entry in `tests/fixtures/hash-answers.json`. Browser and catalog coverage remain separate in the verification report.

## Second category: Encoding

- Check all 44 registered Encoding tools with an independently derived or hand-calculated example. Browser checks compare the preview and downloaded output, including raw binary files and a decoded image.
- Hex, binary, octal, and decimal text conversions use UTF-8 bytes. ASCII rejects values outside its 7-bit range. With no delimiter, binary uses eight digits per byte, hex uses two, and decimal and octal use three. To work with arbitrary bytes, use the dedicated Bytes tools.
- Base32 and ASCII85 use byte input and validate decoding. Base36 preserves leading zero bytes. Base58Check verifies the checksum before decoding text. Unicode decoding rejects malformed and surrogate code points.
- An MD5 browser regression verifies that editing in Auto mode keeps the result panel in the same position and never inserts a previous-result label.

## Third category: Cipher

- Check all 28 Cipher tools against a known answer. Use Node/OpenSSL for AES and DES, a fixed RC4 vector, and hand-calculated classical cipher examples. Use the same expected results in the browser and compare downloads byte for byte.
- Fix uneven rows in Columnar Transposition, reject invalid Hill matrices and incomplete blocks, and preserve real X characters when decoding Playfair. Playfair retains filler letters because ciphertext cannot distinguish them from plaintext letters.
- XOR uses UTF-8 bytes and exposes separate text-to-hex and hex-to-text operations. RC4 supports raw keys alongside the legacy passphrase format.
- AES, DES, and RC4 encryption start with Auto off. Verify explicit Run, malformed input handling, and raw downloads.
- Frequency and key-length analysis use CSV for copy and download. The preview presents context separately. The key-length match score measures how close each result is to the expected index for English.
- Polybius rejects incomplete or out-of-range coordinates. A1Z26 uses two digits per letter when no delimiter is selected, and decodes punctuation adjacent to numbers.

## Fourth category: Compression

- Check Gzip, zlib, raw Deflate and Brotli against Node's codecs in both directions. Each compressor returns Base64. Each decompressor offers UTF-8 text or raw bytes. Zlib Inflate expects the zlib wrapper. Use Raw Inflate for a headerless stream.
- Check both KeySec LZW tools against hand-calculated dictionary codes, and check legacy decoding separately.
- Exercise all ten tools on their production routes. Compare the downloaded output, including binary data and text with Unicode, blank lines, backslashes and separators. Check recovery from a UTF-8 error by selecting raw bytes on a phone-width page.
- Brotli falls back to a bundled WebAssembly codec when native support is unavailable. Its decoder reads in chunks and enforces the same 32 MiB output limit as the native path.

## Fifth category: JWT

The RSA and ECDSA verifiers return a JSON object with `signatureValid` and, on success, `payload`. Expiration is reported independently of signature validity, starting at the exact expiration time. PEM-to-JWK conversion exports the key material without assigning an algorithm or usage policy absent from the PEM.

- Check all 7 registered JWT tools (`jwt-decode`, `jwt-encode`, `jwt-interactive`, `jwt-rs256-verify`, `jwt-es256-verify`, `jwk-to-pem`, `pem-to-jwk`) against independently generated `node:crypto` tokens and keys.
- `jwt-decode` strictly validates Base64URL segments, fatal UTF-8, and JSON objects, keeps pure JSON as the authoritative output, and explicitly labels the preview as decoded-only with signature verification not performed (or `alg: none` unsecured).
- `jwt-encode` and `jwt-interactive` encode Unicode payloads via UTF-8 before Base64URL, wire up the `UTF-8` / `ASCII` / `Base64` secret encoding selector, enforce supported HMAC header algorithms, and disable copying unsigned drafts. `jwt-interactive` verifies pasted tokens against their raw `header.payload` bytes without mutating the token and clearly distinguishes decoded-only, verified, invalid signature, and `alg: none` states.
- `jwt-rs256-verify` and `jwt-es256-verify` enforce algorithm/curve matching (`RS256`, `ES256`/`ES384`/`ES512`), reject private keys and wrong key types, withhold unverified claims when signature verification fails, and handle `exp`/`nbf`/`iat` numeric claims cleanly (including `0`).
- `jwk-to-pem` and `pem-to-jwk` separate metadata into `artifactResult` so copy, download, and recipe steps (`pem-to-jwk` ↔ `jwk-to-pem`) receive pure PEM or pure JWK JSON. Both mark key inputs as `sensitive` and exclude tokens, keys, and secrets from share links and exported input records.
- Browser checks cover all 7 tools on production routes, including desktop and phone-width (`390px`) layouts, downloads, clipboard copy, error recovery, share/export redaction, and a shared `pem-to-jwk -> jwk-to-pem` recipe.

## Sixth category: Parsers

- Exercise the production routes for all 13 parsers. Compare previews and downloaded bytes with expected results, enter malformed or empty input, then restore the valid input. Check parameter controls at phone width.
- JSON Formatter and JSON Validator preserve number spelling, escape sequences, duplicate keys and key order. XML Format preserves mixed text, CDATA and subtrees marked with `xml:space="preserve"`.
- XML to JSON keeps textual values and attributes as strings. Its default maps repeated elements to arrays. Select **Preserve node order** for mixed content where the relative order of text and child elements matters.
- JSON to XML honors custom root names and represents a top-level array with item elements. CSV to JSON retains its type-inference default and allows it to be switched off. JSON to CSV serializes nested cells as JSON.
- YAML and TOML conversion report numbers outside the supported JSON conversion range. Data Type Detection returns its ranked candidates as JSON, with the leading match in the preview.

## Seventh category: Generators

- Passwords, keys, identifiers, slugs, TOTP codes and generated text expose their values directly to copy, download and recipes. Fake records and analysis results use JSON. QR and barcode downloads use PNG and SVG respectively.
- Nine random or time-dependent generators start in manual mode. Users can enable Auto. TOTP exposes the setup secret separately from the generated code.
- Generator fixtures cover UUID namespace output, TOTP against Node crypto, Unicode entropy and slugs, API key length, barcode validation, and agreement between key representations. Browser fixtures exercise all 14 generator routes, including password and slug generation at phone width.

## Eighth category: Password Hashing

- All five tools start in manual mode and mask password input. The browser fixtures verify phone-width controls, downloaded results, bcrypt mismatch and the bcrypt UTF-8 byte limit.
- PBKDF2, Argon2id and scrypt download JSON with the salt, parameters and derived key. Fixtures compare the derived keys with Node crypto. scrypt now uses Noble after the previous engine disagreed with both Node and Python on a Unicode-salt fixture.
- Tool Share reads the same URL fragment it writes. Supported text tools offer explicit opt-in to include public source text and regenerate the result on open. JWT secrets and private key material remain excluded.

## Ninth category: Certificates

- All 17 tool implementations have a Node-backed correctness check. These cover public/private key agreement, RSA ciphertext interoperability, signature tampering, ECDH shared secrets, authenticated decryption and certificate fingerprints.
- The five key generators start in manual mode, display separate key blocks and expose individual downloads. SSH exports an authorized-keys public line as .pub and labels its PKCS#8 private key correctly.
- X.509 displays structured fields and computes SHA-256 over the decoded DER bytes. ECDH exports raw hex, and signature verifiers return VALID or INVALID.
- Six targeted browser checks cover the five key generators at phone width and the X.509 fingerprint. Dedicated controls and clipboard checks for the other eleven routes remain pending.

## Tenth category: Blockchain

- Wei conversion keeps exact BigInt arithmetic and rejects fractional wei. The output uses structured fields for all five units.
- Bitcoin validation accepts uppercase SegWit and enforces Bech32 versus Bech32m. Ethereum checksum handling accepts the uppercase hex prefix, and the checksum tool accepts bare hex. Solana checks the decoded length.
- BIP39 supports all five word counts, including 21. Generation starts in manual mode. Validation masks the phrase, checks the English word list and checksum, and reports no seed material.
- HD path parsing validates the BIP32 index range and apostrophe markers. It uses conventional field names for recognized BIP44, BIP49, BIP84, and BIP86 path purposes.
- Browser fixtures cover all eight routes, downloaded output, known address examples, valid and invalid checksums, and amount and child-index boundaries.

## Eleventh category: Color

- The shared color field and conversion utilities agree on three- and six-digit HEX values. RGB-to-HEX rejects fractional channels, and HSL output keeps two decimal places for round trips.
- The contrast checker shows AA and AAA outcomes for normal and large text using the unrounded ratio. Color adjustments, blends, complements, and palettes expose raw HEX output for clipboard and download.
- Tints and shades space HSL lightness between the source and its endpoint to avoid premature clipping. Actual RGB values may coincide near endpoints because of 8-bit quantization.
- Eleven browser fixtures check tool results, clipboard and file output at 390px, plus invalid HEX and RGB values, a failing contrast example, and distinct shades for red.

## Twelfth category: Developer

- JavaScript and CSS minification use Terser and CSSO. HTML removes eligible comments using parse5 source locations while preserving text and spacing. SQL formatting uses dialect-aware tokenization for Standard SQL, PostgreSQL, MySQL and SQLite.
- Copy and download deliver source code or ULIDs without report metadata. JSON formatting preserves the source lexemes. ULID batches use monotonic ordering and default to manual execution.
- Markdown tables preserve duplicate CSV header positions and include keys found in later JSON rows. INI merges repeated sections and handles prototype-like names safely. The .env parser recognizes export prefixes.
- Regex tests without the global flag return the first match. Unix timestamp conversion accepts negative whole seconds and returns structured date fields.
- Twelve browser tests exercise each route, including code literal preservation, raw downloads, an applicable diff patch and mobile-width controls.

## Thirteenth category: Math

- Percentage and Unit Conversion consume numeric form values directly. Undefined percentages and incompatible unit pairs return errors. Unit choices include area, volume, speed and time. Data units distinguish KB (decimal) from KiB (binary).
- Number Base Conversion parses directly to BigInt with whole-input validation. Scientific Notation retains all source decimal digits in its standard representation and rounds mantissas only to the selected precision.
- Modular inverse rejects non-coprime operands and handles negative inputs. RSA masks the prime fields, starts in manual mode and checks the exponent range alongside its probable-prime tests.
- Matrix input rejects malformed rows, uses scale-aware pivot tolerances and copies tab-separated numeric rows. Matrix operations use floating-point arithmetic. Boolean Algebra validates grammar before evaluating rows and previews a semantic truth table with Markdown available through Copy and Download.
- Ten browser fixtures exercise each route at phone width and compare clipboard text with downloaded output. Cases include exact integers above the safe JavaScript number limit, invalid Boolean syntax and a small invertible matrix.

## Fourteenth category: Unit Converters

- Conversion results export the value alone. The preview shows the input and unit names, uses significant digits to retain tiny nonzero results, and identifies US volume measures and average months or years.
- Decimal and binary data units use separate factors across Converters and Math. Shared definitions retain full conversion factors for pounds, US gallons, square feet, knots and kilometers per hour.
- Roman conversion validates canonical spelling and rejects partial decimal input. Scientific conversion shares the exact decimal parser with Math, uses significant digits when formatting scientific notation, and expands scientific input without a JavaScript Number round trip.
- Browser fixtures cover each converter at phone width, compare the visible result, clipboard and downloaded bytes, and include decimal versus binary units, a large exact decimal, an exponent rollover and malformed Roman input.

## Fifteenth category: Image Tools

- Conversion, resize, transform, compression, grayscale and invert share one Canvas encoding path. It verifies the encoded MIME type, measures the actual Blob size and composites transparent JPEG output against white. File decoding uses local object URLs.
- Resize and compression enforce whole-pixel dimensions and keep both axes at least one pixel. Compression reports when the new JPEG is larger. Filename generation handles extensionless uploads.
- Color extraction exports HEX values and reports when no sufficiently opaque pixels exist. Image Information keeps one structured report and labels file MIME as declared metadata.
- Eight browser fixtures inspect actual downloaded bytes, pixel changes, rotation, resizing and transparency at phone width. Twelve related browser workflows cover existing image, QR, barcode and EXIF use cases.

## Sixteenth category: Networking

- URL parsing preserves repeated query values and URL Builder accepts those arrays, encodes component delimiters and supports bracketed IPv6 hostnames. HTTP Request Builder exports the selected format, calculates UTF-8 body length and validates header syntax and framing.
- CIDR output distinguishes point-to-point links and single-address routes. DNS Simulator validates its supported record values and exports a zone line. MAC conversion preserves native 64-bit addresses and only shows possible 48-bit recovery when the modified EUI marker is present.
- Latency uses a one-way signal path and states its hop-delay assumption. The throughput calculator uses a decimal gigabyte and handles zero throughput. Port and status references distinguish missing entries from unassigned values. TLS is presented as an offline reference.
- Twenty-one production browser fixtures cover each route at phone width and compare downloads with clipboard output, including raw request bytes, subnet boundaries and invalid DNS values.

## Seventeenth category: Text Utilities

- Line operations preserve the terminal newline and use the first separator style of mixed input. CRLF behavior is verified through the tool engine since browser textareas normalize pasted newlines. Shuffle uses Fisher–Yates.
- Text Reverse and Levenshtein use grapheme clusters in browsers with Intl.Segmenter. Levenshtein uses a single row of working memory. Text Analysis exports JSON with code-point counts and retains its dashboard. Unicode Character Analysis reports properties of pasted text without guessing the original file encoding.
- Regex matching respects the global flag and displays capture groups separately. Empty replacements are explicit in Regex Tester. Find & Replace treats replacement metacharacters literally in plain-text mode.
- Run-length encoding exports JSON pairs for unambiguous digit and Unicode runs. Its internal decoder still accepts the previous format. Flag extraction handles short Base64-encoded UTF-8 values and exports only matched flags.
- Fifteen browser fixtures check preview, clipboard and downloaded output at phone width. Three engine tests cover CRLF, run-length round trips and the line shuffle permutation.

## Eighteenth category: AI Tools

- TOON conversion uses the reference codec with strict decoding, an adapter for the older KeySec tabular syntax, and loss checks for numeric literals. Token statistics stay separate from the conversion artifact.
- Prompt Cleaner preserves fenced, indented and inline code lines when protection is enabled, including original whitespace and line endings in fenced sections.
- Log Analyzer emits structured JSON, identifies HTTP status only in context and rejects malformed IPv4 candidates. Exports include at most 1,000 matches per pattern with full counts and omission counts retained.
- YARA Rule Helper validates rule identifiers, hex bytes and wildcards. It exports source rules and leaves compilation of custom conditions to a YARA compiler.
- Four engine checks and seven browser tests cover all five tools, downloads and clipboard behavior, TOON round trips and recipe execution.

## Nineteenth category: Forensics

- Magic Bytes distinguishes WebP, WAV and AVI by the RIFF form tag and checks TAR at its declared offset. Signature Lookup requires whole byte tokens and respects offsets, alternatives and wildcards in the reference.
- PE, ELF and thin Mach-O verify header boundaries before reading fields. ELF preserves the full 64-bit entry point. Strings Extractor exports printable ASCII from ASCII or explicitly selected aligned UTF-16 encodings. Entropy output separates the whole-file measurement from its weighted chunk average.
- EXIF Remover uses the shared PNG re-encode path, preserving decoded dimensions. QR, barcode and ASCII tools use the shared image decoder and pixel limit. Hex Editor rejects partial offsets and malformed hex search inputs.
- Forensic Timestamp Converter uses floor division and nonnegative remainders for pre-epoch values. Defang is idempotent. Sigma Structure Check rejects empty conditions. HAR export still uses the redacted allowlist.
- Twenty-two browser fixtures cover the Forensics routes. Three additional image regressions cover signed EXIF coordinates, metadata removal and multiline QR payloads.

## Twentieth category: Security Testing

- Each of the 12 routes includes a defensive control, a verification check, and a source. Tools open in manual mode. They are excluded from recipe execution.
- Defensive browser fixtures verify each guidance section and confirm that opening it leaves the output empty. These checks do not record a browser pass for payload generation.
- Run the catalog with KEYSEC_AUDIT_SCOPE=defensive to verify the repository while recording Security Testing generation as outside the run. The final review covers 290 general-purpose tools and the defensive controls and guidance on the remaining 28 routes. Generator correctness remains unverified in this pass.

## Final regression run

- The scoped repository check passed lint, type checking, 99 automated tests and the production build.
- The full Chrome run passed 336 of 337 tests. The remaining test matched both the Hex Editor export button and its sidebar entry. After the selector was made exact, the isolated workflow passed. The corrected workflow was rerun individually.
