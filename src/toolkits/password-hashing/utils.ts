/**
 * Password hashing utilities
 * All operations are client-side only
 */

import bcrypt from 'bcryptjs';

export class PasswordHash {
  /**
   * Hash password with bcrypt
   */
  static async bcryptHash(password: string, rounds: number = 10): Promise<string> {
    try {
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

  /**
   * scrypt key derivation (using PBKDF2 approximation)
   * Note: True scrypt requires WebAssembly library for production use
   */
  static async scrypt(
    password: string,
    salt: string,
    N: number = 16384,
    _r: number = 8,
    _p: number = 1,
    keyLength: number = 32
  ): Promise<string> {
    // Simplified version using PBKDF2
    // For true scrypt, integrate hash-wasm or noble-hashes library
    void _r; // intentionally unused in simplified implementation
    void _p; // intentionally unused in simplified implementation
    const iterations = Math.floor(N / 16); // Approximation
    return await this.pbkdf2(password, salt, iterations, keyLength, 'SHA-256');
  }

  /**
   * Argon2 key derivation (using PBKDF2 approximation)
   * Note: True Argon2 requires WebAssembly library for production use
   */
  static async argon2(
    password: string,
    salt: string,
    iterations: number = 3,
    _memory: number = 4096,
    _parallelism: number = 1,
    keyLength: number = 32,
    _variant: 'argon2i' | 'argon2d' | 'argon2id' = 'argon2id'
  ): Promise<string> {
    // Fallback using PBKDF2 since Argon2 requires WebAssembly
    // For production, integrate @noble/hashes/argon2 or argon2-browser
    // Use higher iterations to compensate for lack of memory-hardness
    void _memory; // intentionally unused in fallback
    void _parallelism; // intentionally unused in fallback
    void _variant; // intentionally unused in fallback
    const effectiveIterations = Math.max(100000, iterations * 10000);
    return await this.pbkdf2(password, salt, effectiveIterations, keyLength, 'SHA-256');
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
