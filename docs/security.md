# KeySec Security Architecture & Threat Model

> **Security Model, Cryptographic Standards, and Privacy Guarantees**  
> **Classification:** Strict Zero-Knowledge / Client-Side Only

---

## 1. Core Security Tenet: Zero Data Exfiltration

KeySec is engineered with a strict **Zero-Knowledge Architecture**. The fundamental security guarantee is:

> **No user input, file content, cryptographic key, plaintext, ciphertext, token, or metadata is ever transmitted across the network.**

All computations are performed locally in the user's browser runtime. KeySec has no backend application servers, no storage databases, and zero analytics beacons that capture or transmit user-provided data.

### Verification of Local-Only Execution
1. **Network Tab Verification:** Inspecting developer tools during any operation (hashing, decryption, token generation, forensic analysis) reveals zero outgoing HTTP/WebSocket requests.
2. **CSP Enforcement:** `connect-src 'self'` guarantees the browser will reject any attempt by code or third-party dependencies to initiate network connections outside the origin domain.
3. **Local-Only Telemetry:** The `Telemetry` utility (`src/lib/telemetry.ts`) outputs exclusively to `console.debug()` when `NEXT_PUBLIC_TELEMETRY` is enabled. It contains zero network transport calls (`fetch`, `XMLHttpRequest`, `navigator.sendBeacon`).

---

## 2. HTTP Security Headers & Content Security Policy

KeySec applies stringent HTTP security headers configured in `next.config.ts`:

### 2.1 Content Security Policy (CSP)
```http
Content-Security-Policy: 
  default-src 'self'; 
  script-src 'self' 'unsafe-inline' 'unsafe-eval'; 
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; 
  img-src 'self' data: blob:; 
  font-src 'self' https://fonts.gstatic.com; 
  connect-src 'self'; 
  frame-ancestors 'none'; 
  base-uri 'self'; 
  form-action 'self';
```

- **`connect-src 'self'`**: Hard boundary preventing data exfiltration to external analytics, command-and-control, or third-party servers.
- **`frame-ancestors 'none'`**: Completely blocks framing of KeySec inside `<iframe>`, `<frame>`, `<embed>`, or `<object>` elements, preventing clickjacking attacks.
- **`form-action 'self'`**: Prevents forms from submitting data to external destinations.
- **`base-uri 'self'`**: Mitigates base-tag hijacking attacks.

### 2.2 Complementary Headers
| Header | Value | Purpose |
|---|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Enforces TLS across all subdomains for 2 years |
| `X-Frame-Options` | `DENY` | Legacy fallback anti-clickjacking protection |
| `X-Content-Type-Options` | `nosniff` | Disables MIME type sniffing |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Strips paths/queries on cross-origin navigation |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Blocks browser hardware and location API access |
| `X-XSS-Protection` | `0` | Disables legacy XSS auditor (modern browsers; avoids XSS-filter side effects) |
| `X-Middleware-Subrequest` | `blocked` | Guards against middleware sub-request abuse |

---

## 3. Cryptographic Implementation Standards

KeySec uses a combination of modern cryptographic standards:

### 3.1 Web Cryptography API (`window.crypto.subtle`)
Whenever available, native browser cryptographic primitives are utilized:
- **AES-GCM / AES-CBC:** Hardware-accelerated native WebCrypto implementation.
- **HMAC / SHA-256 / SHA-512:** Native cryptographic primitives.
- **Entropy & Randomness:** All random key and token generation uses `window.crypto.getRandomValues()`. Never `Math.random()`.

### 3.2 Cryptographic Dependencies
For algorithms not present in the Web Cryptography standard:
- **`crypto-js`:** Primary implementation backing the current `hash` toolkit (`src/toolkits/hash/utils.ts`: MD5, SHA-1/2/3, RIPEMD-160) and legacy/non-standard ciphers (DES, 3DES, RC4).
- **`bcryptjs`:** Real bcrypt implementation used by `src/toolkits/password-hashing/utils.ts`.
- **`hash-wasm`:** Installed WebAssembly dependency available for high-performance hashing; not the primary path for the current hash/password utilities.
- **Important limitation:** `src/toolkits/password-hashing/utils.ts` currently implements **Argon2 and scrypt as PBKDF2 approximations** (see inline `Note: True Argon2/scrypt requires WebAssembly` comments). Do not represent these two tools as audited memory-hard implementations until the WASM integration lands.

---

## 4. Input Sanitization & Attack Surface Mitigation

### 4.1 Regular Expression Denial of Service (ReDoS) Protection
- Regular expressions used for text parsing, token detection, and pattern matching avoid catastrophic backtracking.
- Heavy tools and regex engines execute with timeout safeguards via `wrapTool()`.

### 4.2 Large File & Memory Exhaustion Safeguards
- In digital forensics tools (Hex Editor, Strings Extractor, PE/ELF Parsers):
  - File reading uses chunked `ArrayBuffer` slicing rather than loading gigabyte files entirely into string memory.
  - The Hex Editor utilizes virtualized scrolling (`hex-editor-dashboard.tsx`), rendering only the bytes visible in the viewport to avoid browser freeze.

### 4.3 HTML & Script Injection Defense
- Outputs rendered in the DOM are treated as pure text strings by React by default.
- Dangerous methods like `dangerouslySetInnerHTML` are prohibited across the codebase, except for tightly controlled SVG icons.
- JSON/XML formatters escape output entities.

---

## 5. Offline Isolation & Service Worker Integrity

- **Service Worker (`public/sw.js`):** Implements static asset caching for offline operation.
- **Air-Gapped Operation:** Once cached or downloaded as a PWA, KeySec can be operated completely disconnected from the internet (e.g., inside air-gapped secure labs, forensic workstations, or during red team engagements).

---

## 6. Responsible Disclosure & Security Reporting

If you identify a security vulnerability, side-channel leak, or implementation defect:
- Do not open a public GitHub issue.
- Please report security concerns directly to the project maintainers via the security advisory tab on GitHub (`https://github.com/cypher-21/keysec/security/advisories`).
