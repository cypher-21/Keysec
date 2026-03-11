/**
 * Core Data Pipeline — Input normalization, format detection, and byte conversion
 *
 * All tools in Keyora should use these utilities to ensure consistent behavior
 * matching CyberChef for equivalent operations.
 */

// ─── Format types ───────────────────────────────────────────────────────────

export type DataFormat = 'hex' | 'base64' | 'base32' | 'utf8' | 'latin1' | 'raw';

// ─── Hex normalization ──────────────────────────────────────────────────────

/**
 * Strip all common hex delimiters, prefixes, and whitespace from a hex string.
 * Handles: spaces, tabs, newlines, commas, colons, semicolons,
 *          0x prefixes, \x prefixes, % prefixes
 */
export function normalizeHex(hex: string): string {
  return hex
    .replace(/\\x/gi, '')     // \x prefix
    .replace(/0x/gi, '')      // 0x prefix
    .replace(/%/g, '')        // percent prefix (URL-style)
    .replace(/[\s,:;\-\r\n]+/g, '') // whitespace and common delimiters
    .trim();
}

// ─── Hex ↔ Bytes ────────────────────────────────────────────────────────────

/**
 * Convert a (possibly dirty) hex string to Uint8Array.
 * Auto-normalizes the input first.
 */
export function hexToBytes(hex: string): Uint8Array {
  const clean = normalizeHex(hex);
  if (clean.length === 0) return new Uint8Array(0);
  if (clean.length % 2 !== 0) {
    throw new Error(`Invalid hex length (${clean.length}): must be even`);
  }
  if (!/^[0-9a-fA-F]+$/.test(clean)) {
    throw new Error('Invalid hex characters');
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.substring(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Convert Uint8Array to hex string with optional delimiter.
 */
export function bytesToHex(bytes: Uint8Array, delimiter: string = ''): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    parts.push(bytes[i].toString(16).padStart(2, '0'));
  }
  if (delimiter === '0x' || delimiter === '\\x' || delimiter === '%') {
    return delimiter + parts.join(delimiter);
  }
  return parts.join(delimiter);
}

// ─── Latin1 (raw byte string) ↔ Bytes ───────────────────────────────────────

/**
 * Convert a latin1 string (each char = one byte) to Uint8Array.
 */
export function latin1ToBytes(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xFF;
  }
  return bytes;
}

/**
 * Convert Uint8Array to a latin1 string (each byte = one char).
 */
export function bytesToLatin1(bytes: Uint8Array): string {
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return str;
}

// ─── UTF-8 ↔ Bytes ──────────────────────────────────────────────────────────

export function utf8ToBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

export function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder('utf-8').decode(bytes);
}

/**
 * Try UTF-8 decode; fall back to latin1 if it contains invalid sequences.
 */
export function bytesToString(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return bytesToLatin1(bytes);
  }
}

// ─── Base64 ↔ Bytes ─────────────────────────────────────────────────────────

/**
 * Normalize a Base64 string (strip whitespace, convert URL-safe, fix padding).
 */
export function normalizeBase64(input: string): string {
  let clean = input.replace(/[\s\r\n]+/g, '');
  // URL-safe → standard
  if (/[-_]/.test(clean)) {
    clean = clean.replace(/-/g, '+').replace(/_/g, '/');
  }
  // Fix padding
  const pad = (4 - (clean.length % 4)) % 4;
  if (pad < 4) clean += '='.repeat(pad);
  return clean;
}

export function base64ToBytes(input: string): Uint8Array {
  const clean = normalizeBase64(input);
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// ─── Format detection ───────────────────────────────────────────────────────

/**
 * Detect the likely encoding format of input data.
 * Order: hex → base64 → base32 → utf8
 */
export function detectFormat(input: string): DataFormat {
  const trimmed = input.trim();
  if (!trimmed) return 'utf8';

  // Check if it looks like hex (with or without delimiters)
  const cleanedHex = normalizeHex(trimmed);
  if (
    cleanedHex.length > 0 &&
    cleanedHex.length % 2 === 0 &&
    /^[0-9a-fA-F]+$/.test(cleanedHex) &&
    // Must be mostly hex-like (not just a word like "cafe" or "dead")
    (trimmed.includes(' ') || trimmed.includes('0x') || trimmed.includes('\\x') ||
     cleanedHex.length >= 8)
  ) {
    return 'hex';
  }

  // Check Base64
  const b64 = trimmed.replace(/[\s\r\n]+/g, '');
  if (
    b64.length >= 4 &&
    /^[A-Za-z0-9+/\-_]+=*$/.test(b64) &&
    b64.length % 4 <= 2
  ) {
    return 'base64';
  }

  // Check Base32
  const b32 = trimmed.replace(/[\s\r\n=]+/g, '');
  if (
    b32.length >= 8 &&
    /^[A-Z2-7]+$/i.test(b32)
  ) {
    return 'base32';
  }

  return 'utf8';
}

// ─── Universal converters ───────────────────────────────────────────────────

/**
 * Convert input string to Uint8Array based on specified or auto-detected format.
 */
export function toBytes(input: string, format?: DataFormat): Uint8Array {
  const fmt = format || detectFormat(input);
  switch (fmt) {
    case 'hex':
      return hexToBytes(input);
    case 'base64':
      return base64ToBytes(input);
    case 'latin1':
    case 'raw':
      return latin1ToBytes(input);
    case 'utf8':
    default:
      return utf8ToBytes(input);
  }
}

/**
 * Convert Uint8Array to string in the given format.
 */
export function fromBytes(bytes: Uint8Array, format: DataFormat): string {
  switch (format) {
    case 'hex':
      return bytesToHex(bytes);
    case 'base64':
      return bytesToBase64(bytes);
    case 'latin1':
    case 'raw':
      return bytesToLatin1(bytes);
    case 'utf8':
    default:
      return bytesToString(bytes);
  }
}

// ─── Input normalization (pre-tool) ─────────────────────────────────────────

/**
 * Normalize input before tool execution.
 * Strips leading/trailing whitespace, normalizes line endings.
 */
export function normalizeInput(input: string): string {
  // Normalize line endings to LF
  return input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}
