/**
 * TOTP 2FA Authenticator Engine & Token Inspector
 * Fully compliant with RFC 6238 (TOTP) and RFC 4226 (HOTP).
 * Strictly ZERO emojis.
 */

export interface TOTPOptions {
  secret?: string;
  algorithm?: 'SHA-1' | 'SHA-256' | 'SHA-512';
  digits?: 6 | 8;
  period?: number;
  issuer?: string;
  account?: string;
}

export interface ClockDriftWindow {
  label: string;
  stepOffset: number;
  counter: number;
  code: string;
  validFrom: string;
  validUntil: string;
}

export interface TOTPGeneratorData {
  currentCode: string;
  formattedCode: string;
  secret: string;
  secretBits: number;
  options: {
    algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512';
    digits: number;
    period: number;
    issuer: string;
    account: string;
  };
  timing: {
    epochSeconds: number;
    currentStep: number;
    secondsElapsed: number;
    secondsRemaining: number;
    percentElapsed: number;
    percentRemaining: number;
  };
  driftWindows: ClockDriftWindow[];
  otpauthUri: string;
  snippets: {
    typescript: string;
    python: string;
    go: string;
  };
}

export interface TOTPGeneratorResult {
  output: string;
  data: TOTPGeneratorData;
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Decode Base32 string to Uint8Array
 */
export function decodeBase32(str: string): Uint8Array {
  const cleanStr = str.toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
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
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = parseInt(bits.slice(i * 8, (i + 1) * 8), 2);
  }
  return bytes;
}

/**
 * Generate a random Base32 secret key (160 bits = 20 bytes = 32 chars)
 */
export function generateRandomBase32Secret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let bits = '';
  for (let i = 0; i < bytes.length; i++) {
    bits += bytes[i].toString(2).padStart(8, '0');
  }
  let result = '';
  for (let i = 0; i < bits.length; i += 5) {
    const chunk = bits.slice(i, i + 5).padEnd(5, '0');
    result += BASE32_ALPHABET[parseInt(chunk, 2)];
  }
  return result;
}

/**
 * Convert counter integer to 8-byte big-endian buffer
 */
function counterToBytes(counter: number): Uint8Array {
  const buf = new Uint8Array(8);
  let temp = counter;
  for (let i = 7; i >= 0; i--) {
    buf[i] = temp & 0xff;
    temp = Math.floor(temp / 256);
  }
  return buf;
}

/**
 * Compute HMAC-based HOTP code for a given counter
 */
async function computeHOTP(keyBytes: Uint8Array, counter: number, digits: number, hashAlgo: string): Promise<string> {
  const counterBytes = counterToBytes(counter);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes as unknown as BufferSource,
    { name: 'HMAC', hash: hashAlgo },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, counterBytes as unknown as BufferSource);
  const hmac = new Uint8Array(signature);

  // Dynamic truncation (RFC 4226 Section 5.4)
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return (binary % Math.pow(10, digits)).toString().padStart(digits, '0');
}

/**
 * Format OTP code with space in middle for easy readability
 */
function formatOtpCode(code: string): string {
  if (code.length === 6) {
    return `${code.slice(0, 3)} ${code.slice(3)}`;
  }
  if (code.length === 8) {
    return `${code.slice(0, 4)} ${code.slice(4)}`;
  }
  return code;
}

/**
 * Main engine execution for TOTP Generator
 */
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
  const secretBits = keyBytes.length * 8;

  // Web Crypto hash name
  const hashAlgo = algorithm === 'SHA-256' ? 'SHA-256' : algorithm === 'SHA-512' ? 'SHA-512' : 'SHA-1';

  const now = Math.floor(Date.now() / 1000);
  const currentStep = Math.floor(now / period);
  const secondsElapsed = now % period;
  const secondsRemaining = period - secondsElapsed;
  const percentElapsed = Math.round((secondsElapsed / period) * 100);
  const percentRemaining = 100 - percentElapsed;

  // Generate tokens for T-1, T, and T+1
  const [prevCode, currentCode, nextCode] = await Promise.all([
    computeHOTP(keyBytes, currentStep - 1, digits, hashAlgo),
    computeHOTP(keyBytes, currentStep, digits, hashAlgo),
    computeHOTP(keyBytes, currentStep + 1, digits, hashAlgo),
  ]);

  const formatWindowTime = (step: number) => {
    const start = new Date(step * period * 1000).toISOString().slice(11, 19);
    const end = new Date((step + 1) * period * 1000).toISOString().slice(11, 19);
    return { start, end };
  };

  const driftWindows: ClockDriftWindow[] = [
    {
      label: 'Previous Window (T-1)',
      stepOffset: -1,
      counter: currentStep - 1,
      code: prevCode,
      validFrom: formatWindowTime(currentStep - 1).start,
      validUntil: formatWindowTime(currentStep - 1).end,
    },
    {
      label: 'Current Window (T)',
      stepOffset: 0,
      counter: currentStep,
      code: currentCode,
      validFrom: formatWindowTime(currentStep).start,
      validUntil: formatWindowTime(currentStep).end,
    },
    {
      label: 'Next Window (T+1)',
      stepOffset: 1,
      counter: currentStep + 1,
      code: nextCode,
      validFrom: formatWindowTime(currentStep + 1).start,
      validUntil: formatWindowTime(currentStep + 1).end,
    },
  ];

  // Build standard otpauth URI
  const cleanSecret = secret.toUpperCase().replace(/[\s-]/g, '');
  const otpauthUri = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${cleanSecret}&issuer=${encodeURIComponent(issuer)}&algorithm=${algorithm}&digits=${digits}&period=${period}`;

  // Code integration snippets
  const snippets = {
    typescript: `// Verification in TypeScript using 'otplib'
import { authenticator } from 'otplib';

authenticator.options = {
  step: ${period},
  digits: ${digits},
  algorithm: '${algorithm.toLowerCase()}',
};

const isValid = authenticator.check('${currentCode}', '${cleanSecret}');
console.log('Token is valid:', isValid);`,
    python: `# Verification in Python using 'pyotp'
import pyotp

totp = pyotp.TOTP(
    '${cleanSecret}',
    digits=${digits},
    interval=${period}
)
is_valid = totp.verify('${currentCode}')
print('Token is valid:', is_valid)`,
    go: `// Verification in Go using 'github.com/pquerna/otp/totp'
package main

import (
\t"fmt"
\t"github.com/pquerna/otp/totp"
)

func main() {
\tvalid := totp.Validate("${currentCode}", "${cleanSecret}")
\tfmt.Println("Token is valid:", valid)
}`,
  };

  const data: TOTPGeneratorData = {
    currentCode,
    formattedCode: formatOtpCode(currentCode),
    secret: cleanSecret,
    secretBits,
    options: {
      algorithm,
      digits,
      period,
      issuer,
      account,
    },
    timing: {
      epochSeconds: now,
      currentStep,
      secondsElapsed,
      secondsRemaining,
      percentElapsed,
      percentRemaining,
    },
    driftWindows,
    otpauthUri,
    snippets,
  };

  // Generate plain-text output with dynamic \n\n dividers (STRICTLY ZERO EMOJIS)
  const sections: string[] = [];

  sections.push(
    `CURRENT TOTP CODE\n` +
    `  ${formatOtpCode(currentCode)}  (${secondsRemaining}s remaining in current cycle)`
  );

  sections.push(
    `TOKEN METRICS & SPECIFICATIONS\n` +
    `  Digits:             ${digits} digits\n` +
    `  Period (Interval):  ${period} seconds\n` +
    `  Algorithm:          HMAC-${algorithm}\n` +
    `  Time Counter (T):   ${currentStep}\n` +
    `  Secret Key:         ${cleanSecret} (${secretBits} bits)\n` +
    `  Issuer / Account:   ${issuer} (${account})`
  );

  const windowLines = driftWindows
    .map(w => `  ${(w.label + ':').padEnd(26)} ${formatOtpCode(w.code)} [Valid: ${w.validFrom} - ${w.validUntil} UTC]`)
    .join('\n');
  sections.push(`CLOCK SKEW & DRIFT MATRIX\n${windowLines}`);

  sections.push(`AUTHENTICATOR KEY URI\n  ${otpauthUri}`);

  const output = sections.join('\n\n');

  return {
    output,
    data,
  };
}
