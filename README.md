# Keyora

<div align="center">

![Keyora](https://img.shields.io/badge/Keyora-Cryptographic%20Toolkit-blueviolet?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**Next-Generation Cryptographic Toolkit**

*Perform Secure Hashing, Encoding/Decoding, and Cipher Operations — all in your browser.*

[Live Demo](https://keyora.vercel.app) • [Report Bug](https://github.com/cypher-21/Keyora/issues) • [Request Feature](https://github.com/cypher-21/Keyora/issues)

</div>

---

## 🆕 Latest Updates (v1.3.3)

- **Enhanced Security Tools**: Cheatsheets now feature **responsive, dynamic formatting** for seamless viewing on any device.
- **Recipe Builder 2.0**: Mobile-optimized layout, improved performance, and streamlined tool selection.
- **New Tools**: Added MAC Address Lookup, SSL Checker, DNS Simulator, and improved Security Payloads.

## ✨ Features

- 🔐 **100+ Cryptographic Tools** - Hashing, encoding, ciphers, generators, and more
- 🌐 **100% Client-Side** - Your data never leaves your browser
- 🎨 **Modern UI** - Dark/Light themes with beautiful animations
- ⚡ **Real-Time Processing** - Results as you type
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- 🔍 **Magic Bar** - Auto-detect input format and suggest tools
- 📋 **Recipes** - Chain multiple operations into reusable workflows
- ⌨️ **Keyboard Shortcuts** - Power user features (Ctrl+K for command palette)
- ⭐ **Favorites & Recents** - Quick access to your most-used tools

## 🛠️ Tool Categories

| Category | Tools |
|----------|-------|
| **Hash** | MD5, SHA-1, SHA-256, SHA-512, bcrypt, PBKDF2, scrypt, Argon2, HMAC |
| **Encoding** | Base64, Hex, Binary, URL, HTML, Unicode, Morse Code, Brainfuck |
| **Ciphers** | AES, DES, 3DES, ROT13, Caesar, Vigenère, XOR, Atbash |
| **Generators** | UUID, ULID, Password, Random Bytes, BIP39 Mnemonic |
| **Text** | Case conversion, Diff, Levenshtein, Word count, Lorem Ipsum |
| **Developer** | JSON formatter, Minify/Beautify, Regex tester, Color converter |
| **Parsers** | JWT decoder, URL parser, JSON Schema validator |
| **Security** | XSS, SQLi, Reverse Shell, SSRF, LFI, XXE, Command Injection, IDOR |
| **Networking** | IP Info, MAC Lookup, DNS, SSL/TLS, Port Check, HTTP Status |
| **Forensics** | File magic, EXIF reader, QR/Barcode scanner |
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

## 📖 Usage

### Magic Bar
Paste any data into the Magic Bar and Keyora will automatically detect the format and suggest appropriate tools.

### Recipes
Create multi-step workflows by chaining tools together:
1. Go to **Recipes** page
2. Click **Create Recipe**
3. Add operations by searching and clicking tools
4. Drag to reorder, configure parameters
5. Save and share your recipe

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` | Open command palette |
| `Ctrl+/` | Toggle sidebar |
| `Ctrl+T` | Toggle theme |
| `Escape` | Close dialogs |

## 🔒 Privacy

- **No server-side processing** - All operations run in your browser
- **No data collection** - We don't track, log, or store any data
- **No external requests** - No analytics, no third-party scripts

## 🛡️ Security

Keyora uses industry-standard cryptographic libraries:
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
