> Reliability update: see `security.md`, `recipes.md` and `implementation-plan.md` for the current execution/privacy contracts. The registry is authoritative for tool counts.

# KeySec Toolkits Inventory & Specification

> **Comprehensive Catalog of All 20 Registered Toolkit Categories (327 Tools)**
> **Total Registered Tools:** 327 | **Active Categories:** 20
> **Source of truth:** `src/core/registry.ts` (`categories`, `allTools`) and `src/toolkits/<category>/tools.ts`. Counts below were verified against tool `id:` entries.

---

## 1. Category Summary & Breakdown

| Category ID | Display Name | Tool Count | Primary Focus | UI Type |
|---|---|---|---|---|
| `encoding` | Encodings | **44** | Base64, Hex, URL, HTML, Binary, ASCII, Morse, Base32/58Check/85/36/Base-N, Unicode, Brainfuck, UUEncode, Quoted-Printable, Base64 image tools | Universal ToolExecutor |
| `hash` | Hash Functions | **29** | SHA-1/2/3, MD4/5, BLAKE2/3, Keccak, Whirlpool, xxHash, CRC, HMAC | Universal ToolExecutor |
| `cipher` | Ciphers | **28** | Caesar/ROT, Atbash, Vigenère, Rail Fence, Columnar Transposition, XOR, Playfair, AES, DES, RC4, Polybius, Hill, A1Z26, brute-force analyzers | Universal ToolExecutor |
| `networking` | Networking | **21** | CIDR, Subnet, DNS, IPv6, MAC, URL Parser, TLS Checker | Universal ToolExecutor |
| `text` | Text Utilities | **15** | Case transform, regex, flag extractor, string metrics | ToolExecutor + Visual Text Analysis |
| `forensics` | Forensics & Binary | **22** | Hex editor, Magic Bytes, strings carver, file hashes, entropy heatmap, PE/ELF/Mach-O parsers, EXIF, QR/barcode readers, image-to-ASCII, investigation tools (guided decode, IOC extraction, email headers, HAR, file triage, Sigma checks) | Dedicated Hex Editor + ToolExecutor |
| `generators` | Generators | **14** | UUID, CUID2, Snowflake, Key, Password, TOTP, Barcode, QR | ToolExecutor + 14 Visual Dashboards |
| `parsers` | Parsers | **13** | JSON, YAML, XML, TOML, CSV conversion & validation | Universal ToolExecutor |
| `developer` | Developer Tools | **12** | Diff viewer, minifiers, beautifiers, ULID, INI/ENV parsers, user-agent, unix timestamp, SQL formatter | Dedicated DiffViewer + ToolExecutor |
| `security` | Web Security Cheatsheets | **34** | XSS, SQLi, NoSQL, GraphQL, LDAP, XPath, deserialization, prototype pollution, SSRF, LFI, XXE, SSTI, reverse shell payload builders, HTTP smuggling, CORS, CSRF, clickjacking, host header, file upload, OAuth/OIDC, SAML, CSP, WAF, API BOLA/BFLA, race conditions, DOM clobbering, HPP, web cache deception, session fixation | Universal ToolExecutor + Cheatsheet Dashboard |
| `converters` | Unit Converters | **11** | Temperature, length, weight, data sizes, durations, speed, area, volume, Roman numerals, percentage, scientific notation | Universal ToolExecutor |
| `color` | Color Tools | **11** | HEX/RGB/HSL/CMYK conversion, WCAG contrast, palette builder | Universal ToolExecutor |
| `math` | Math & Calculations | **10** | Arbitrary precision arithmetic, modular arithmetic, RSA validator | Universal ToolExecutor |
| `compression` | Compression | **10** | Gzip, Zlib, Deflate, Brotli, LZ-string compress/decompress | Universal ToolExecutor |
| `blockchain` | Blockchain | **8** | Bitcoin/Ethereum/Solana validators, BIP39 mnemonic generator/validator, Wei converter, HD wallet path info | Universal ToolExecutor |
| `certificates` | Certificates & Keys | **17** | RSA/ECDSA/ECDH/Ed25519 keygen + sign/verify/encrypt/decrypt, X.509 parser, SSH keygen, ChaCha20 | Universal ToolExecutor |
| `image` | Image Tools | **8** | Resizer, compressor, format converter, color extractor, SVG | Universal ToolExecutor |
| `jwt` | JWT | **7** | JWT encode, decode, interactive debugger, RS256/ES256 verify, JWK converters | 2 Dedicated Custom UIs + ToolExecutor |
| `password-hashing` | Password Hashing | **8** | Argon2, bcrypt, scrypt, PBKDF2 hash & verify (PHC) | Universal ToolExecutor |
| `ai` | AI Tools | **5** | TOON↔JSON, prompt cleaner, log analyzer, YARA helper | Universal ToolExecutor |
| **TOTAL (registered)** | | **327** | | |

---

## 2. Dedicated Custom Components & Visual Dashboards

KeySec supports 19 specialized user interfaces for tasks requiring more than standard two-pane text I/O.

### 2.1 Route-Level Custom UIs (4 Tools)
Configured via `tool.customComponent` and routed dynamically in `src/app/tools/[id]/tool-page-client.tsx`:

1. **`jwt-debugger` (`jwt-interactive`):**
   - File: `src/toolkits/jwt/jwt-interactive.tsx`
   - Features: Real-time 3-pane JWT analyzer (Header, Payload, Signature), secret verification, payload modification, expiration warnings.
2. **`jwt-encode` (`jwt-encode`):**
   - File: `src/toolkits/jwt/jwt-encode.tsx`
   - Features: Visual claims editor, header algorithm switcher, automatic `iat`/`exp` timestamp calculations, signing with secret or private key.
3. **`advanced-diff` (`diff-viewer`):**
   - File: `src/toolkits/developer/diff-viewer.tsx`
   - Features: Unified & split side-by-side comparison, character-level diff highlighting, whitespace toggle, line folding.
4. **`hex-editor` (`hex-editor`):**
   - File: `src/toolkits/forensics/hex-editor-dashboard.tsx`
   - Features: Virtualized chunked byte rendering, ASCII inspector, byte overwrite/insert, file export, address jumping, endianness inspection.

### 2.2 Embedded Visual Dashboards in ToolExecutor (15 Tools)
These tools execute standard serverless/client-side algorithms and return structured `result.metadata`. `ToolExecutor` provides an interactive toggle between **Visual** and **Plain Text** output:

| Metadata Key | Tool ID | Dashboard Component | Features |
|---|---|---|---|
| `textAnalysis` | `text-analyze` | `TextAnalysisDashboard` | Character/word/sentence counts, reading time, readability score, letter frequency chart |
| `passwordStrength` | `password-strength` | `PasswordStrengthDashboard` | Entropy bits, crack time estimation, score meter, rule warnings |
| `uuidData` | `uuid-generator` | `UUIDDashboard` | Batch generation, version selection (v1, v4, v7), format options |
| `entropyData` | `entropy-calculator` | `EntropyDashboard` | Shannon entropy gauge, metric interpretation, randomness score |
| `keyData` | `random-key-generator` | `KeyGeneratorDashboard` | Hex, Base64, ASCII cryptographic key generation with strength indicator |
| `passwordData` | `password-generator` | `PasswordGeneratorDashboard` | Character set toggles, pronunciation presets, instant copy |
| `slugData` | `slug-generator` | `SlugGeneratorDashboard` | URL-safe slug generation with delimiter and case options |
| `loremData` | `lorem-ipsum` | `LoremIpsumDashboard` | Words, sentences, and paragraphs generator with HTML tags toggle |
| `totpData` | `totp-generator` | `TOTPDashboard` | Real-time TOTP countdown ring, secret key QR code, step configuration |
| `fakeData` | `fake-data-generator` | `FakeDataDashboard` | Realistic user names, addresses, emails, cards, mock dataset export |
| `cuid2Data` | `cuid2-generator` | `CUID2Dashboard` | Collision-resistant secure identifier batch generator |
| `snowflakeData` | `snowflake-id-generator`| `SnowflakeDashboard` | Twitter Snowflake 64-bit unique ID generation with timestamp decoder |
| `apiKeyData` | `api-key-generator` | `ApiKeyDashboard` | Prefixed API token generation (e.g. `sk_live_...`, `pk_test_...`) |
| `qrData` | `qr-encode` | `QRCodeDashboard` | Interactive QR renderer, SVG/PNG export, error correction levels |
| `barcodeData` | `barcode-generator` | `BarcodeDashboard` | CODE128, EAN, UPC, ITF-14 barcode SVG generator with print previews |

---

## 3. Toolkit Anatomy & Code Structure

Every category in `src/toolkits/<category>/` follows a standardized modular structure:

```
src/toolkits/<category>/
├── category.ts     # Metadata descriptor (id, name, description, Lucide icon)
├── tools.ts        # Array of Tool objects containing inputs and execute()
├── utils.ts        # Pure utility functions and algorithmic implementations
└── index.ts        # Barrel file exporting { <cat>Category, <cat>Tools, ... }
```

### 3.1 Registration Pattern
```typescript
// 1. category.ts
import { Category } from '@/core/types';
import { hashTools } from './tools';

export const hashCategory: Category = {
  id: 'hash',
  name: 'Cryptographic Hashes',
  description: 'Fast browser-based hash functions and checksums',
  icon: 'Hash',
  tools: hashTools,
};

// 2. index.ts
export { hashTools } from './tools';
export { hashCategory } from './category';
export * from './utils';

// 3. src/core/registry.ts
import { hashCategory } from '@/toolkits/hash';
export const categories: Category[] = [ hashCategory, ... ];
export const allTools: Tool[] = categories.flatMap(c => c.tools);
```

---

## 4. In-Depth Category Catalog

### 4.1 Encodings (`encoding` — 39 Tools)
- **Data Encodings:** Base64 encode/decode, Hex, URL, HTML Entity, Binary, ASCII, Decimal, Octal, Base32, Base58Check, Base85, Base36, Base-N.
- **Specialized Formats:** Morse Code, Brainfuck (encode/decode), Quoted-Printable, UUEncode, Unicode Escape, Unicode Normalize.
- **Media:** Base64 Image Viewer, Image-to-Base64.

### 4.2 Hash Functions (`hash` — 28 Tools)
- **Standard Hashes:** MD4, MD5, SHA-1, SHA-224, SHA-256, SHA-384, SHA-512, SHA-3 (224, 256, 384, 512), Keccak-256, RIPEMD-160, SM3.
- **Fast Non-Cryptographic:** CRC16, CRC32, Adler-32, xxHash (32, 64, 128).
- **Modern High-Performance:** BLAKE2b, BLAKE2s, BLAKE3, Whirlpool, SHAKE128, SHAKE256.
- **Security & Analysis:** Hash Identifier, Hash Verifier, NTLM Hash, HMAC-SHA256, HMAC-MD5.

### 4.3 Ciphers (`cipher` — 28 Tools)
- **Classic Ciphers:** Caesar, ROT (configurable), Atbash, Vigenère encrypt/decrypt, Playfair encrypt/decrypt, Rail Fence encrypt/decrypt, Columnar Transposition encrypt/decrypt, Polybius encode/decode, Hill Cipher encrypt/decrypt, A1Z26 encode/decode.
- **Symmetric Ciphers:** AES encrypt/decrypt, DES encrypt/decrypt, RC4 encrypt/decrypt, XOR Cipher.
- **Cryptanalysis:** Caesar/ROT Brute-Force, XOR Single-Byte Brute-Force, Frequency Analysis, Vigenère Key Length Analyzer.

### 4.4 Network Utilities (`networking` — 21 Tools)
- **IP & CIDR:** CIDR Calculator, Subnet Expander, IP to Binary, IP to Decimal, Private/Public IP Checker, IPv6 Validator/Converter.
- **Lookups:** Port Lookup (common service ports), MAC Address Lookup & Converter, HTTP Status Code Lookup, Content-Type MIME Lookup.
- **Web & DNS:** URL Parser, URL Builder, HTTP Request Builder, DNS Record Parser, User-Agent Parser.
- **Network Diagnostics:** Latency Calculator, Bandwidth Speed Converter, TLS Version Checker.

### 4.5 Forensics & Binary (`forensics` — 22 Tools)
- **Binary Analysis:** Virtualized Hex Editor & Viewer, Magic Bytes File Identifier, File Signature Lookup, Printable Strings Extractor.
- **Executable Parsers:** PE (Windows Portable Executable), ELF (Linux Executable and Linkable Format), Mach-O (macOS Executable).
- **Metadata & Hashing:** EXIF Metadata Extractor & Remover, File Hash Calculator.
- **Visualization & Signals:** Entropy Heatmap Visualizer, QR Code Reader, Barcode Reader, Image-to-ASCII.
- **Investigation:** Guided Decode, Indicator Extractor, Defang/Refang, Forensic Timestamp Converter, Email Header Analyzer, HAR Inspector, Sigma Structure Check, File Triage Report.

### 4.6 Generators (`generators` — 14 Tools)
- **Identifiers:** UUID (v1, v4, v7), CUID2, Twitter Snowflake ID, ULID.
- **Tokens & Credentials:** Cryptographic Random Key, API Key (with prefixes), TOTP Authenticator Generator, Passwords.
- **Testing & Utility:** Realistic Fake Data (names, cards, addresses), Lorem Ipsum Generator, URL Slug Maker, Barcode (1D), QR Code (2D).

### 4.7 Developer Tools (`developer` — 12 Tools)
- **Code Utilities:** Advanced Side-by-Side Diff (`advanced-diff`), HTML/CSS/JS Minifier, Code Beautifier, SQL Formatter.
- **Data & Config:** JSON Schema Validator, INI Parser, .ENV Parser, Markdown Table Generator.
- **IDs, Time & User-Agent:** ULID Generator, Unix Timestamp Converter (seconds, ms, ISO-8601), Random User-Agent Generator, Regex Explainer.

### 4.8 Web Security Cheatsheets (`security` - 34 Tools)
- **Injection Cheatsheets:** SQL Injection (MySQL, Postgres, MSSQL, Oracle, SQLite; auth bypass, fingerprinting, union, column enumeration, error/boolean/time, extraction, file read/write, OOB, privilege, WAF bypass, second-order), Cross-Site Scripting (basic, event, encoded, bypass, DOM, framework, polyglot, mXSS, CSP), Command Injection (separators, blind/time, OOB, argument injection, filter bypass, encodings), XML External Entity (classic, wrappers, SSRF, blind, local DTD, DOCX/XLSX/SVG, SAML/SOAP, error-based, DoS), Server-Side Template Injection (Jinja2, Django, Tornado, Mako, Twig, Smarty, Freemarker, Velocity, Thymeleaf, SpEL, Pebble, ERB, Liquid, Nunjucks, Handlebars, EJS, Pug, Go, Mustache).
- **Database & API Injection:** NoSQL Injection (MongoDB, CouchDB, Redis, Cassandra, Elasticsearch; auth bypass, operators, JavaScript, blind, enumeration), GraphQL Security (introspection, schema enumeration, authorization/IDOR, injection, batching/DoS, CSRF/transport), LDAP Injection (auth bypass, filter injection, blind, Active Directory, encoding), XPath Injection (auth bypass, boolean, extraction, blind, XPath 2.0).
- **Object & Runtime:** Deserialization (Java, PHP, Python, .NET, Node.js, Ruby; detection, exploitation payloads, tooling), Prototype Pollution (payloads, filter bypass, sinks, detection, gadget chains).
- **Access & Logic:** Server-Side Request Forgery (SSRF) URL Generator (localhost, cloud metadata incl. AWS/GCP/Azure/Alibaba/Oracle/K8s/Docker/ECS, internal networks, DNS rebinding, parser confusion, gopher chains, protocol smuggling), Path Traversal & Local File Inclusion (LFI, wrappers, log poisoning, proc/session, pearcmd), Open Redirect (basic, encoding, domain tricks, OAuth `redirect_uri`, parameter list), CRLF Injection (basic, headers, response splitting, encodings, request smuggling, injection points, impact, HTTP/2–3), Insecure Direct Object Reference (IDOR, mass assignment, forced browsing, object types, checklist).
- **Network & Request:** HTTP Request Smuggling (CL.TE, TE.CL, TE.TE obfuscation, HTTP/2 downgrade), Host Header Injection (direct, forwarded, absolute URI, password reset, cache poisoning).
- **Access & API Controls:** CORS Misconfiguration, CSRF, Clickjacking, OAuth / OIDC Misconfiguration, SAML Injection (XSW, XXE, assertion manipulation, replay).
- **Payloads & Defense:** Reverse Shell Payload Generator (Bash, Python, Netcat, PowerShell, PHP, Ruby, Perl, Java, Node, Go, C, C#, Rust, Dart, Kotlin, Swift, Socat, AWK, Lua, Telnet, OpenSSL, MSHTA, download cradles, LOLBins, web/bind shells, tunnels, listeners, TTY upgrade), Unicode Confusables & Homoglyphs (lookalikes, skeleton, punycode/IDN, zero-width, bidi, mixed-script detection).
- **Bypass & Resilience:** File Upload Bypass (extension, MIME, magic bytes, path, config), CSP Bypass (allowlist, JSONP/CDN, nonce, strict-dynamic, base/dangling markup), WAF / Encoding Bypass (encoding, case/whitespace, comments, keyword obfuscation, parser).
- **API Authorization:** API BOLA / BFLA (object-level, function-level, identifier swaps, tenant, GraphQL, batch, method/content-type), built on IDOR + mass assignment + GraphQL cross-links.
- **Advanced Logic, Client & Session:** Race Conditions (limit overrun, check-then-act, hidden multi-step, multi-endpoint, partial construction, single-packet), DOM Clobbering (payloads, gadgets, sanitizer + CSP), HTTP Parameter Pollution (duplicate, array, encoded, server parsing), Web Cache Deception (extension, delimiter, normalization, directory, cache rules), Session Fixation (fixation vectors, session ids, rotation, framework checks).

### 4.9 Text Utilities (`text` - 15 Tools)
- **Analysis:** Text Analysis (metrics, reading time, grade level), Character Set Detector, Levenshtein Distance Calculator.
- **Transforms:** Case Converter (camelCase, snake_case, kebab-case, PascalCase, UPPERCASE, lowercase), Text Reverser, Line Sorter, Remove Duplicates, Remove Empty Lines, Add Line Numbers.
- **Extraction:** Email Extractor, CTF Flag Extractor (common flag formats: `CTF{...}`, `flag{...}`, custom regex), Regex Tester, Find & Replace, Run-Length Encoding.

### 4.10 Data Parsers & Converters (`parsers` — 13 Tools)
- **Bi-directional Transpilers:** JSON <-> YAML, JSON <-> XML, JSON <-> CSV, TOML -> JSON.
- **JSON Tooling:** JSON Formatter & Validator, JSON to TypeScript Interface Generator, JSON Escape/Unescape.
- **Detection & Formatting:** Universal Data Type Detector, XML Formatter.

### 4.11 Password Hashing (`password-hashing` — 8 Tools)
- **Modern Standards:** Argon2 (Argon2id, Argon2i, Argon2d; hash + verify, OWASP-aligned defaults 19 MiB / t=2 / p=1), bcrypt (hash and verify with adjustable work factors).
- **Legacy & PBKDF:** scrypt, PBKDF2 (SHA-1, SHA-256, SHA-384, SHA-512 with configurable salt and iterations; PBKDF2 default 600,000 iterations). PBKDF2, Argon2 and scrypt emit a PHC string alongside the JSON record; the matching `*-verify` tools accept PHC strings (Argon2 v19) or earlier KeySec JSON records.

### 4.12 Blockchain (`blockchain` — 8 Tools)
- **Address Validators:** Bitcoin Address Validator, Ethereum Address Validator, Solana Address Validator, ETH Checksum helper.
- **Seed & Derivation:** BIP39 Mnemonic Generator, Mnemonic Validator, Wei/Gwei/ETH Converter, HD Wallet Path Info.

### 4.13 Certificates & Keys (`certificates` — 17 Tools)
- **Asymmetric Keypairs:** RSA Key Generator, ECDSA Key Generator, ECDH Key Generator, Ed25519 Key Generator, SSH Key Generator.
- **RSA/ECDSA/Ed25519 Operations:** RSA Encrypt/Decrypt, RSA Sign/Verify, ECDSA Sign/Verify, ECDH Derive Secret, Ed25519 Sign/Verify.
- **Certificates & Symmetric:** X.509 Certificate Parser, ChaCha20 Encrypt/Decrypt.

### 4.14 Unit Converters (`converters` — 11 Tools)
- **Physical & Data Units:** Temperature, Length, Weight/Mass, Data Size, Time Duration, Speed, Area, Volume, Roman Numerals, Percentage Calculator, Scientific Notation.
- **Note:** There is no universal multi-epoch timestamp converter in this category; timestamp handling lives in `developer/unix-timestamp`, `generators` (Snowflake/ULID/UUIDv1/v6), and EXIF/forensics metadata tools.

### 4.15 Color Tools (`color` — 11 Tools)
- HEX/RGB/HSL/CMYK conversion, WCAG contrast analyzer, palette builder.

### 4.16 Math & Calculations (`math` — 10 Tools)
- Arbitrary-precision bignum arithmetic, modular arithmetic, RSA parameter validator, bitwise/base utilities.

### 4.17 Compression (`compression` — 10 Tools)
- Gzip, Zlib, Deflate, Brotli, LZ-string compress/decompress pairs.

### 4.18 Image Tools (`image` — 8 Tools)
- Resizer, compressor, format converter, color extractor, SVG optimizer, image info.

### 4.19 JWT (`jwt` — 7 Tools)
- JWT Decode, JWT Encode (custom `jwt-encode` UI), Interactive Debugger (`jwt-interactive` UI), RS256/ES256 verifiers, JWK→PEM and PEM→JWK converters.

### 4.20 AI Tools (`ai` — 5 Tools)
- `toon-to-json`, `json-to-toon`, `prompt-cleaner`, `log-analyzer` (regex extraction of IPs/timestamps/errors/URLs), `yara-helper`.
- **Note:** There is currently no LLM token-counter / cost-estimator tool in the registry; those remain roadmap items.

---

## 5. Adding a New Category

To add a brand new category (e.g., `cloud`), follow `docs/development.md` §4.3: create `src/toolkits/<new-category>/` (`tools.ts`, `category.ts`, `utils.ts`, `index.ts`), register it in `src/core/registry.ts`, and bind its icon/colors in `src/lib/category-ui.ts`. Shared form validation lives in `src/lib/validation.ts` (`validateToolInput`) — do not create per-toolkit validation copies.

## Reliability release additions

Encoding adds five explicit byte conversion operations (`hex-to-bytes`, `utf8-to-bytes`, `bytes-to-hex`, `bytes-to-base64`, `bytes-to-utf8`). Hashing adds `sha3-256`; the existing `sha3` route now implements SHA3-512. Forensics adds eight tools: `ioc-extractor`, `indicator-defang`, `guided-decode`, `forensic-timestamp`, `email-header-analyzer`, `har-inspector`, `sigma-structure-check`, and `file-triage`. See the registry and `analysis-tools.ts` for authoritative inputs and limits.
