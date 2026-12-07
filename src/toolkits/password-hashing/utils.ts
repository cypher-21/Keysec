/**
 * Password hashing utilities
 * All operations are client-side only
 */

import bcrypt from 'bcryptjs';
import { scryptAsync } from '@noble/hashes/scrypt.js';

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
    salt: string,
    iterations: number = 100000,
    keyLength: number = 32,
    algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' = 'SHA-256'
  ): Promise<string> {
    try {
      const encoder = new TextEncoder();
      const passwordBuffer = encoder.encode(password);
      const saltBuffer = encoder.encode(salt);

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
          salt: saltBuffer,
          iterations,
          hash: algorithm
        },
        keyMaterial,
        keyLength * 8
      );

      // Convert to hex
      return Array.from(new Uint8Array(derivedBits))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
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

  static async scrypt(password: string, salt: string, N = 16384, r = 8, p = 1, keyLength = 32): Promise<string> {
    if (!Number.isSafeInteger(N) || N < 2 || (N & (N - 1)) !== 0 || N > 131072) throw new Error('scrypt N must be a power of two between 2 and 131072');
    if (![r, p, keyLength].every(Number.isSafeInteger) || r < 1 || r > 16 || p < 1 || p > 4 || keyLength < 16 || keyLength > 128 || 128 * N * r > 128 * 1024 * 1024) throw new Error('scrypt parameters exceed the 128 MiB memory limit');
    const key = await scryptAsync(password, salt, { N, r, p, dkLen: keyLength });
    return Array.from(key, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  static async argon2(password: string, salt: string, iterations = 3, memory = 4096, parallelism = 1, keyLength = 32, variant: 'argon2i' | 'argon2d' | 'argon2id' = 'argon2id'): Promise<string> {
    if (![iterations, memory, parallelism, keyLength].every(Number.isSafeInteger) || iterations < 1 || iterations > 10 || memory < 8 * parallelism || memory > 65536 || parallelism < 1 || parallelism > 4 || keyLength < 16 || keyLength > 128) throw new Error('Invalid Argon2 parameters');
    if (new TextEncoder().encode(salt).length < 8) throw new Error('Argon2 salt must contain at least 8 UTF-8 bytes');
    const { argon2id, argon2i, argon2d } = await import('hash-wasm');
    const algorithms = { argon2id, argon2i, argon2d };
    if (!algorithms[variant]) throw new Error('Invalid Argon2 variant');
    return algorithms[variant]({ password, salt, iterations, memorySize: memory, parallelism, hashLength: keyLength, outputType: 'hex' });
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
