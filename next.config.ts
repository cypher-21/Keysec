import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep strict mode; remove deprecated/invalid options
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  // Phase 3a cleanup (2026-12): removed filler/duplicate tools redirect to home (eth-checksum to its successor).
  async redirects() {
    const removed = [
      'temperature-converter', 'length-converter', 'weight-converter', 'data-size-converter', 'time-duration-converter',
      'speed-converter', 'area-converter', 'volume-converter', 'roman-numeral-converter', 'percentage-converter',
      'scientific-notation-converter', 'hex-to-rgb', 'rgb-to-hex', 'hex-to-hsl', 'hsl-to-hex', 'rgb-to-cmyk',
      'cmyk-to-rgb', 'wcag-contrast', 'color-adjust-lightness', 'color-blender', 'color-complementary', 'color-palette',
      'image-format-converter', 'image-resizer', 'image-compressor', 'image-transform', 'image-grayscale', 'image-invert',
      'toon-to-json', 'json-to-toon', 'prompt-cleaner', 'lorem-ipsum', 'slug-generator', 'fake-data-generator',
      'barcode-generator', 'markdown-table', 'latency-calculator', 'network-speed-converter', 'tls-version-checker',
      'lz-compress', 'lz-decompress', 'hd-wallet-derivation', 'percentage-calculator', 'scientific-notation', 'unit-converter',
      'flag-extractor',
    ];
    return [
      { source: '/tools/eth-checksum', destination: '/tools/ethereum-validator', permanent: false },
      ...removed.map((id) => ({ source: `/tools/${id}`, destination: '/', permanent: false })),
    ];
  },
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob:",
      "font-src 'self' https://fonts.gstatic.com",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ');

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '0' },
          { key: 'X-Middleware-Subrequest', value: 'blocked' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
    ];
  },
};

export default nextConfig;