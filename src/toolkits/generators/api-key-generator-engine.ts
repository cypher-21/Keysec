import { randomBytes, randomString } from '@/lib/secure-random';
import { bytesToHex } from '@noble/hashes/utils.js';

/** API key generator: prefixed (Stripe-style), checksummed (GitHub-style), hex, base62, and mock-JWT formats. */

export type ApiKeyFormat = 'prefixed' | 'checksummed' | 'hex' | 'base62' | 'jwt_mock';

export interface ApiKeyGeneratorOptions {
  format?: ApiKeyFormat;
  prefix?: string;
  length?: number;
  count?: number;
}

export interface ApiKeyGeneratorData {
  format: ApiKeyFormat;
  prefix: string;
  length: number;
  count: number;
  keys: string[];
}

export interface ApiKeyResult {
  output: string;
  data: ApiKeyGeneratorData;
}

const BASE62_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function getRandomBase62(length: number): string {
  return randomString(length, BASE62_CHARS);
}

function getRandomHex(length: number): string {
  return bytesToHex(randomBytes(Math.ceil(length / 2))).slice(0, length);
}

function crc32(str: string): number {
  let crc = ~0;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i);
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320);
    }
  }
  return ~crc >>> 0;
}

function encodeCrc32Base62(num: number): string {
  let n = num;
  let str = '';
  while (n > 0) {
    str = BASE62_CHARS[n % 62] + str;
    n = Math.floor(n / 62);
  }
  return str.padStart(6, '0').slice(-6);
}

function generateSingleApiKey(format: ApiKeyFormat, prefix: string, targetLength: number): string {
  const p = prefix.trim().replace(/_+$/, '');

  switch (format) {
    case 'prefixed': {
      const payloadLen = targetLength - (p.length ? p.length + 1 : 0);
      if (payloadLen < 16) throw new Error('Increase the key length or shorten the prefix to leave 16 random characters');
      return p ? `${p}_${getRandomBase62(payloadLen)}` : getRandomBase62(payloadLen);
    }
    case 'checksummed': {
      const effectivePrefix = p || 'ghp';
      const payloadLen = targetLength - effectivePrefix.length - 1 - 6;
      if (payloadLen < 16) throw new Error('Increase the key length or shorten the prefix to leave 16 random characters plus the checksum');
      const payload = getRandomBase62(payloadLen);
      return `${effectivePrefix}_${payload}${encodeCrc32Base62(crc32(payload))}`;
    }
    case 'hex':
      return getRandomHex(targetLength);
    case 'jwt_mock': {
      const randomLength = targetLength - 5;
      const partLength = Math.floor(randomLength / 3);
      return `eyJ${getRandomBase62(partLength)}.${getRandomBase62(randomLength - 2 * partLength)}.${getRandomBase62(partLength)}`;
    }
    case 'base62':
    default:
      return getRandomBase62(targetLength);
  }
}

export function generateApiKeyWithAnalysis(options: ApiKeyGeneratorOptions = {}): ApiKeyResult {
  const format = options.format || 'prefixed';
  const prefix = (options.prefix ?? 'sk_live').trim();
  const length = Math.max(16, Math.min(128, options.length ?? 32));
  const count = Math.max(1, Math.min(50, options.count ?? 1));
  const keys = Array.from({ length: count }, () => generateSingleApiKey(format, prefix, length));
  return { output: keys.join('\n'), data: { format, prefix, length, count, keys } };
}
