# Keyora

<div align="center">

![Keyora](https://img.shields.io/badge/Keyora-Cryptographic%20Toolkit-blueviolet?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-Ready-purple?style=flat-square)

**Next-Generation Cryptographic Toolkit**

*Perform Secure Hashing, Encoding/Decoding, and Cipher Operations — all in your browser.*

[Live Demo](https://keyora.vercel.app) • [Report Bug](https://github.com/cypher-21/Keyora/issues) • [Request Feature](https://github.com/cypher-21/Keyora/issues)

</div>

---

## 🆕 Latest Updates (v1.4.0)

### New Features
- **PWA Support**: Install Keyora as a native app on desktop and mobile with offline capabilities
- **New Hash Algorithms**: Added BLAKE3, Whirlpool, xxHash32, xxHash64, xxHash128
- **Unit Converters**: 11 new conversion tools (Temperature, Length, Weight, Data Size, etc.)
- **Image Tools**: 8 new image processing tools (Resize, Compress, Flip/Rotate, etc.)
- **Color Tools Expanded**: HSL, CMYK, Color Blending, Palette Generator
- **Compression Tools**: Added LZ Compress and Raw Deflate

### Improvements
- **Input Validation**: Enhanced bounds checking across all tools
- **Recipe Compatibility**: All tools now properly flagged for recipe support
- **Console Errors**: Fixed all warnings and duplicate key issues

## ✨ Features

- 🔐 **280+ Cryptographic Tools** - Hashing, encoding, ciphers, generators, and more
- 📱 **PWA Ready** - Install as app, works offline
- 🌐 **100% Client-Side** - Your data never leaves your browser
- 🎨 **Modern UI** - Dark/Light themes with beautiful animations
- ⚡ **Real-Time Processing** - Results as you type
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- 📋 **Recipes** - Chain multiple operations into reusable workflows
- ⭐ **Favorites & Recents** - Quick access to your most-used tools

## 🛠️ Tool Categories

| Category | Tools |
|----------|-------|
| **Hash** | MD5, SHA-1/256/384/512, BLAKE2b/2s/3, Whirlpool, xxHash, bcrypt, PBKDF2, scrypt, Argon2, HMAC, CRC16/32, Adler-32 |
| **Encoding** | Base64, Hex, Binary, URL, HTML, Unicode, Morse Code, Brainfuck, Quoted-Printable, UUEncode |
| **Ciphers** | AES, DES, 3DES, ROT13, Caesar, Vigenère, XOR, Atbash, Rail Fence |
| **Generators** | UUID, ULID, Password, Random Bytes, BIP39 Mnemonic, QR Code, Barcode |
| **Converters** | Temperature, Length, Weight, Data Size, Time, Speed, Area, Volume, Roman Numerals |
| **Text** | Case conversion, Diff, Levenshtein, Word count, Lorem Ipsum |
| **Developer** | JSON formatter, Minify/Beautify, Regex tester, ULID |
| **Color** | HEX/RGB/HSL/CMYK conversion, WCAG Contrast, Palette Generator, Color Blending |
| **Image** | Resize, Compress, Flip/Rotate, Format Convert, Color Extract, Grayscale |
| **Compression** | Gzip, Zlib, LZ Compress, Raw Deflate |
| **Parsers** | JWT decoder, URL parser, JSON Schema validator |
| **Security** | XSS, SQLi, Reverse Shell, SSRF, LFI, XXE, Command Injection, IDOR, SSTI |
| **Networking** | IP Info, MAC Lookup, DNS, SSL/TLS, Port Check, HTTP Status |
| **Forensics** | File magic, EXIF reader, Hex viewer, Entropy analysis |
| **Certificates** | RSA/ECDSA key generation, X.509 parser, SSH keys |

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

## 📱 PWA Installation

Keyora can be installed as a native app:

1. **Desktop (Chrome/Edge)**: Click the install icon in the address bar
2. **iOS**: Tap Share → Add to Home Screen
3. **Android**: Tap the install banner or menu → Install app

Once installed, Keyora works offline with cached tools and data.

## 📖 Usage

### Recipes
Create multi-step workflows by chaining tools together:
1. Go to **Recipes** page
2. Click **Create Recipe**
3. Add operations by searching and clicking tools
4. Drag to reorder, configure parameters
5. Save and share your recipe

## 🔒 Privacy

- **No server-side processing** - All operations run in your browser
- **No data collection** - We don't track, log, or store any data
- **No external requests** - No analytics, no third-party scripts

## 🛡️ Security

Keyora uses industry-standard cryptographic libraries:
- `hash-wasm` - WebAssembly hash implementations
- `@noble/hashes` - Audited hash implementations
- `@scure/bip32` & `@scure/bip39` - Secure BIP32/BIP39 implementations
- `bcryptjs` - Password hashing
- Web Crypto API - Native browser cryptography

## 📦 Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **UI Components**: Radix UI, Framer Motion
- **State Management**: React hooks

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ☕ Support

If you find Keyora useful, consider buying me a coffee!

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-Support-orange?style=for-the-badge&logo=buy-me-a-coffee)](https://buymeacoffee.com/cypher_21)

---

<div align="center">

Made with ❤️ by [cypher-21](https://github.com/cypher-21)

</div>
