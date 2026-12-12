import { randomBytes, randomString } from '@/lib/secure-random';

/** Cryptographically secure random key/token generator (hex, base64, alphanumeric). */

export interface KeyGeneratorData {
    key: string;
    byteLength: number;
    charLength: number;
    entropyBits: number;
    formatRequested: 'hex' | 'base64' | 'alphanumeric';
    formats: {
        hex: string;
        base64: string;
        base64Url: string;
    };
}

function toHex(bytes: Uint8Array): string {
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function toBase64(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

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

    let primaryKey: string;
    let entropyBits: number;
    switch (format) {
        case 'base64':
            primaryKey = base64Key;
            entropyBits = rawLength * 8;
            break;
        case 'alphanumeric':
            primaryKey = alphanumKey;
            entropyBits = Math.round(rawLength * Math.log2(62));
            break;
        case 'hex':
        default:
            primaryKey = hexKey;
            entropyBits = rawLength * 8;
            break;
    }

    const data: KeyGeneratorData = {
        key: primaryKey,
        byteLength: rawLength,
        charLength: primaryKey.length,
        entropyBits,
        formatRequested: format,
        formats: {
            hex: hexKey,
            base64: base64Key,
            base64Url: base64Key.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
        },
    };

    return { output: data.key, data };
}
