/** Password generator: CSPRNG with unbiased rejection sampling, guaranteed character-set inclusion. */

export interface PasswordGeneratorOptions {
  length?: number;
  count?: number;
  lowercase?: boolean;
  uppercase?: boolean;
  numbers?: boolean;
  symbols?: boolean;
  excludeAmbiguous?: boolean;
}

export interface PasswordGeneratorData {
  passwords: string[];
  totalCount: number;
}

export interface PasswordGeneratorResult {
  output: string;
  data: PasswordGeneratorData;
}

const CHARSETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  lowercaseNoAmbiguous: 'abcdefghjkmnpqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  uppercaseNoAmbiguous: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  numbers: '0123456789',
  numbersNoAmbiguous: '23456789',
  symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?',
  symbolsNoAmbiguous: '!@#$%^&*-_+=?',
};

function getSecureRandomInt(max: number): number {
  if (max <= 1) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  let val: number;
  do {
    crypto.getRandomValues(buffer);
    val = buffer[0];
  } while (val >= limit);
  return val % max;
}

function generateSingleString(length: number, enabledPools: string[], combinedPool: string): string {
  const chars: string[] = [];
  for (const pool of enabledPools) {
    if (chars.length < length) {
      chars.push(pool[getSecureRandomInt(pool.length)]);
    }
  }
  while (chars.length < length) {
    chars.push(combinedPool[getSecureRandomInt(combinedPool.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function generatePasswordWithAnalysis(rawOptions: PasswordGeneratorOptions): PasswordGeneratorResult {
  const length = Math.max(4, Math.min(128, Math.round(Number(rawOptions.length) || 16)));
  const count = Math.max(1, Math.min(50, Math.round(Number(rawOptions.count) || 1)));
  const lowercase = rawOptions.lowercase !== false;
  const uppercase = rawOptions.uppercase !== false;
  const numbers = rawOptions.numbers !== false;
  const symbols = rawOptions.symbols !== false;
  const excludeAmbiguous = rawOptions.excludeAmbiguous === true;

  const enabledPools: string[] = [];
  if (lowercase) enabledPools.push(excludeAmbiguous ? CHARSETS.lowercaseNoAmbiguous : CHARSETS.lowercase);
  if (uppercase) enabledPools.push(excludeAmbiguous ? CHARSETS.uppercaseNoAmbiguous : CHARSETS.uppercase);
  if (numbers) enabledPools.push(excludeAmbiguous ? CHARSETS.numbersNoAmbiguous : CHARSETS.numbers);
  if (symbols) enabledPools.push(excludeAmbiguous ? CHARSETS.symbolsNoAmbiguous : CHARSETS.symbols);
  if (enabledPools.length === 0) {
    throw new Error('At least one character type (lowercase, uppercase, numbers, or symbols) must be selected');
  }

  const combinedPool = enabledPools.join('');
  const passwords = Array.from({ length: count }, () => generateSingleString(length, enabledPools, combinedPool));
  return { output: passwords.join('\n'), data: { passwords, totalCount: count } };
}
