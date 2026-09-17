# KeySec

<div align="center">

![KeySec](https://img.shields.io/badge/KeySec-Cryptographic%20Toolkit-blueviolet?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8?style=flat-square&logo=tailwindcss)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-Ready-purple?style=flat-square)

**Client-Side Cryptographic Workbench & Security Analysis Toolkit**

*288 tools for secure hashing, encoding/decoding, cipher operations, digital forensics, and security analysis — running 100% in your browser.*

[Live Site](https://keysec.in) • [Report Bug](https://github.com/cypher-21/keysec/issues) • [Request Feature](https://github.com/cypher-21/keysec/issues) • [Developer Documentation](docs/development.md)

</div>

---

## Overview

KeySec is an offline-capable, privacy-preserving cryptographic suite designed for security engineers, CTF participants, developers, and forensic analysts. Every computation executes strictly within the user's browser sandbox via WebAssembly and the native Web Cryptography API. No plaintext, ciphertext, secret keys, or files are ever transmitted across the network.

---

## Key Features

- **288 Production Tools:** Across 20 categories, covering cryptography, data formats, networking, forensics, and web security.
- **19 Custom User Interfaces:**
  - 4 full-route custom tools: Interactive JWT Debugger, Visual JWT Encoder, Side-by-Side Diff Viewer, and Virtualized Chunked Hex Editor.
  - 15 embedded visual dashboard cards for generators, token inspectors, entropy analysis, and barcodes.
- **Recipe Pipeline Engine:** Compose multi-stage transformation workflows (e.g. `Base64 Decode -> JSON Format -> SHA-256 Hash`) with live step timing and error isolation.
- **Magic Format Detection:** Heuristic classifier (`src/lib/magic-detection.ts`) identifies JWTs, hashes, IPs, PEM blocks, timestamps, and common encodings, with one-click transitions to the matching tool.
- **Zero-Knowledge Security Model:** Enforced by strict Content Security Policy (`connect-src 'self'`), zero tracking scripts, and offline service worker caching.
- **URL State Sharing:** Share or bookmark deterministic tool states and inputs via compressed URL query strings.
- **PWA Ready:** Installable on desktop and mobile operating systems with full offline capability.

---

## Toolkit Categories

| Category | Tools | Highlights |
|---|:---:|---|
| **Encoding & Decoding** | 39 | Base64, Hex, URL, Binary, ASCII, Morse Code, Base32/58Check/85/36/Base-N, Unicode, Brainfuck, UUEncode, Quoted-Printable, Base64 image tools |
| **Cryptographic Hashes** | 28 | SHA-1/2/3, MD5, BLAKE2b/2s/3, Keccak-256, Whirlpool, xxHash, CRC, HMAC |
| **Ciphers & Cryptanalysis** | 28 | AES, DES, RC4, Caesar/ROT, Atbash, Vigenère, Playfair, Rail Fence, Columnar Transposition, XOR, Polybius, Hill, A1Z26, brute-force analyzers |
| **Network Utilities** | 21 | CIDR calculator, Subnet expander, DNS records, IPv6 converter, URL parser |
| **Text Utilities** | 15 | Case conversions, regex tester, string metrics, CTF flag extractor, visual text analysis |
| **Digital Forensics** | 14 | IOC-adjacent binary tools, Virtualized Hex Editor, Magic Bytes, strings carver, PE/ELF/Mach-O parsers, EXIF, QR/barcode readers |
| **Security Generators** | 14 | UUID (v1/v4/v7), CUID2, Snowflake, Key generator, Passwords, TOTP, Barcodes, QR |
| **Data Parsers** | 13 | Bi-directional JSON/YAML/XML/CSV conversions, TOML parser, schema validator |
| **Developer Utilities** | 12 | Side-by-side git diff viewer, HTML/CSS/JS minifier, code beautifier, timestamp converter |
| **Web Security Cheatsheets**| 12 | XSS, SQLi, SSRF, LFI, XXE, SSTI, Reverse Shell payload generators |
| **Unit Converters** | 11 | Temperature, length, weight, data sizes, durations, speed, area, volume, Roman numerals, percentage, scientific notation |
| **Color Utilities** | 11 | HEX/RGB/HSL/CMYK converter, WCAG contrast analyzer, palette generator |
| **Mathematics & BigNum** | 10 | Arbitrary-precision bignum arithmetic, modular arithmetic, RSA parameter validator |
| **Compression** | 10 | Gzip, Zlib, Deflate, Brotli, LZ-string compression and decompression |
| **Blockchain & Web3** | 8 | Bitcoin/Ethereum/Solana validators, BIP39 mnemonic generator/validator, Wei converter, HD wallet path info, ETH checksum |
| **Certificates & Keys** | 17 | RSA/ECDSA/ECDH/Ed25519 keygen + sign/verify/encrypt/decrypt, X.509 parser, SSH keygen, ChaCha20 encrypt/decrypt |
| **Image Processing** | 8 | Resizer, compressor, color extractor, SVG optimizer, image info |
| **JSON Web Tokens (JWT)** | 7 | Real-time interactive JWT debugger, JWT encoder, RS256/ES256 verifier |
| **Password Hashing** | 5 | Argon2 (id/i/d), bcrypt (hash & verify), scrypt, PBKDF2 |
| **AI Utilities** | 5 | TOON/JSON conversion, prompt cleaner, log analyzer, YARA helper |

---

## Project Structure

```
Keyora-main/
├── docs/                      # Architectural & developer specifications
│   ├── architecture.md        # Technical architecture, routing, and data flow
│   ├── development.md         # Developer guide, tool authoring, and API standards
│   ├── toolkits.md            # Comprehensive catalog of all 288 tools
│   ├── security.md            # Threat model, CSP headers, and cryptographic audit
│   ├── recipes.md             # Recipe Engine architecture and compatibility rules
│   └── roadmap.md             # Project health, CyberChef comparison, and roadmap
├── src/
│   ├── app/                   # Next.js App Router (pages, layouts, static generation)
│   ├── components/            # ToolExecutor, RecipeBuilder, Sidebar, UI primitives
│   ├── core/                  # Types, ToolRegistry, Helpers, RecipeEngine
│   ├── toolkits/              # 20 registered toolkits (288 tools)
│   ├── hooks/                 # React hooks (favorites, recent tools, shortcuts, URL state)
│   └── lib/                   # Magic detection engine, utilities, telemetry, workers
├── AGENTS.md                  # Operating manual and context for AI coding agents
├── CLAUDE.md                  # Assistant instructions and quick references
└── public/                    # PWA manifest, service worker, static assets
```

---

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- npm 10.x or higher

### Local Development

```bash
# Clone the repository
git clone https://github.com/cypher-21/keysec.git
cd keysec

# Install dependencies
npm install

# Start development server with Turbopack
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the workbench.

### Quality Verification

```bash
# Runs TypeScript compiler check, ESLint, and Next.js static build
npm run check
```

### Production Build

```bash
npm run build
npm start
```

---

## Environment Variables

KeySec requires zero mandatory environment variables to run. Optional variables:

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://keysec.in` | Canonical URL used in sitemap and OpenGraph metadata generation |
| `NEXT_PUBLIC_TELEMETRY` | `false` | Enables local `console.debug` execution logging (no remote data transmission) |

---

## Security & Privacy Policy

- **Zero Remote Exfiltration:** All cryptography and file operations are processed locally in client memory.
- **Content Security Policy:** Configured with `connect-src 'self'`, `frame-ancestors 'none'`, and `form-action 'self'`.
- **Offline Capable:** The Service Worker caches essential assets for air-gapped forensic and field operations.
- See [docs/security.md](docs/security.md) for the complete security architecture and threat model.

---

## Contributing

Please review the [Developer Guide](docs/development.md) and [AGENTS.md](AGENTS.md) before submitting contributions.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/new-tool`)
3. Ensure verification passes (`npm run check`)
4. Commit changes (`git commit -m 'feat: add new tool'`)
5. Push to your branch and open a Pull Request

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
