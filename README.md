# Keyora — Next-Generation Cryptographic Toolkit

Keyora is a modern, client-first cryptographic toolkit for developers and security enthusiasts. It provides professional-grade operations for hashing, encoding/decoding, ciphers, and a powerful recipe builder to chain transformations. All operations are performed client-side for speed and privacy.

Live site (configurable): https://keyora.vercel.app

## Features

- Client-side cryptographic operations (privacy-first)
- Recipe Builder to compose multi-step transformations
- Real-time results and smooth UX with keyboard shortcuts
- Hashing via `hash-wasm`, encoding/decoding helpers, and more
- Accessible UI with Radix primitives and Tailwind CSS
- Dark mode, theming, and responsive layout
- Shareable links and export of results/configurations
- Fuzzy search with intent parsing (e.g., "convert base64 to hex")

## Tech Stack

- Next.js 15 (App Router)
- React 19 + TypeScript
- Tailwind CSS v4
- Radix UI + Lucide icons
- Framer Motion for subtle animations
- hash-wasm, Web APIs (e.g., Clipboard, Blob)
- Vitest for unit tests

## Getting Started

Prerequisites:

- Node.js 18+ (recommend LTS)
- npm (or pnpm/yarn/bun)

Install dependencies:

```bash
npm install
```

Run the development server (Turbopack):

```bash
npm run dev
```

Build and start production:

```bash
npm run build
npm start
```

## Available Scripts

- dev: next dev --turbopack
- build: next build --turbopack
- start: next start
- lint: eslint
- typecheck: tsc --noEmit
- test: vitest run
- check: lint + typecheck + test + build

See `package.json` for exact definitions.

## Environment Variables

- NEXT_PUBLIC_APP_URL: Base URL for metadata (default: https://keyora.app)
- GOOGLE_SITE_VERIFICATION: Optional Google site verification token

Create a `.env.local` if needed:

```bash
NEXT_PUBLIC_APP_URL=https://localhost:3000
GOOGLE_SITE_VERIFICATION=your_token
```

## Project Structure

- `src/app/` — Next.js App Router pages and layout
- `src/components/` — UI components (e.g., `theme-provider`, `toaster`, `hydration-fix`)
- `src/hooks/` — custom hooks (favorites, keyboard shortcuts, toast, etc.)
- `src/lib/` — core logic, crypto helpers, workers
- `tests/` — Vitest unit tests

Notable routes:

- `src/app/recipes/page.tsx` — Recipe Cookbook and Builder
- `src/app/layout.tsx` — Global metadata, theming, toasters, footer

## Testing

Run unit tests with Vitest:

```bash
npm run test
```

## Deployment

This is a static-friendly Next.js app that can be deployed to Vercel, Netlify, or any Node hosting.

1. Ensure `NEXT_PUBLIC_APP_URL` is set for correct metadata links.
2. Build with `npm run build`.
3. Start with `npm start` (Node) or use your platform’s adapter.

## Accessibility & Performance

- Uses Radix UI, semantic HTML, and keyboard navigation helpers
- Server-conscious rendering and client-side processing for responsiveness

## Keyboard Shortcuts

- Ctrl + K: Focus search/command palette
- Ctrl + /: Toggle sidebar (if available)
- Ctrl + T: Toggle theme
- F1: Open Help
- Esc: Close dialogs/modals
- Tool context: Ctrl + Enter (Execute), Ctrl + C (Copy output), Ctrl + L (Clear), Ctrl + D (Download), Ctrl + F (Favorite)

## Export & Sharing

- Export current tool output as Markdown report (Tool screen → Output → Export)
- Export current tool configuration as JSON (Tool screen → Output → Export Config)
- Copy shareable link with prefilled tool and inputs (Tool screen → Output → Share)

## Advanced Search

- Start typing in the command palette to see fuzzy results with typo tolerance
- Intent examples:
  - "convert base64 to hex"
  - "encode to base64"
  - "decode hex"
- Results consider tool names, descriptions, keywords, and category

## Quick Examples (One‑liners)

- Base64 Encode: type "hello" → aGVsbG8=
- Base64 Decode: paste aGVsbG8= → "hello"
- Hex Encode: type "Hi" → 4869
- Hex Decode: paste 48656c6c6f → "Hello"
- URL Encode: "hello world" → hello%20world
- URL Decode: "hello%20world" → hello world

Most tools show results instantly as you type. Parameters (like algorithm or radix) appear in the Parameters section.

## Security Notes

- Client-side processing only; no inputs/results are sent to a server
- Strict security headers (CSP, HSTS, etc.)
- Safe rendering of outputs to mitigate XSS
- Validation on inputs to catch formatting errors early (hex/base64/url...)

## License

MIT. See `docs/license.md`.

## Credits

- Developed by Parosh. Footer link available in the app.
- Buy me a coffee: https://buymeacoffee.com/cypher_21

## Feedback

Issues and PRs are welcome. If you have ideas for new tools or recipes, please open an issue.

