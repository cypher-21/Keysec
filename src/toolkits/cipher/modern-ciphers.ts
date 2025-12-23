import CryptoJS from 'crypto-js';

export interface EncryptionOptions {
  mode?: string;
  padding?: string;
  iv?: string;
  keySize?: number;
}

export class ModernCiphers {
  // AES Encryption
  static aesEncrypt(
    plaintext: string, 
    key: string, 
    options: EncryptionOptions = {}
  ): string {
    try {
      const { mode = 'CBC', padding = 'Pkcs7', iv } = options;
      
      let cryptoMode;
      switch (mode.toUpperCase()) {
        case 'CBC':
          cryptoMode = CryptoJS.mode.CBC;
          break;
        case 'ECB':
          cryptoMode = CryptoJS.mode.ECB;
          break;
        case 'CFB':
          cryptoMode = CryptoJS.mode.CFB;
          break;
        case 'OFB':
          cryptoMode = CryptoJS.mode.OFB;
          break;
        case 'CTR':
          cryptoMode = CryptoJS.mode.CTR;
          break;
        default:
          cryptoMode = CryptoJS.mode.CBC;
      }
      
      let cryptoPadding;
      switch (padding) {
        case 'Pkcs7':
          cryptoPadding = CryptoJS.pad.Pkcs7;
          break;
        case 'NoPadding':
          cryptoPadding = CryptoJS.pad.NoPadding;
          break;
        default:
          cryptoPadding = CryptoJS.pad.Pkcs7;
      }
      
      const keyHash = CryptoJS.SHA256(key);
      const ivVector = iv ? CryptoJS.enc.Hex.parse(iv) : CryptoJS.lib.WordArray.random(16);
      
      const encrypted = CryptoJS.AES.encrypt(plaintext, keyHash, {
        mode: cryptoMode,
        padding: cryptoPadding,
        iv: ivVector
      });
      
      return ivVector.toString() + ':' + encrypted.toString();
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
      const { mode = 'CBC', padding = 'Pkcs7' } = options;
      
      const parts = ciphertext.split(':');
      if (parts.length !== 2) {
        throw new Error('Invalid ciphertext format');
      }
      
      const iv = CryptoJS.enc.Hex.parse(parts[0]);
      const encrypted = parts[1];
      
      let cryptoMode;
      switch (mode.toUpperCase()) {
        case 'CBC':
          cryptoMode = CryptoJS.mode.CBC;
          break;
        case 'ECB':
          cryptoMode = CryptoJS.mode.ECB;
          break;
        case 'CFB':
          cryptoMode = CryptoJS.mode.CFB;
          break;
        case 'OFB':
          cryptoMode = CryptoJS.mode.OFB;
          break;
        case 'CTR':
          cryptoMode = CryptoJS.mode.CTR;
          break;
        default:
          cryptoMode = CryptoJS.mode.CBC;
      }
      
      let cryptoPadding;
      switch (padding) {
        case 'Pkcs7':
          cryptoPadding = CryptoJS.pad.Pkcs7;
          break;
        case 'NoPadding':
          cryptoPadding = CryptoJS.pad.NoPadding;
          break;
        default:
          cryptoPadding = CryptoJS.pad.Pkcs7;
      }
      
      const keyHash = CryptoJS.SHA256(key);
      
      const decrypted = CryptoJS.AES.decrypt(encrypted, keyHash, {
        mode: cryptoMode,
        padding: cryptoPadding,
        iv: iv
      });
      
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      throw new Error(`AES decryption failed: ${(error as Error).message}`);
    }
  }
  
  // DES Encryption
  static desEncrypt(
    plaintext: string, 
    key: string, 
    options: EncryptionOptions = {}
  ): string {
    try {
      const { mode = 'CBC', padding = 'Pkcs7', iv } = options;
      
      let cryptoMode;
      switch (mode.toUpperCase()) {
        case 'CBC':
          cryptoMode = CryptoJS.mode.CBC;
          break;
        case 'ECB':
          cryptoMode = CryptoJS.mode.ECB;
          break;
        default:
          cryptoMode = CryptoJS.mode.CBC;
      }
      
      let cryptoPadding;
      switch (padding) {
        case 'Pkcs7':
          cryptoPadding = CryptoJS.pad.Pkcs7;
          break;
        case 'NoPadding':
          cryptoPadding = CryptoJS.pad.NoPadding;
          break;
        default:
          cryptoPadding = CryptoJS.pad.Pkcs7;
      }
      
      const keyHash = CryptoJS.MD5(key).toString().substring(0, 16);
      const desKey = CryptoJS.enc.Hex.parse(keyHash);
      const ivVector = iv ? CryptoJS.enc.Hex.parse(iv) : CryptoJS.lib.WordArray.random(8);
      
      const encrypted = CryptoJS.DES.encrypt(plaintext, desKey, {
        mode: cryptoMode,
        padding: cryptoPadding,
        iv: ivVector
      });
      
      return ivVector.toString() + ':' + encrypted.toString();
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
      const { mode = 'CBC', padding = 'Pkcs7' } = options;
      
      const parts = ciphertext.split(':');
      if (parts.length !== 2) {
        throw new Error('Invalid ciphertext format');
      }
      
      const iv = CryptoJS.enc.Hex.parse(parts[0]);
      const encrypted = parts[1];
      
      let cryptoMode;
      switch (mode.toUpperCase()) {
        case 'CBC':
          cryptoMode = CryptoJS.mode.CBC;
          break;
        case 'ECB':
          cryptoMode = CryptoJS.mode.ECB;
          break;
        default:
          cryptoMode = CryptoJS.mode.CBC;
      }
      
      let cryptoPadding;
      switch (padding) {
        case 'Pkcs7':
          cryptoPadding = CryptoJS.pad.Pkcs7;
          break;
        case 'NoPadding':
          cryptoPadding = CryptoJS.pad.NoPadding;
          break;
        default:
          cryptoPadding = CryptoJS.pad.Pkcs7;
      }
      
      const keyHash = CryptoJS.MD5(key).toString().substring(0, 16);
      const desKey = CryptoJS.enc.Hex.parse(keyHash);
      
      const decrypted = CryptoJS.DES.decrypt(encrypted, desKey, {
        mode: cryptoMode,
        padding: cryptoPadding,
        iv: iv
      });
      
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      throw new Error(`DES decryption failed: ${(error as Error).message}`);
    }
  }
  
  // Triple DES (3DES) Encryption
  static tripleDesEncrypt(
    plaintext: string, 
    key: string, 
    options: EncryptionOptions = {}
  ): string {
    try {
      const { mode = 'CBC', iv } = options;
      
      let cryptoMode;
      switch (mode.toUpperCase()) {
        case 'CBC':
          cryptoMode = CryptoJS.mode.CBC;
          break;
        case 'ECB':
          cryptoMode = CryptoJS.mode.ECB;
          break;
        default:
          cryptoMode = CryptoJS.mode.CBC;
      }
      
      const keyHash = CryptoJS.SHA256(key).toString().substring(0, 48);
      const tripleDesKey = CryptoJS.enc.Hex.parse(keyHash);
      const ivVector = iv ? CryptoJS.enc.Hex.parse(iv) : CryptoJS.lib.WordArray.random(8);
      
      const encrypted = CryptoJS.TripleDES.encrypt(plaintext, tripleDesKey, {
        mode: cryptoMode,
        padding: CryptoJS.pad.Pkcs7,
        iv: ivVector
      });
      
      return ivVector.toString() + ':' + encrypted.toString();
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
      const { mode = 'CBC' } = options;
      
      const parts = ciphertext.split(':');
      if (parts.length !== 2) {
        throw new Error('Invalid ciphertext format');
      }
      
      const iv = CryptoJS.enc.Hex.parse(parts[0]);
      const encrypted = parts[1];
      
      let cryptoMode;
      switch (mode.toUpperCase()) {
        case 'CBC':
          cryptoMode = CryptoJS.mode.CBC;
          break;
        case 'ECB':
          cryptoMode = CryptoJS.mode.ECB;
          break;
        default:
          cryptoMode = CryptoJS.mode.CBC;
      }
      
      const keyHash = CryptoJS.SHA256(key).toString().substring(0, 48);
      const tripleDesKey = CryptoJS.enc.Hex.parse(keyHash);
      
      const decrypted = CryptoJS.TripleDES.decrypt(encrypted, tripleDesKey, {
        mode: cryptoMode,
        padding: CryptoJS.pad.Pkcs7,
        iv: iv
      });
      
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      throw new Error(`3DES decryption failed: ${(error as Error).message}`);
    }
  }
  
  // RC4 Stream Cipher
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
  
  // Rabbit Stream Cipher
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
  
  // Generate random key
  static generateKey(length: number = 32): string {
    return CryptoJS.lib.WordArray.random(length).toString();
  }
  
  // Generate random IV
  static generateIV(length: number = 16): string {
    return CryptoJS.lib.WordArray.random(length).toString();
  }
  
  // Key derivation function
  static deriveKey(password: string, salt: string, iterations: number = 10000, keySize: number = 256): string {
    return CryptoJS.PBKDF2(password, salt, {
      keySize: keySize / 32,
      iterations: iterations
    }).toString();
  }
}
