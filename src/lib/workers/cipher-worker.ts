 
// Cipher worker: offloads heavy cipher operations
import { ModernCiphers } from '@/lib/crypto/modern-ciphers';

export type CipherWorkerRequest = {
  id: string;
  op:
    | 'aes-encrypt'
    | 'aes-decrypt'
    | 'des-encrypt'
    | 'des-decrypt'
    | 'rc4-encrypt'
    | 'rc4-decrypt';
  payload: { text: string; key: string; mode?: string };
};

export type CipherWorkerResponse = {
  id: string;
  success: boolean;
  output?: string;
  error?: string;
};

self.onmessage = async (e: MessageEvent<CipherWorkerRequest>) => {
  const { id, op, payload } = e.data;
  try {
    let output = '';
    switch (op) {
      case 'aes-encrypt':
        output = ModernCiphers.aesEncrypt(payload.text, payload.key, { mode: payload.mode });
        break;
      case 'aes-decrypt':
        output = ModernCiphers.aesDecrypt(payload.text, payload.key, { mode: payload.mode });
        break;
      case 'des-encrypt':
        output = ModernCiphers.desEncrypt(payload.text, payload.key);
        break;
      case 'des-decrypt':
        output = ModernCiphers.desDecrypt(payload.text, payload.key);
        break;
      case 'rc4-encrypt':
        output = ModernCiphers.rc4Encrypt(payload.text, payload.key);
        break;
      case 'rc4-decrypt':
        output = ModernCiphers.rc4Decrypt(payload.text, payload.key);
        break;
      default:
        throw new Error(`Unknown op: ${op}`);
    }
    const res: CipherWorkerResponse = { id, success: true, output };
    (self as unknown as { postMessage: (msg: unknown) => void }).postMessage(res);
  } catch (err) {
    const res: CipherWorkerResponse = { id, success: false, error: (err as Error).message };
    (self as unknown as { postMessage: (msg: unknown) => void }).postMessage(res);
  }
};
