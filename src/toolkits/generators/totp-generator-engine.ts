/** TOTP generator (RFC 6238 / RFC 4226 HOTP with dynamic truncation). */

export interface TOTPOptions {
  secret?: string;
  algorithm?: 'SHA-1' | 'SHA-256' | 'SHA-512';
  digits?: 6 | 8;
  period?: number;
  issuer?: string;
  account?: string;
}

export interface TOTPGeneratorData {
  currentCode: string;
  formattedCode: string;
  secret: string;
  options: {
    algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512';
    digits: number;
    period: number;
  };
  timing: { currentStep: number };
  otpauthUri: string;
  secondsRemaining: number;
}

export interface TOTPGeneratorResult {
  output: string;
  data: TOTPGeneratorData;
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function decodeBase32(str: string): Uint8Array {
  const cleanStr = str.toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
  const padding = str.trim().match(/=+$/)?.[0].length ?? 0;
  if (![0, 2, 4, 5, 7].includes(cleanStr.length % 8) || (padding && padding !== (8 - cleanStr.length % 8) % 8)) {
    throw new Error('Invalid Base32 secret length or padding');
  }
  if (cleanStr.length === 0) {
    throw new Error('Base32 secret key cannot be empty');
  }

  let bits = '';
  for (let i = 0; i < cleanStr.length; i++) {
    const val = BASE32_ALPHABET.indexOf(cleanStr[i]);
    if (val === -1) {
      throw new Error(`Invalid Base32 character encountered: '${cleanStr[i]}'`);
    }
    bits += val.toString(2).padStart(5, '0');
  }

  const byteLength = Math.floor(bits.length / 8);
  if (bits.slice(byteLength * 8).includes('1')) throw new Error('Nonzero Base32 padding bits');
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = parseInt(bits.slice(i * 8, (i + 1) * 8), 2);
  }
  return bytes;
}

export function generateRandomBase32Secret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let bits = '';
  for (let i = 0; i < bytes.length; i++) {
    bits += bytes[i].toString(2).padStart(8, '0');
  }
  let result = '';
  for (let i = 0; i < bits.length; i += 5) {
    result += BASE32_ALPHABET[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  }
  return result;
}

function counterToBytes(counter: number): Uint8Array {
  const buf = new Uint8Array(8);
  let temp = counter;
  for (let i = 7; i >= 0; i--) {
    buf[i] = temp & 0xff;
    temp = Math.floor(temp / 256);
  }
  return buf;
}

async function computeHOTP(keyBytes: Uint8Array, counter: number, digits: number, hashAlgo: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes as unknown as BufferSource,
    { name: 'HMAC', hash: hashAlgo },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, counterToBytes(counter) as unknown as BufferSource);
  const hmac = new Uint8Array(signature);
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (binary % Math.pow(10, digits)).toString().padStart(digits, '0');
}

function formatOtpCode(code: string): string {
  if (code.length === 6) return `${code.slice(0, 3)} ${code.slice(3)}`;
  if (code.length === 8) return `${code.slice(0, 4)} ${code.slice(4)}`;
  return code;
}

export async function generateTOTPWithAnalysis(rawOptions: TOTPOptions): Promise<TOTPGeneratorResult> {
  let secret = (rawOptions.secret || '').trim();
  if (!secret) {
    secret = generateRandomBase32Secret(20);
  }

  const algorithm = rawOptions.algorithm || 'SHA-1';
  const digits = Number(rawOptions.digits) === 8 ? 8 : 6;
  const period = Math.max(15, Math.min(60, Math.round(Number(rawOptions.period) || 30)));
  const issuer = (rawOptions.issuer || 'Keyora').trim();
  const account = (rawOptions.account || 'user@example.com').trim();

  const keyBytes = decodeBase32(secret);
  const hashAlgo = algorithm === 'SHA-256' ? 'SHA-256' : algorithm === 'SHA-512' ? 'SHA-512' : 'SHA-1';

  const now = Math.floor(Date.now() / 1000);
  const currentStep = Math.floor(now / period);
  const secondsRemaining = period - (now % period);
  const currentCode = await computeHOTP(keyBytes, currentStep, digits, hashAlgo);

  const cleanSecret = secret.toUpperCase().replace(/[\s=-]/g, '');
  const data: TOTPGeneratorData = {
    currentCode,
    formattedCode: formatOtpCode(currentCode),
    secret: cleanSecret,
    options: { algorithm, digits, period },
    timing: { currentStep },
    otpauthUri: `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${cleanSecret}&issuer=${encodeURIComponent(issuer)}&algorithm=${algorithm.replace('-', '')}&digits=${digits}&period=${period}`,
    secondsRemaining,
  };

  return { output: currentCode, data };
}
