import { chacha20poly1305 } from '@noble/ciphers/chacha.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

const encoder = new TextEncoder();
const iterations = 600000;
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name:'PBKDF2', hash:'SHA-256', salt, iterations }, key, 256));
}
export async function encryptChaCha(text: string, key: string): Promise<string> {
  if (!key) throw new Error('A key or password is required');
  const rawKey = /^[a-f\d]{64}$/i.test(key);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const keyBytes = rawKey ? hexToBytes(key) : await derive(key, salt);
  const ciphertext = chacha20poly1305(keyBytes, nonce).encrypt(encoder.encode(text));
  return JSON.stringify({ version:1, algorithm:'ChaCha20-Poly1305', encoding:'hex', nonce:bytesToHex(nonce), ciphertext:bytesToHex(ciphertext), kdf:rawKey ? { name:'raw-key' } : { name:'PBKDF2-SHA256', iterations, salt:bytesToHex(salt) } }, null, 2);
}
export async function decryptChaCha(serialized: string, key: string): Promise<string> {
  let record;
  try { record = JSON.parse(serialized); } catch { throw new Error('Paste the complete ChaCha20-Poly1305 JSON output. Legacy AES fallback output is not this format.'); }
  if (!record || record.version !== 1 || record.algorithm !== 'ChaCha20-Poly1305' || record.encoding !== 'hex' || !/^[a-f\d]{24}$/i.test(record.nonce) || typeof record.ciphertext !== 'string' || !/^(?:[a-f\d]{2}){16,}$/i.test(record.ciphertext)) throw new Error('Invalid ChaCha20-Poly1305 record');
  let keyBytes;
  if(record.kdf?.name === 'raw-key') {
    if(!/^[a-f\d]{64}$/i.test(key)) throw new Error('This record requires its original 32-byte hexadecimal key');
    keyBytes=hexToBytes(key);
  } else if(record.kdf?.name === 'PBKDF2-SHA256' && record.kdf.iterations === iterations && /^[a-f\d]{32}$/i.test(record.kdf.salt)) {
    keyBytes=await derive(key, new Uint8Array(hexToBytes(record.kdf.salt)));
  } else throw new Error('Unsupported or invalid key derivation parameters');
  try { return new TextDecoder('utf-8',{fatal:true}).decode(chacha20poly1305(keyBytes,hexToBytes(record.nonce)).decrypt(hexToBytes(record.ciphertext))); }
  catch { throw new Error('Authentication failed: wrong key or modified ciphertext'); }
}
