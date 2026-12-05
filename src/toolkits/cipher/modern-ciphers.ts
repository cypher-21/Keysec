import CryptoJS from 'crypto-js';

export interface EncryptionOptions {
  mode?: string;
  padding?: string;
  iv?: string;
  ivFormat?: 'hex' | 'utf8';
  keyFormat?: 'hex' | 'utf8';
  inputFormat?: 'hex' | 'base64' | 'raw';
  outputFormat?: 'hex' | 'base64' | 'raw';
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function getCryptoMode(mode: string) {
  switch (mode.toUpperCase()) {
    case 'ECB': return CryptoJS.mode.ECB;
    case 'CFB': return CryptoJS.mode.CFB;
    case 'OFB': return CryptoJS.mode.OFB;
    case 'CTR': return CryptoJS.mode.CTR;
    case 'CBC':
    default:    return CryptoJS.mode.CBC;
  }
}

function getCryptoPadding(padding: string) {
  switch (padding) {
    case 'NoPadding':  return CryptoJS.pad.NoPadding;
    case 'ZeroPadding': return CryptoJS.pad.ZeroPadding;
    case 'Iso10126':   return CryptoJS.pad.Iso10126;
    case 'AnsiX923':   return CryptoJS.pad.AnsiX923;
    case 'Pkcs7':
    default: return {
      pad: CryptoJS.pad.Pkcs7.pad,
      unpad(data: {sigBytes:number; words:number[]}) {
        const byte=(i:number)=>(data.words[i >>> 2] >>> (24-(i%4)*8)) & 255;
        const count=byte(data.sigBytes-1);
        if(count<1 || count>16 || count>data.sigBytes) throw new Error('Invalid padding: wrong key, IV or corrupted ciphertext');
        for(let i=data.sigBytes-count;i<data.sigBytes;i++) if(byte(i)!==count) throw new Error('Invalid padding: wrong key, IV or corrupted ciphertext');
        data.sigBytes-=count;
      }
    };
  }
}

/**
 * Parse a key string into a CryptoJS WordArray.
 * CyberChef treats hex keys as raw bytes — we do the same.
 */
function parseKey(key: string, format: 'hex' | 'utf8' = 'utf8') {
  if (format === 'hex') {
    // Strip common delimiters/prefixes from hex
    const clean = key
      .replace(/\\x/gi, '')
      .replace(/0x/gi, '')
      .replace(/[\s,:;\-\r\n]+/g, '');
    if (!/^(?:[a-f\d]{2})+$/i.test(clean)) throw new Error('Expected complete hexadecimal bytes');
    return CryptoJS.enc.Hex.parse(clean);
  }
  return CryptoJS.enc.Utf8.parse(key);
}

/**
 * Parse an IV string into a CryptoJS WordArray.
 */
function parseIV(iv: string, format: 'hex' | 'utf8' = 'hex') {
  if (format === 'hex') {
    const clean = iv
      .replace(/\\x/gi, '')
      .replace(/0x/gi, '')
      .replace(/[\s,:;\-\r\n]+/g, '');
    if (!/^(?:[a-f\d]{2})+$/i.test(clean)) throw new Error('Expected complete hexadecimal bytes');
    return CryptoJS.enc.Hex.parse(clean);
  }
  return CryptoJS.enc.Utf8.parse(iv);
}

/**
 * Parse ciphertext into a CryptoJS CipherParams object.
 * Supports hex, base64, or raw input.
 */
function parseCiphertext(input: string, format: 'hex' | 'base64' | 'raw' = 'raw') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ciphertextWA: any;

  switch (format) {
    case 'hex': {
      const clean = input
        .replace(/\\x/gi, '')
        .replace(/0x/gi, '')
        .replace(/[\s,:;\-\r\n]+/g, '');
      if (!/^(?:[a-f\d]{2})+$/i.test(clean)) throw new Error('Invalid hexadecimal ciphertext');
      ciphertextWA = CryptoJS.enc.Hex.parse(clean);
      break;
    }
    case 'base64': {
      const clean = input.replace(/[\s\r\n]+/g, '');
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean) || clean.length % 4 === 1) throw new Error('Invalid Base64 ciphertext');
      ciphertextWA = CryptoJS.enc.Base64.parse(clean);
      break;
    }
    case 'raw':
    default: {
      // Try to auto-detect: if it looks like hex, parse as hex; otherwise base64
      const trimmed = input.trim();
      const hexClean = trimmed.replace(/[\s,:;\-\r\n]/g, '').replace(/0x/gi, '').replace(/\\x/gi, '');
      if (/^[0-9a-fA-F]+$/.test(hexClean) && hexClean.length % 2 === 0 && hexClean.length >= 2) {
        ciphertextWA = CryptoJS.enc.Hex.parse(hexClean);
      } else {
        // Assume base64
        const b64 = trimmed.replace(/[\s\r\n]+/g, '');
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64) || b64.length % 4 === 1) throw new Error('Invalid Base64 ciphertext');
        ciphertextWA = CryptoJS.enc.Base64.parse(b64);
      }
      break;
    }
  }

  return CryptoJS.lib.CipherParams.create({ ciphertext: ciphertextWA });
}

/**
 * Format encrypted output to the requested format.
 */
function formatOutput(encrypted: { ciphertext: { toString: (enc: object) => string }; toString: () => string }, format: 'hex' | 'base64' | 'raw' = 'hex'): string {
  switch (format) {
    case 'hex':
      return encrypted.ciphertext.toString(CryptoJS.enc.Hex);
    case 'base64':
      return encrypted.ciphertext.toString(CryptoJS.enc.Base64);
    case 'raw':
    default:
      return encrypted.toString(); // CryptoJS default (base64 OpenSSL format)
  }
}

// ─── AES ────────────────────────────────────────────────────────────────────

export class ModernCiphers {
  static aesEncrypt(
    plaintext: string,
    key: string,
    options: EncryptionOptions = {}
  ): string {
    try {
      const {
        mode = 'CBC', padding = 'Pkcs7', iv,
        keyFormat = 'utf8', ivFormat = 'hex',
        outputFormat = 'hex'
      } = options;

      const cryptoMode = getCryptoMode(mode);
      const cryptoPadding = getCryptoPadding(padding);
      const keyWA = parseKey(key, keyFormat);
      if (![16,24,32].includes(keyWA.sigBytes)) throw new Error('AES keys must contain 16, 24 or 32 bytes');

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config: any = {
        mode: cryptoMode,
        padding: cryptoPadding,
      };

      // ECB mode doesn't use IV
      if (mode.toUpperCase() !== 'ECB') {
        config.iv = iv ? parseIV(iv, ivFormat) : CryptoJS.lib.WordArray.random(16);
      }

      if (config.iv && config.iv.sigBytes !== 16) throw new Error('IV must contain 16 bytes');
      if (padding === 'NoPadding' && ['CBC','ECB'].includes(mode.toUpperCase()) && new TextEncoder().encode(plaintext).length % 16) throw new Error('No-padding input must contain complete blocks');
      const encrypted = CryptoJS.AES.encrypt(
        CryptoJS.enc.Utf8.parse(plaintext),
        keyWA,
        config
      );

      const output = formatOutput(encrypted, outputFormat);

      // If we generated a random IV, prepend it
      if (mode.toUpperCase() !== 'ECB' && !iv) {
        const ivHex = config.iv!.toString(CryptoJS.enc.Hex);
        return `${ivHex}:${output}`;
      }

      return output;
    } catch (error) {
      throw new Error(`AES encryption failed: ${(error as Error).message}`);
    }
  }

  static aesDecrypt(
    ciphertext: string,
    key: string,
    options: EncryptionOptions = {}
  ): string {
    try {
      const {
        mode = 'CBC', padding = 'Pkcs7', iv,
        keyFormat = 'utf8', ivFormat = 'hex',
        inputFormat = 'raw'
      } = options;

      const cryptoMode = getCryptoMode(mode);
      const cryptoPadding = getCryptoPadding(padding);
      const keyWA = parseKey(key, keyFormat);
      if (![16,24,32].includes(keyWA.sigBytes)) throw new Error('AES keys must contain 16, 24 or 32 bytes');

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config: any = {
        mode: cryptoMode,
        padding: cryptoPadding,
      };

      // Handle IV
      if (mode.toUpperCase() !== 'ECB') {
        if (iv) {
          config.iv = parseIV(iv, ivFormat);
        } else {
          // Legacy support: try iv:ciphertext format
          const parts = ciphertext.split(':');
          if (parts.length === 2) {
            config.iv = CryptoJS.enc.Hex.parse(parts[0]);
            ciphertext = parts[1];
          } else {
            // Default to zero IV if none provided
            throw new Error('An IV is required unless included as iv:ciphertext');
          }
        }
      }

      if (config.iv && config.iv.sigBytes !== 16) throw new Error('IV must contain 16 bytes');
      const cipherParams = parseCiphertext(ciphertext, inputFormat);
      if (['CBC','ECB'].includes(mode.toUpperCase()) && cipherParams.ciphertext.sigBytes % 16) throw new Error('Ciphertext must contain complete blocks');

      const decrypted = CryptoJS.AES.decrypt(cipherParams, keyWA, config);
      const result = decrypted.toString(CryptoJS.enc.Utf8);

      if (!result && decrypted.sigBytes > 0) {
        // Return hex if not valid UTF-8
        return decrypted.toString(CryptoJS.enc.Hex);
      }

      return result;
    } catch (error) {
      throw new Error(`AES decryption failed: ${(error as Error).message}`);
    }
  }

  // ─── DES ────────────────────────────────────────────────────────────────

  static desEncrypt(
    plaintext: string,
    key: string,
    options: EncryptionOptions = {}
  ): string {
    try {
      const {
        mode = 'CBC', padding = 'Pkcs7', iv,
        keyFormat = 'utf8', ivFormat = 'hex',
        outputFormat = 'hex'
      } = options;

      const cryptoMode = getCryptoMode(mode);
      const cryptoPadding = getCryptoPadding(padding);
      const keyWA = parseKey(key, keyFormat);
      if (keyWA.sigBytes !== 8) throw new Error('DES keys must contain 8 bytes');

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config: any = {
        mode: cryptoMode,
        padding: cryptoPadding,
      };

      if (mode.toUpperCase() !== 'ECB') {
        config.iv = iv ? parseIV(iv, ivFormat) : CryptoJS.lib.WordArray.random(8);
      }

      if (config.iv && config.iv.sigBytes !== 8) throw new Error('IV must contain 8 bytes');
      if (padding === 'NoPadding' && ['CBC','ECB'].includes(mode.toUpperCase()) && new TextEncoder().encode(plaintext).length % 8) throw new Error('No-padding input must contain complete blocks');
      const encrypted = CryptoJS.DES.encrypt(
        CryptoJS.enc.Utf8.parse(plaintext),
        keyWA,
        config
      );

      const output = formatOutput(encrypted, outputFormat);

      if (mode.toUpperCase() !== 'ECB' && !iv) {
        const ivHex = config.iv!.toString(CryptoJS.enc.Hex);
        return `${ivHex}:${output}`;
      }

      return output;
    } catch (error) {
      throw new Error(`DES encryption failed: ${(error as Error).message}`);
    }
  }

  static desDecrypt(
    ciphertext: string,
    key: string,
    options: EncryptionOptions = {}
  ): string {
    try {
      const {
        mode = 'CBC', padding = 'Pkcs7', iv,
        keyFormat = 'utf8', ivFormat = 'hex',
        inputFormat = 'raw'
      } = options;

      const cryptoMode = getCryptoMode(mode);
      const cryptoPadding = getCryptoPadding(padding);
      const keyWA = parseKey(key, keyFormat);
      if (keyWA.sigBytes !== 8) throw new Error('DES keys must contain 8 bytes');

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config: any = {
        mode: cryptoMode,
        padding: cryptoPadding,
      };

      if (mode.toUpperCase() !== 'ECB') {
        if (iv) {
          config.iv = parseIV(iv, ivFormat);
        } else {
          const parts = ciphertext.split(':');
          if (parts.length === 2) {
            config.iv = CryptoJS.enc.Hex.parse(parts[0]);
            ciphertext = parts[1];
          } else {
            throw new Error('An IV is required unless included as iv:ciphertext');
          }
        }
      }

      if (config.iv && config.iv.sigBytes !== 8) throw new Error('IV must contain 8 bytes');
      const cipherParams = parseCiphertext(ciphertext, inputFormat);
      if (['CBC','ECB'].includes(mode.toUpperCase()) && cipherParams.ciphertext.sigBytes % 8) throw new Error('Ciphertext must contain complete blocks');

      const decrypted = CryptoJS.DES.decrypt(cipherParams, keyWA, config);
      const result = decrypted.toString(CryptoJS.enc.Utf8);

      if (!result && decrypted.sigBytes > 0) {
        return decrypted.toString(CryptoJS.enc.Hex);
      }

      return result;
    } catch (error) {
      throw new Error(`DES decryption failed: ${(error as Error).message}`);
    }
  }

  // ─── Triple DES ─────────────────────────────────────────────────────────

  static tripleDesEncrypt(
    plaintext: string,
    key: string,
    options: EncryptionOptions = {}
  ): string {
    try {
      const {
        mode = 'CBC', iv,
        keyFormat = 'utf8', ivFormat = 'hex',
        outputFormat = 'hex'
      } = options;

      const cryptoMode = getCryptoMode(mode);
      const keyWA = parseKey(key, keyFormat);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config: any = {
        mode: cryptoMode,
        padding: CryptoJS.pad.Pkcs7,
      };

      if (mode.toUpperCase() !== 'ECB') {
        config.iv = iv ? parseIV(iv, ivFormat) : CryptoJS.lib.WordArray.random(8);
      }

      const encrypted = CryptoJS.TripleDES.encrypt(
        CryptoJS.enc.Utf8.parse(plaintext),
        keyWA,
        config
      );

      const output = formatOutput(encrypted, outputFormat);

      if (mode.toUpperCase() !== 'ECB' && !iv) {
        const ivHex = config.iv!.toString(CryptoJS.enc.Hex);
        return `${ivHex}:${output}`;
      }

      return output;
    } catch (error) {
      throw new Error(`3DES encryption failed: ${(error as Error).message}`);
    }
  }

  static tripleDesDecrypt(
    ciphertext: string,
    key: string,
    options: EncryptionOptions = {}
  ): string {
    try {
      const {
        mode = 'CBC', iv,
        keyFormat = 'utf8', ivFormat = 'hex',
        inputFormat = 'raw'
      } = options;

      const cryptoMode = getCryptoMode(mode);
      const keyWA = parseKey(key, keyFormat);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config: any = {
        mode: cryptoMode,
        padding: CryptoJS.pad.Pkcs7,
      };

      if (mode.toUpperCase() !== 'ECB') {
        if (iv) {
          config.iv = parseIV(iv, ivFormat);
        } else {
          const parts = ciphertext.split(':');
          if (parts.length === 2) {
            config.iv = CryptoJS.enc.Hex.parse(parts[0]);
            ciphertext = parts[1];
          } else {
            config.iv = CryptoJS.enc.Hex.parse('0000000000000000');
          }
        }
      }

      const cipherParams = parseCiphertext(ciphertext, inputFormat);

      const decrypted = CryptoJS.TripleDES.decrypt(cipherParams, keyWA, config);
      const result = decrypted.toString(CryptoJS.enc.Utf8);

      if (!result && decrypted.sigBytes > 0) {
        return decrypted.toString(CryptoJS.enc.Hex);
      }

      return result;
    } catch (error) {
      throw new Error(`3DES decryption failed: ${(error as Error).message}`);
    }
  }

  // ─── RC4 ────────────────────────────────────────────────────────────────

  static rc4Encrypt(plaintext: string, key: string): string {
    try {
      const encrypted = CryptoJS.RC4.encrypt(plaintext, key);
      return encrypted.toString();
    } catch (error) {
      throw new Error(`RC4 encryption failed: ${(error as Error).message}`);
    }
  }

  static rc4Decrypt(ciphertext: string, key: string): string {
    try {
      const decrypted = CryptoJS.RC4.decrypt(ciphertext, key);
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      throw new Error(`RC4 decryption failed: ${(error as Error).message}`);
    }
  }

  // ─── Rabbit ─────────────────────────────────────────────────────────────

  static rabbitEncrypt(plaintext: string, key: string): string {
    try {
      const keyHash = CryptoJS.SHA256(key);
      const encrypted = CryptoJS.Rabbit.encrypt(plaintext, keyHash);
      return encrypted.toString();
    } catch (error) {
      throw new Error(`Rabbit encryption failed: ${(error as Error).message}`);
    }
  }

  static rabbitDecrypt(ciphertext: string, key: string): string {
    try {
      const keyHash = CryptoJS.SHA256(key);
      const decrypted = CryptoJS.Rabbit.decrypt(ciphertext, keyHash);
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      throw new Error(`Rabbit decryption failed: ${(error as Error).message}`);
    }
  }

  // ─── Utilities ──────────────────────────────────────────────────────────

  static generateKey(length: number = 32): string {
    return CryptoJS.lib.WordArray.random(length).toString();
  }

  static generateIV(length: number = 16): string {
    return CryptoJS.lib.WordArray.random(length).toString();
  }

  static deriveKey(password: string, salt: string, iterations: number = 10000, keySize: number = 256): string {
    return CryptoJS.PBKDF2(password, salt, {
      keySize: keySize / 32,
      iterations: iterations
    }).toString();
  }
}
