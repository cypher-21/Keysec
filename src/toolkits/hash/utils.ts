import CryptoJS from 'crypto-js';
import { sha3_256, sha3_512, shake128, shake256 } from '@noble/hashes/sha3.js';
import { bytesToHex } from '@noble/hashes/utils.js';

export class HashFunctions {
  static md5(input: string): string {
    return CryptoJS.MD5(input).toString();
  }

  static sha1(input: string): string {
    return CryptoJS.SHA1(input).toString();
  }

  static sha256(input: string): string {
    return CryptoJS.SHA256(input).toString();
  }

  static sha224(input: string): string {
    return CryptoJS.SHA224(input).toString();
  }

  static sha512(input: string): string {
    return CryptoJS.SHA512(input).toString();
  }

  static sha384(input: string): string {
    return CryptoJS.SHA384(input).toString();
  }

  static sha3(input: string, bits: 256 | 512 = 512): string {
    return bytesToHex((bits === 256 ? sha3_256 : sha3_512)(new TextEncoder().encode(input)));
  }

  static ripemd160(input: string): string {
    return CryptoJS.RIPEMD160(input).toString();
  }

  /**
   * Adler-32 checksum (pure JS implementation)
   */
  static adler32(input: string): string {
    const MOD_ADLER = 65521;
    let a = 1;
    let b = 0;

    for (const byte of new TextEncoder().encode(input)) {
      a = (a + byte) % MOD_ADLER;
      b = (b + a) % MOD_ADLER;
    }

    const result = ((b << 16) | a) >>> 0;
    return result.toString(16).padStart(8, '0');
  }

  /**
   * CRC16 checksum (CCITT polynomial)
   */
  static crc16(input: string): string {
    let crc = 0xFFFF;
    const polynomial = 0x1021;

    for (const byte of new TextEncoder().encode(input)) {
      crc ^= byte << 8;
      for (let j = 0; j < 8; j++) {
        if (crc & 0x8000) {
          crc = (crc << 1) ^ polynomial;
        } else {
          crc <<= 1;
        }
      }
    }

    return (crc & 0xFFFF).toString(16).padStart(4, '0');
  }

  // --- Advanced hashes via hash-wasm (dynamic import to avoid SSR issues) ---
  private static async hw() {
    return await import('hash-wasm');
  }

  static async md4(input: string | Uint8Array): Promise<string> {
    const { md4 } = await this.hw();
    return await md4(input);
  }

  static async sm3(input: string): Promise<string> {
    const { sm3 } = await this.hw();
    return await sm3(input);
  }

  static async keccak256(input: string): Promise<string> {
    const { keccak } = await this.hw();
    return await keccak(input, 256);
  }

  static async shake128(input: string, outBits: number = 256): Promise<string> {
    if (!Number.isInteger(outBits) || outBits < 8 || outBits > 65536 || outBits % 8) throw new Error('Output length must be a multiple of 8 bits between 8 and 65536');
    return bytesToHex(shake128(new TextEncoder().encode(input), { dkLen: outBits / 8 }));
  }

  static async shake256(input: string, outBits: number = 512): Promise<string> {
    if (!Number.isInteger(outBits) || outBits < 8 || outBits > 65536 || outBits % 8) throw new Error('Output length must be a multiple of 8 bits between 8 and 65536');
    return bytesToHex(shake256(new TextEncoder().encode(input), { dkLen: outBits / 8 }));
  }

  // BLAKE3 - fast, secure, modern hash
  static async blake3(input: string, outputBits: number = 256): Promise<string> {
    if (!Number.isInteger(outputBits) || outputBits % 8 || outputBits < 32 || outputBits > 512) throw new Error('Choose a multiple of 8 bits between 32 and 512');
    const { blake3 } = await this.hw();
    return await blake3(input, outputBits);
  }

  // Whirlpool - 512-bit hash, AES-based
  static async whirlpool(input: string): Promise<string> {
    const { whirlpool } = await this.hw();
    return await whirlpool(input);
  }

  // xxHash - extremely fast non-cryptographic hash
  static async xxhash32(input: string, seed: number = 0): Promise<string> {
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error('Seed must be an unsigned 32-bit integer');
    const { xxhash32 } = await this.hw();
    return await xxhash32(input, seed);
  }

  static async xxhash64(input: string, seed: bigint = BigInt(0)): Promise<string> {
    const { xxhash64 } = await this.hw();
    return await xxhash64(input, Number(seed & 0xffffffffn), Number((seed >> 32n) & 0xffffffffn));
  }

  static async xxhash128(input: string, seed: bigint = BigInt(0)): Promise<string> {
    const { xxhash128 } = await this.hw();
    return await xxhash128(input, Number(seed & 0xffffffffn), Number((seed >> 32n) & 0xffffffffn));
  }

  // HMAC variations
  static hmacMd5(input: string, key: string): string {
    return CryptoJS.HmacMD5(input, key).toString();
  }

  static hmacSha1(input: string, key: string): string {
    return CryptoJS.HmacSHA1(input, key).toString();
  }

  static hmacSha256(input: string, key: string): string {
    return CryptoJS.HmacSHA256(input, key).toString();
  }

  static hmacSha512(input: string, key: string): string {
    return CryptoJS.HmacSHA512(input, key).toString();
  }

  /** Generic HMAC over any supported algorithm; key as UTF-8 text or raw hex bytes. */
  static hmac(input: string, key: string, algorithm: string, keyFormat: 'utf8' | 'hex' = 'utf8'): string {
    let keyWA: ReturnType<typeof CryptoJS.enc.Hex.parse> | string = key;
    if (keyFormat === 'hex') {
      const clean = key.replace(/[\s,:;\-\r\n]+/g, '').replace(/0x/gi, '');
      if (!/^(?:[a-f\d]{2})+$/i.test(clean)) throw new Error('HMAC hex key must contain complete hexadecimal bytes');
      keyWA = CryptoJS.enc.Hex.parse(clean);
    }
    switch (algorithm) {
      case 'SHA-1': return CryptoJS.HmacSHA1(input, keyWA).toString();
      case 'SHA-224': {
        const fn = (CryptoJS as unknown as { HmacSHA224?: (m: string, k: ReturnType<typeof CryptoJS.enc.Hex.parse> | string) => { toString(): string } }).HmacSHA224;
        if (!fn) throw new Error('SHA-224 HMAC is not available in this build');
        return fn(input, keyWA).toString();
      }
      case 'SHA-256': return CryptoJS.HmacSHA256(input, keyWA).toString();
      case 'SHA-384': return CryptoJS.HmacSHA384(input, keyWA).toString();
      case 'SHA-512': return CryptoJS.HmacSHA512(input, keyWA).toString();
      case 'MD5': return CryptoJS.HmacMD5(input, keyWA).toString();
      default: throw new Error(`Unsupported HMAC algorithm: ${algorithm}`);
    }
  }

  // PBKDF2
  static pbkdf2(
    password: string,
    salt: string,
    iterations: number = 1000,
    keySize: number = 256
  ): string {
    return CryptoJS.PBKDF2(password, salt, {
      keySize: keySize / 32,
      iterations: iterations,
    }).toString();
  }

  // BLAKE2 via hash-wasm
  static async blake2b(input: string): Promise<string> {
    const { blake2b } = await this.hw();
    return await blake2b(input);
  }

  static async blake2s(input: string): Promise<string> {
    const { blake2s } = await this.hw();
    return await blake2s(input);
  }

  // Hash a file (for browser environment)
  static async hashFile(file: File, algorithm: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const arrayBuffer = event.target?.result as ArrayBuffer;
        const wordArray = CryptoJS.lib.WordArray.create(arrayBuffer);

        let hash: string;
        switch (algorithm.toLowerCase()) {
          case 'md5':
            hash = CryptoJS.MD5(wordArray).toString();
            break;
          case 'sha1':
            hash = CryptoJS.SHA1(wordArray).toString();
            break;
          case 'sha256':
            hash = CryptoJS.SHA256(wordArray).toString();
            break;
          case 'sha512':
            hash = CryptoJS.SHA512(wordArray).toString();
            break;
          default:
            reject(new Error(`Unsupported algorithm: ${algorithm}`));
            return;
        }
        resolve(hash);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(file);
    });
  }

  // Verify hash against input
  static verifyHash(input: string, hash: string, algorithm: string): boolean {
    let computedHash: string;

    switch (algorithm.toLowerCase()) {
      case 'md5':
        computedHash = this.md5(input);
        break;
      case 'sha1':
        computedHash = this.sha1(input);
        break;
      case 'sha256':
        computedHash = this.sha256(input);
        break;
      case 'sha512':
        computedHash = this.sha512(input);
        break;
      default:
        return false;
    }

    return computedHash.toLowerCase() === hash.toLowerCase();
  }
}
