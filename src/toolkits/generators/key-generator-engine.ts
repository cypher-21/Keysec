import { randomBytes, randomString } from '@/lib/secure-random';
/**
 * Cryptographically Secure Key & Token Generation Engine
 * Generates true CSPRNG keys, calculates cryptographic entropy,
 * determines security tier equivalence (AES-128, AES-256, Quantum-resistant),
 * provides multi-format exports, code snippets, and Shannon randomness audits.
 * 
 * STRICT NO-EMOJI POLICY: Professional typography and Lucide SVG icons only.
 */

export interface KeyCodeSnippets {
    typescript: string;
    python: string;
    go: string;
    rust: string;
}

export interface KeyFormats {
    primary: string;
    hex: string;
    base64: string;
    base64Url: string;
    hexArray: string;
    envVar: string;
    snippets: KeyCodeSnippets;
}

export interface KeyGeneratorData {
    key: string;
    byteLength: number;
    charLength: number;
    entropyBits: number;
    securityTier: 'Basic (< 128-bit)' | 'Standard (128-bit)' | 'Enterprise (256-bit)' | 'Maximum (512-bit+)';
    securityTierDescription: string;
    formatRequested: 'hex' | 'base64' | 'alphanumeric';
    csprngSource: string;
    observedEntropyBitsPerByte: number;
    formats: KeyFormats;
}

/**
 * Convert Uint8Array to hex string
 */
function toHex(bytes: Uint8Array): string {
    return Array.from(bytes)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

/**
 * Convert Uint8Array to Base64 string
 */
function toBase64(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

/**
 * Convert Uint8Array to URL-safe Base64 string
 */
function toBase64Url(bytes: Uint8Array): string {
    return toBase64(bytes)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

/**
 * Calculate observed Shannon entropy across bytes (bits per byte, max 8.0)
 */
function calculateByteEntropy(bytes: Uint8Array): number {
    if (bytes.length === 0) return 0;
    const freq: Record<number, number> = {};
    for (let i = 0; i < bytes.length; i++) {
        freq[bytes[i]] = (freq[bytes[i]] || 0) + 1;
    }
    let entropy = 0;
    const len = bytes.length;
    for (const b in freq) {
        const p = freq[b] / len;
        entropy -= p * Math.log2(p);
    }
    return Math.round(entropy * 100) / 100;
}

/**
 * Generate cryptographically secure random key
 */
export function generateCryptographicKey(options: {
    length?: number;
    format?: string;
}): { output: string; data: KeyGeneratorData } {
    const rawLength = Math.max(8, Math.min(256, options.length ?? 32));
    const format = (options.format || 'hex').toLowerCase() as 'hex' | 'base64' | 'alphanumeric';

    const alphanumKey = format === 'alphanumeric'
        ? randomString(rawLength, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') : '';
    const bytes = alphanumKey ? new TextEncoder().encode(alphanumKey) : randomBytes(rawLength);
    const hexKey = toHex(bytes);
    const base64Key = toBase64(bytes);
    const base64UrlKey = toBase64Url(bytes);

    // Determine primary key representation based on requested format
    let primaryKey: string;
    let entropyBits: number;

    switch (format) {
        case 'base64':
            primaryKey = base64Key;
            entropyBits = rawLength * 8;
            break;
        case 'alphanumeric':
            primaryKey = alphanumKey;
            // log2(62) ≈ 5.9542 bits per char
            entropyBits = Math.round(rawLength * Math.log2(62));
            break;
        case 'hex':
        default:
            primaryKey = hexKey;
            entropyBits = rawLength * 8;
            break;
    }

    // Security Tier Classification
    let securityTier: KeyGeneratorData['securityTier'];
    let securityTierDescription: string;

    if (entropyBits < 128) {
        securityTier = 'Basic (< 128-bit)';
        securityTierDescription = 'Suitable for short-lived session tokens or low-risk identifiers. Below high-security baseline.';
    } else if (entropyBits < 256) {
        securityTier = 'Standard (128-bit)';
        securityTierDescription = 'Equivalent to AES-128. Strong defense against all known classical brute-force capabilities.';
    } else if (entropyBits < 512) {
        securityTier = 'Enterprise (256-bit)';
        securityTierDescription = 'Equivalent to AES-256 / SHA-256. Industry gold standard for master keys, API secrets, and TLS.';
    } else {
        securityTier = 'Maximum (512-bit+)';
        securityTierDescription = 'Quantum-resistant security margin. Ideal for root CA certificates and HMAC-SHA512 keys.';
    }

    // Byte array code representation: [0x1a, 0x2b, ...]
    const hexArray = `[${Array.from(bytes).map(b => `0x${b.toString(16).padStart(2, '0')}`).join(', ')}]`;

    // Code snippets
    const snippets: KeyCodeSnippets = {
        typescript: `export const SECRET_KEY = "${primaryKey}";`,
        python: `SECRET_KEY = "${primaryKey}"`,
        go: `var SecretKey = []byte("${primaryKey}")`,
        rust: `pub const SECRET_KEY: &str = "${primaryKey}";`,
    };

    const formats: KeyFormats = {
        primary: primaryKey,
        hex: hexKey,
        base64: base64Key,
        base64Url: base64UrlKey,
        hexArray,
        envVar: `SECRET_KEY="${primaryKey}"`,
        snippets,
    };

    const observedEntropyBitsPerByte = calculateByteEntropy(bytes);

    const data: KeyGeneratorData = {
        key: primaryKey,
        byteLength: rawLength,
        charLength: primaryKey.length,
        entropyBits,
        securityTier,
        securityTierDescription,
        formatRequested: format,
        csprngSource: 'Web Cryptography API (CSPRNG)',
        observedEntropyBitsPerByte,
        formats,
    };

  return { output: data.key, data };
}
