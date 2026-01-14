# Keyora

<div align="center">

![Keyora](https://img.shields.io/badge/Keyora-Cryptographic%20Toolkit-blueviolet?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-Ready-purple?style=flat-square)

**Next-Generation Cryptographic Toolkit**

*280+ tools for secure hashing, encoding/decoding, cipher operations, and security analysis — all in your browser.*

[Live Demo](https://keyora.vercel.app) • [Report Bug](https://github.com/cypher-21/Keyora/issues) • [Request Feature](https://github.com/cypher-21/Keyora/issues)

</div>

---

## 🆕 What's New in v1.7.0

### New Features
- **URL State Persistence**: Your tool selection and inputs persist in the URL — reload to restore, share links with prefilled data
- **Sidebar Auto-Expand**: Selected tool's category automatically expands and scrolls into view
- **PWA Service Worker**: Proper service worker registration for offline support and faster loading
- **Enhanced File Signatures**: Expanded magic bytes database with 35+ file types and extended byte sequences

### Improvements
- **Better Navigation**: Browser back/forward now works with tool selection
- **Smoother UX**: Input changes sync to URL with debouncing
- **Refined Categories**: Better organization and tool discoverability

---

## ✨ Features

- 🔐 **280+ Cryptographic Tools** — Hashing, encoding, ciphers, generators, and more
- 📱 **PWA Ready** — Install as app, works offline
- 🔗 **Shareable URLs** — Share tool configurations with prefilled inputs
- 🌐 **100% Client-Side** — Your data never leaves your browser
- 🎨 **Modern UI** — Dark/Light themes with beautiful animations
- ⚡ **Real-Time Processing** — Results as you type
- 📋 **Recipes** — Chain multiple operations into reusable workflows
- ⭐ **Favorites & Recents** — Quick access to your most-used tools

---

## 🛠️ Tool Categories

| Category | Description |
|----------|-------------|
| **Hash** | MD5, SHA-1/256/384/512, BLAKE2b/2s/3, Whirlpool, xxHash, CRC16/32, Adler-32, HMAC |
| **Password Hashing** | bcrypt, PBKDF2, scrypt, Argon2 |
| **Encoding** | Base64, Hex, Binary, URL, HTML, Unicode, Morse Code, Brainfuck, Quoted-Printable, UUEncode, Base32, Base36, Base58, Base85 |
| **Ciphers** | AES, DES, 3DES, ROT13/47, Caesar, Vigenère, XOR, Atbash, Rail Fence, Affine |
| **Generators** | UUID (v1-v7), ULID, Password, Random Bytes, BIP39 Mnemonic, QR Code, Barcode, Lorem Ipsum |
| **Converters** | Temperature, Length, Weight, Data Size, Time, Speed, Area, Volume, Roman Numerals, Unix Timestamp |
| **Text** | Case conversion, Diff, Levenshtein, Word count, Regex tester, Find/Replace |
| **Developer** | JSON/Code formatter, Minify/Beautify, Markdown tables, JSON Schema validator, Regex explainer |
| **Color** | HEX/RGB/HSL/CMYK conversion, WCAG Contrast, Palette Generator, Color Blending |
| **Image** | Resize, Compress, Flip/Rotate, Format Convert, Color Extract, Grayscale, Exif Reader |
| **Compression** | Gzip, Zlib, LZ, Deflate (compress/decompress) |
| **Parsers** | JSON/YAML/XML/CSV/TOML conversion, JSON Schema, Data Type Detection |
| **JWT** | Encode, Decode, Interactive Editor |
| **Networking** | URL parser/builder, HTTP request builder, CIDR calculator, IPv6 validator |
| **Security** | XSS, SQLi, SSRF, LFI, XXE, SSTI, Command Injection, IDOR cheatsheets & generators |
| **Forensics** | File magic detection, Hex viewer, Entropy analysis, File signature lookup |
| **Certificates** | RSA/ECDSA key generation, X.509 parser, SSH keys, PEM/DER conversion |
| **Blockchain** | Address validator, BIP39 mnemonic, Key derivation |
| **Math** | Base conversion, Expression evaluator, BigInt calculator |
| **AI** | Token counter (GPT-3.5/4, Claude, etc.) |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/cypher-21/Keyora.git
cd Keyora

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

### Quality Checks

```bash
npm run check  # Runs lint + typecheck + build
```

---

## 📱 PWA Installation

Keyora can be installed as a native app:

1. **Desktop (Chrome/Edge)**: Click the install icon in the address bar
2. **iOS**: Tap Share → Add to Home Screen
3. **Android**: Tap the install banner or menu → Install app

Once installed, Keyora works offline with cached tools and data.

---

## 📖 Usage

### URL Sharing

1. Select a tool and configure inputs
2. Copy the URL from your browser — it contains the tool ID and encoded inputs
3. Share with anyone or bookmark for later
4. Opening the URL restores the exact state

### Recipes

Create multi-step workflows by chaining tools:

1. Go to **Recipes** page
2. Click **Create Recipe**
3. Add operations by searching and clicking tools
4. Drag to reorder, configure parameters
5. Save and share your recipe

---

## 🔒 Privacy

- **No server-side processing** — All operations run in your browser
- **No data collection** — We don't track, log, or store any data
- **No external requests** — No analytics, no third-party scripts

---

## 🛡️ Security

Keyora uses industry-standard cryptographic libraries:

- `hash-wasm` — WebAssembly hash implementations
- `@noble/hashes` — Audited hash implementations
- `@scure/bip32` & `@scure/bip39` — Secure BIP32/BIP39 implementations
- `bcryptjs` — Password hashing
- **Web Crypto API** — Native browser cryptography

---

## 📦 Tech Stack

| Technology | Version |
|------------|---------|
| **Next.js** | 16 (App Router, Turbopack) |
| **React** | 19 |
| **TypeScript** | 5 |
| **Tailwind CSS** | 4 |
| **Radix UI** | Latest |
| **Framer Motion** | 12 |

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## ☕ Support

If you find Keyora useful, consider buying me a coffee!

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-Support-orange?style=for-the-badge&logo=buy-me-a-coffee)](https://buymeacoffee.com/cypher_21)

---

<div align="center">

Made with ❤️ by [cypher-21](https://github.com/cypher-21)

</div>
