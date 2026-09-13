/**
 * Cryptographic generators and utilities
 * All operations are client-side only
 */

export class Generators {
  /**
   * Generate a secure random password
   */
  static generatePassword(options: {
    length?: number;
    lowercase?: boolean;
    uppercase?: boolean;
    numbers?: boolean;
    symbols?: boolean;
    excludeAmbiguous?: boolean;
  } = {}): string {
    const {
      length = 16,
      lowercase = true,
      uppercase = true,
      numbers = true,
      symbols = true,
      excludeAmbiguous = false
    } = options;

    let chars = '';

    if (lowercase) {
      chars += excludeAmbiguous ? 'abcdefghjkmnpqrstuvwxyz' : 'abcdefghijklmnopqrstuvwxyz';
    }
    if (uppercase) {
      chars += excludeAmbiguous ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    }
    if (numbers) {
      chars += excludeAmbiguous ? '23456789' : '0123456789';
    }
    if (symbols) {
      chars += excludeAmbiguous ? '!@#$%^&*-_+=?' : '!@#$%^&*()_+-=[]{}|;:,.<>?';
    }

    if (chars.length === 0) {
      throw new Error('At least one character type must be selected');
    }

    // Use crypto.getRandomValues for secure randomness
    const array = new Uint32Array(length);
    crypto.getRandomValues(array);

    let password = '';
    for (let i = 0; i < length; i++) {
      password += chars[array[i] % chars.length];
    }

    return password;
  }

  /**
   * Generate UUID v4 (random)
   */
  static generateUUIDv4(): string {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);

    // Set version (4) and variant bits
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // Version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant

    const hex = Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  /**
   * Generate UUID v1 (timestamp-based)
   */
  static generateUUIDv1(): string {
    // Get current timestamp in 100-nanosecond intervals since Oct 15, 1582
    const now = Date.now();
    const gregorianOffset = 122192928000000000n; // Offset from Unix epoch to Gregorian
    const timestamp = BigInt(now) * 10000n + gregorianOffset;

    // Convert timestamp to hex parts
    const timeLow = Number(timestamp & 0xffffffffn);
    const timeMid = Number((timestamp >> 32n) & 0xffffn);
    const timeHigh = Number((timestamp >> 48n) & 0x0fffn) | 0x1000; // Version 1

    // Generate random clock sequence and node
    const clockSeq = crypto.getRandomValues(new Uint16Array(1))[0];
    const node = crypto.getRandomValues(new Uint8Array(6));

    // Set variant bits
    const clockSeqHi = ((clockSeq >> 8) & 0x3f) | 0x80;
    const clockSeqLow = clockSeq & 0xff;

    // Format UUID
    const parts = [
      timeLow.toString(16).padStart(8, '0'),
      timeMid.toString(16).padStart(4, '0'),
      timeHigh.toString(16).padStart(4, '0'),
      clockSeqHi.toString(16).padStart(2, '0') + clockSeqLow.toString(16).padStart(2, '0'),
      Array.from(node).map(b => b.toString(16).padStart(2, '0')).join('')
    ];

    return parts.join('-');
  }

  /**
   * Generate UUID v3 (MD5-based deterministic)
   */
  static async generateUUIDv3(name: string, namespace: string = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'): Promise<string> {
    // Convert namespace UUID to bytes
    const namespaceBytes = new Uint8Array(
      namespace.replace(/-/g, '').match(/.{2}/g)!.map(byte => parseInt(byte, 16))
    );

    // Convert name to bytes
    const encoder = new TextEncoder();
    const nameBytes = encoder.encode(name);

    // Concatenate namespace and name
    const data = new Uint8Array(namespaceBytes.length + nameBytes.length);
    data.set(namespaceBytes);
    data.set(nameBytes, namespaceBytes.length);

    // Generate MD5 hash (using SubtleCrypto is not available for MD5, use simple implementation)
    const hash = await this.md5(data);
    const bytes = new Uint8Array(hash);

    // Set version (3) and variant bits
    bytes[6] = (bytes[6] & 0x0f) | 0x30; // Version 3
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant

    const hex = Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  /**
   * Simple MD5 implementation for UUID v3
   */
  private static async md5(data: Uint8Array): Promise<ArrayBuffer> {
    // Note: WebCrypto doesn't support MD5, so we use a simple implementation
    // This is a simplified version for UUID generation purposes
    const K = [
      0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
      0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
      0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
      0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
      0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
      0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
      0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
      0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391
    ];
    const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];

    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;

    // Pad message
    const origLen = data.length;
    const padLen = (56 - (origLen + 1) % 64 + 64) % 64;
    const padded = new Uint8Array(origLen + 1 + padLen + 8);
    padded.set(data);
    padded[origLen] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, (origLen * 8) >>> 0, true);
    view.setUint32(padded.length - 4, Math.floor(origLen * 8 / 0x100000000), true);

    // Process blocks
    for (let i = 0; i < padded.length; i += 64) {
      const M = new Uint32Array(16);
      for (let j = 0; j < 16; j++) {
        M[j] = view.getUint32(i + j * 4, true);
      }

      let A = a0, B = b0, C = c0, D = d0;

      for (let j = 0; j < 64; j++) {
        let F: number, g: number;
        if (j < 16) { F = (B & C) | (~B & D); g = j; }
        else if (j < 32) { F = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
        else if (j < 48) { F = B ^ C ^ D; g = (3 * j + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * j) % 16; }

        F = (F + A + K[j] + M[g]) >>> 0;
        A = D; D = C; C = B;
        B = (B + ((F << S[4 * Math.floor(j / 16) + (j % 4)]) | (F >>> (32 - S[4 * Math.floor(j / 16) + (j % 4)])))) >>> 0;
      }

      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }

    const result = new Uint8Array(16);
    new DataView(result.buffer).setUint32(0, a0, true);
    new DataView(result.buffer).setUint32(4, b0, true);
    new DataView(result.buffer).setUint32(8, c0, true);
    new DataView(result.buffer).setUint32(12, d0, true);

    return result.buffer;
  }

  /**
   * Generate UUID v5 (SHA-1 based deterministic)
   */
  static async generateUUIDv5(name: string, namespace: string = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'): Promise<string> {
    // Convert namespace UUID to bytes
    const namespaceBytes = new Uint8Array(
      namespace.replace(/-/g, '').match(/.{2}/g)!.map(byte => parseInt(byte, 16))
    );

    // Convert name to bytes
    const encoder = new TextEncoder();
    const nameBytes = encoder.encode(name);

    // Concatenate namespace and name
    const data = new Uint8Array(namespaceBytes.length + nameBytes.length);
    data.set(namespaceBytes);
    data.set(nameBytes, namespaceBytes.length);

    // Generate SHA-1 hash
    const hashBuffer = await crypto.subtle.digest('SHA-1', data);
    const hashArray = new Uint8Array(hashBuffer);

    // Take first 16 bytes
    const bytes = hashArray.slice(0, 16);

    // Set version (5) and variant bits
    bytes[6] = (bytes[6] & 0x0f) | 0x50; // Version 5
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant

    const hex = Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  /**
   * Generate UUID v6 (reordered timestamp - RFC 9562)
   * Similar to v1 but with timestamp bits reordered for better sortability
   */
  static generateUUIDv6(): string {
    const now = Date.now();
    const gregorianOffset = 122192928000000000n;
    const timestamp = BigInt(now) * 10000n + gregorianOffset;

    // Reorder timestamp for sortability (high bits first)
    const timeHigh = Number((timestamp >> 28n) & 0xffffffffn);
    const timeMid = Number((timestamp >> 12n) & 0xffffn);
    const timeLow = Number(timestamp & 0x0fffn) | 0x6000; // Version 6

    // Generate random clock sequence and node
    const clockSeq = crypto.getRandomValues(new Uint16Array(1))[0];
    const node = crypto.getRandomValues(new Uint8Array(6));

    const clockSeqHi = ((clockSeq >> 8) & 0x3f) | 0x80;
    const clockSeqLow = clockSeq & 0xff;

    const parts = [
      timeHigh.toString(16).padStart(8, '0'),
      timeMid.toString(16).padStart(4, '0'),
      timeLow.toString(16).padStart(4, '0'),
      clockSeqHi.toString(16).padStart(2, '0') + clockSeqLow.toString(16).padStart(2, '0'),
      Array.from(node).map(b => b.toString(16).padStart(2, '0')).join('')
    ];

    return parts.join('-');
  }

  /**
   * Generate UUID v7 (Unix timestamp with random - RFC 9562)
   * Modern timestamp-based UUID, optimized for databases
   */
  static generateUUIDv7(): string {
    const now = BigInt(Date.now());
    const bytes = new Uint8Array(16);

    // First 48 bits: Unix timestamp in milliseconds (RFC 9562)
    bytes[0] = Number((now >> 40n) & 0xffn);
    bytes[1] = Number((now >> 32n) & 0xffn);
    bytes[2] = Number((now >> 24n) & 0xffn);
    bytes[3] = Number((now >> 16n) & 0xffn);
    bytes[4] = Number((now >> 8n) & 0xffn);
    bytes[5] = Number(now & 0xffn);

    // Fill remaining bytes with random data
    const randomBytes = crypto.getRandomValues(new Uint8Array(10));
    bytes.set(randomBytes, 6);

    // Set version (7) and variant bits
    bytes[6] = (bytes[6] & 0x0f) | 0x70; // Version 7
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant

    const hex = Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  /**
   * Generate multiple UUIDs
   */
  static generateUUIDs(count: number): string[] {
    const uuids: string[] = [];
    for (let i = 0; i < count; i++) {
      uuids.push(this.generateUUIDv4());
    }
    return uuids;
  }

  /**
   * Generate a random hex key
   */
  static generateHexKey(bytes: number = 32): string {
    const array = new Uint8Array(bytes);
    crypto.getRandomValues(array);
    return Array.from(array)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /**
   * Generate a random base64 key
   */
  static generateBase64Key(bytes: number = 32): string {
    const array = new Uint8Array(bytes);
    crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array));
  }

  /**
   * Calculate Shannon entropy of a string
   */
  static calculateEntropy(text: string): number {
    if (text.length === 0) return 0;

    const freq: Record<string, number> = {};
    for (const char of text) {
      freq[char] = (freq[char] || 0) + 1;
    }

    let entropy = 0;
    const len = text.length;

    for (const char in freq) {
      const p = freq[char] / len;
      entropy -= p * Math.log2(p);
    }

    return entropy;
  }

  /**
   * Analyze password strength
   */
  static analyzePasswordStrength(password: string): {
    score: number;
    strength: 'Very Weak' | 'Weak' | 'Medium' | 'Strong' | 'Very Strong';
    entropy: number;
    feedback: string[];
  } {
    const feedback: string[] = [];
    let score = 0;

    // Length check
    if (password.length < 8) {
      feedback.push('Password should be at least 8 characters');
    } else if (password.length < 12) {
      score += 1;
      feedback.push('Consider using 12+ characters for better security');
    } else if (password.length < 16) {
      score += 2;
    } else {
      score += 3;
    }

    // Character variety
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[^a-zA-Z0-9]/.test(password);

    const variety = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;
    score += variety;

    if (!hasLower) feedback.push('Add lowercase letters');
    if (!hasUpper) feedback.push('Add uppercase letters');
    if (!hasNumber) feedback.push('Add numbers');
    if (!hasSymbol) feedback.push('Add symbols');

    // Common patterns
    if (/^[0-9]+$/.test(password)) {
      feedback.push('Avoid using only numbers');
      score -= 2;
    }
    if (/^[a-zA-Z]+$/.test(password)) {
      feedback.push('Add numbers or symbols');
      score -= 1;
    }
    if (/(.)\1{2,}/.test(password)) {
      feedback.push('Avoid repeating characters');
      score -= 1;
    }
    if (/^(password|123456|qwerty|abc123)/i.test(password)) {
      feedback.push('Avoid common passwords');
      score -= 3;
    }

    const entropy = this.calculateEntropy(password);

    // Determine strength
    let strength: 'Very Weak' | 'Weak' | 'Medium' | 'Strong' | 'Very Strong';
    if (score <= 2) strength = 'Very Weak';
    else if (score <= 4) strength = 'Weak';
    else if (score <= 6) strength = 'Medium';
    else if (score <= 8) strength = 'Strong';
    else strength = 'Very Strong';

    if (feedback.length === 0) {
      feedback.push('Excellent password!');
    }

    return {
      score: Math.max(0, Math.min(10, score)),
      strength,
      entropy,
      feedback
    };
  }

  /**
   * Generate a secure random string
   */
  static generateRandomString(length: number, charset?: string): string {
    const defaultCharset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const chars = charset || defaultCharset;

    const array = new Uint32Array(length);
    crypto.getRandomValues(array);

    return Array.from(array)
      .map(x => chars[x % chars.length])
      .join('');
  }

  /**
   * Generate a cryptographically secure random number in range
   */
  static generateRandomNumber(min: number, max: number): number {
    const range = max - min + 1;
    const bytesNeeded = Math.ceil(Math.log2(range) / 8);
    const maxValid = Math.floor(0x100 ** bytesNeeded / range) * range - 1;

    const randomBytes = new Uint8Array(bytesNeeded);
    let randomValue: number;

    do {
      crypto.getRandomValues(randomBytes);
      randomValue = randomBytes.reduce((acc, byte, i) => acc + byte * 0x100 ** i, 0);
    } while (randomValue > maxValid);

    return min + (randomValue % range);
  }

  /**
   * Generate multiple random numbers
   */
  static generateRandomNumbers(count: number, min: number, max: number): number[] {
    const numbers: number[] = [];
    for (let i = 0; i < count; i++) {
      numbers.push(this.generateRandomNumber(min, max));
    }
    return numbers;
  }
}
