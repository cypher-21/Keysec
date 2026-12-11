/**
 * Password hashing utilities
 * All operations are client-side only
 */

import bcrypt from 'bcryptjs';
import { scryptAsync } from '@noble/hashes/scrypt.js';

export type Pbkdf2Algorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';

function utf8Bytes(value: string | Uint8Array): Uint8Array {
  return typeof value === 'string' ? new TextEncoder().encode(value) : value;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  if (!/^(?:[0-9a-fA-F]{2})+$/.test(hex)) throw new Error('Expected an even-length hexadecimal value');
  return Uint8Array.from({ length: hex.length / 2 }, (_, i) => Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16));
}

/** PHC strings use the standard base64 alphabet without padding. */
function encodePhcBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=+$/, '');
}

function decodePhcBase64(value: string): Uint8Array {
  if (!/^[A-Za-z0-9+/]+$/.test(value)) throw new Error('Expected unpadded base64 in PHC string');
  const binary = atob(value + '='.repeat((4 - (value.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function parseJsonRecord(stored: string): Record<string, unknown> | null {
  const trimmed = stored.trim();
  if (!trimmed.startsWith('{')) return null;
  const parsed: unknown = JSON.parse(trimmed);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Stored JSON record must be an object');
  return parsed as Record<string, unknown>;
}

function recordString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) throw new Error(`Stored record is missing "${key}"`);
  return value;
}

function recordNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) throw new Error(`Stored record is missing numeric "${key}"`);
  return value;
}

export class PasswordHash {
  /**
   * Hash password with bcrypt
   */
  static async bcryptHash(password: string, rounds: number = 10): Promise<string> {
    try {
      if (!Number.isInteger(rounds) || rounds < 4 || rounds > 15) throw new Error('bcrypt cost must be between 4 and 15');
      if (new TextEncoder().encode(password).length > 72) throw new Error('bcrypt passwords must not exceed 72 UTF-8 bytes');
      const salt = await bcrypt.genSalt(rounds);
      return await bcrypt.hash(password, salt);
    } catch (error) {
      throw new Error(`bcrypt hashing failed: ${(error as Error).message}`);
    }
  }

  /**
   * Verify bcrypt password
   */
  static async bcryptVerify(password: string, hash: string): Promise<boolean> {
    try {
      if (new TextEncoder().encode(password).length > 72) throw new Error('bcrypt passwords must not exceed 72 UTF-8 bytes');
      if (!/^\$2[aby]\$(0[4-9]|1[0-5])\$[./A-Za-z0-9]{53}$/.test(hash)) throw new Error('Invalid bcrypt hash or unsupported cost (maximum 15)');
      return await bcrypt.compare(password, hash);
    } catch (error) {
      throw new Error(`bcrypt verification failed: ${(error as Error).message}`);
    }
  }

  /**
   * PBKDF2 key derivation
   */
  static async pbkdf2(
    password: string,
    salt: string | Uint8Array,
    iterations: number = 600000,
    keyLength: number = 32,
    algorithm: Pbkdf2Algorithm = 'SHA-256'
  ): Promise<string> {
    try {
      if (!Number.isSafeInteger(iterations) || iterations < 1 || iterations > 10_000_000) throw new Error('PBKDF2 iterations must be between 1 and 10000000');
      if (!Number.isSafeInteger(keyLength) || keyLength < 16 || keyLength > 128) throw new Error('PBKDF2 key length must be between 16 and 128 bytes');
      const passwordBuffer = new TextEncoder().encode(password);
      const saltBuffer = utf8Bytes(salt);

      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        passwordBuffer,
        'PBKDF2',
        false,
        ['deriveBits']
      );

      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltBuffer as BufferSource,
          iterations,
          hash: algorithm
        },
        keyMaterial,
        keyLength * 8
      );

      return bytesToHex(new Uint8Array(derivedBits));
    } catch (error) {
      throw new Error(`PBKDF2 derivation failed: ${(error as Error).message}`);
    }
  }

  /**
   * Generate random salt
   */
  static generateSalt(length: number = 16): string {
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  static async scrypt(password: string, salt: string | Uint8Array, N = 16384, r = 8, p = 1, keyLength = 32): Promise<string> {
    if (!Number.isSafeInteger(N) || N < 2 || (N & (N - 1)) !== 0 || N > 131072) throw new Error('scrypt N must be a power of two between 2 and 131072');
    if (![r, p, keyLength].every(Number.isSafeInteger) || r < 1 || r > 16 || p < 1 || p > 4 || keyLength < 16 || keyLength > 128 || 128 * N * r > 128 * 1024 * 1024) throw new Error('scrypt parameters exceed the 128 MiB memory limit');
    const key = await scryptAsync(password, salt, { N, r, p, dkLen: keyLength });
    return bytesToHex(key);
  }

  static async argon2(password: string, salt: string | Uint8Array, iterations = 3, memory = 4096, parallelism = 1, keyLength = 32, variant: 'argon2i' | 'argon2d' | 'argon2id' = 'argon2id'): Promise<string> {
    if (![iterations, memory, parallelism, keyLength].every(Number.isSafeInteger) || iterations < 1 || iterations > 10 || memory < 8 * parallelism || memory > 65536 || parallelism < 1 || parallelism > 4 || keyLength < 16 || keyLength > 128) throw new Error('Invalid Argon2 parameters');
    if (utf8Bytes(salt).length < 8) throw new Error('Argon2 salt must contain at least 8 bytes');
    const { argon2id, argon2i, argon2d } = await import('hash-wasm');
    const algorithms = { argon2id, argon2i, argon2d };
    if (!algorithms[variant]) throw new Error('Invalid Argon2 variant');
    return algorithms[variant]({ password, salt, iterations, memorySize: memory, parallelism, hashLength: keyLength, outputType: 'hex' });
  }

  /** Format a PBKDF2 result in PHC-style string form, e.g. `$pbkdf2-sha256$i=600000,l=32$<salt>$<hash>`. */
  static pbkdf2Phc(salt: string | Uint8Array, iterations: number, keyLength: number, algorithm: Pbkdf2Algorithm, derivedKeyHex: string): string {
    const name = `pbkdf2-${algorithm.toLowerCase().replace('-', '')}`;
    return `$${name}$i=${iterations},l=${keyLength}$${encodePhcBase64(utf8Bytes(salt))}$${encodePhcBase64(hexToBytes(derivedKeyHex))}`;
  }

  /** Format an Argon2 result in PHC string form, e.g. `$argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>`. */
  static argon2Phc(variant: 'argon2i' | 'argon2d' | 'argon2id', iterations: number, memory: number, parallelism: number, salt: string | Uint8Array, hashHex: string): string {
    return `$${variant}$v=19$m=${memory},t=${iterations},p=${parallelism}$${encodePhcBase64(utf8Bytes(salt))}$${encodePhcBase64(hexToBytes(hashHex))}`;
  }

  /** Format a scrypt result in PHC string form, e.g. `$scrypt$ln=14,r=8,p=1$<salt>$<hash>`. */
  static scryptPhc(N: number, r: number, p: number, salt: string | Uint8Array, hashHex: string): string {
    if (!Number.isSafeInteger(N) || N < 2 || (N & (N - 1)) !== 0) throw new Error('scrypt N must be a power of two');
    return `$scrypt$ln=${Math.log2(N)},r=${r},p=${p}$${encodePhcBase64(utf8Bytes(salt))}$${encodePhcBase64(hexToBytes(hashHex))}`;
  }

  /** Verify against a PHC string (`$pbkdf2-sha256$...`) or an earlier KeySec JSON record. */
  static async verifyPbkdf2(password: string, stored: string): Promise<boolean> {
    const phc = /^\$pbkdf2-(sha1|sha256|sha384|sha512)\$i=(\d+),l=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/.exec(stored.trim());
    if (phc) {
      const algorithm = ('SHA-' + phc[1].slice(3)) as Pbkdf2Algorithm;
      const expected = decodePhcBase64(phc[5]);
      if (expected.length !== Number(phc[3])) throw new Error('PHC hash length does not match l parameter');
      const derived = hexToBytes(await this.pbkdf2(password, decodePhcBase64(phc[4]), Number(phc[2]), expected.length, algorithm));
      return equalBytes(derived, expected);
    }
    const record = parseJsonRecord(stored);
    if (record?.algorithm !== 'PBKDF2') throw new Error('Stored value is not a PBKDF2 PHC string or KeySec JSON record');
    const algorithm = recordString(record, 'hash') as Pbkdf2Algorithm;
    if (!(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const).includes(algorithm)) throw new Error('Stored record has an unsupported PBKDF2 algorithm');
    const derived = await this.pbkdf2(password, recordString(record, 'salt'), recordNumber(record, 'iterations'), recordNumber(record, 'keyLength'), algorithm);
    return equalBytes(hexToBytes(derived), hexToBytes(recordString(record, 'derivedKey')));
  }

  /** Verify against a PHC string (`$argon2id$v=19$...`) or an earlier KeySec JSON record. Only version 19 is supported. */
  static async verifyArgon2(password: string, stored: string): Promise<boolean> {
    const phc = /^\$(argon2i|argon2d|argon2id)\$v=(\d+)\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/.exec(stored.trim());
    if (phc) {
      if (phc[2] !== '19') throw new Error('Only Argon2 version 19 (0x13) is supported');
      const expected = decodePhcBase64(phc[7]);
      const derived = await this.argon2(password, decodePhcBase64(phc[6]), Number(phc[4]), Number(phc[3]), Number(phc[5]), expected.length, phc[1] as 'argon2id');
      return equalBytes(hexToBytes(derived), expected);
    }
    const record = parseJsonRecord(stored);
    const variant = typeof record?.algorithm === 'string' ? record.algorithm.toLowerCase() : '';
    if (!record || !(['argon2i', 'argon2d', 'argon2id'] as const).includes(variant as 'argon2id')) throw new Error('Stored value is not an Argon2 PHC string or KeySec JSON record');
    const derived = await this.argon2(password, recordString(record, 'salt'), recordNumber(record, 'iterations'), recordNumber(record, 'memoryKiB'), recordNumber(record, 'parallelism'), recordNumber(record, 'keyLength'), variant as 'argon2id');
    return equalBytes(hexToBytes(derived), hexToBytes(recordString(record, 'derivedKey')));
  }

  /** Verify against a PHC string (`$scrypt$ln=14,...`) or an earlier KeySec JSON record. */
  static async verifyScrypt(password: string, stored: string): Promise<boolean> {
    const phc = /^\$scrypt\$ln=(\d+),r=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/.exec(stored.trim());
    if (phc) {
      const expected = decodePhcBase64(phc[5]);
      const derived = await this.scrypt(password, decodePhcBase64(phc[4]), 2 ** Number(phc[1]), Number(phc[2]), Number(phc[3]), expected.length);
      return equalBytes(hexToBytes(derived), expected);
    }
    const record = parseJsonRecord(stored);
    if (record?.algorithm !== 'scrypt') throw new Error('Stored value is not a scrypt PHC string or KeySec JSON record');
    const derived = await this.scrypt(password, recordString(record, 'salt'), recordNumber(record, 'N'), recordNumber(record, 'r'), recordNumber(record, 'p'), recordNumber(record, 'keyLength'));
    return equalBytes(hexToBytes(derived), hexToBytes(recordString(record, 'derivedKey')));
  }

  /**
   * Hash password with SHA-256 (NOT recommended for passwords, included for completeness)
   */
  static async sha256Hash(password: string, salt?: string): Promise<string> {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(salt ? password + salt : password);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      
      return Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    } catch (error) {
      throw new Error(`SHA-256 hashing failed: ${(error as Error).message}`);
    }
  }

  /**
   * Timing-safe comparison
   */
  static timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return result === 0;
  }
}
