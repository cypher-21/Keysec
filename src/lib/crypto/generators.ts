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
   * Generate UUID v5 (SHA-1 based)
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
