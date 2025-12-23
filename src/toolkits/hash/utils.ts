import CryptoJS from 'crypto-js';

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

  static sha3(input: string): string {
    return CryptoJS.SHA3(input).toString();
  }

  static ripemd160(input: string): string {
    return CryptoJS.RIPEMD160(input).toString();
  }

  // --- Advanced hashes via hash-wasm (dynamic import to avoid SSR issues) ---
  private static async hw() {
    return await import('hash-wasm');
  }

  static async md4(input: string): Promise<string> {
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
    const { shake128 } = await this.hw();
    return await shake128(input, outBits);
  }

  static async shake256(input: string, outBits: number = 512): Promise<string> {
    const { shake256 } = await this.hw();
    return await shake256(input, outBits);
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
