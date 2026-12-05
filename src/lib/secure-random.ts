/** Security-sensitive randomness must never degrade to Math.random. */
export function randomBytes(length: number): Uint8Array {
  if (!Number.isSafeInteger(length) || length < 0 || length > 65536) throw new Error('Invalid random byte length');
  if (!globalThis.crypto?.getRandomValues) throw new Error('Secure randomness is unavailable. Use a secure browser context.');
  return crypto.getRandomValues(new Uint8Array(length));
}

export function randomString(length: number, alphabet: string): string {
  if (!Number.isSafeInteger(length) || length < 0 || length > 65536 || alphabet.length < 2 || alphabet.length > 256 || new Set(alphabet).size !== alphabet.length) {
    throw new Error('Invalid random string parameters');
  }
  const cutoff = 256 - (256 % alphabet.length);
  let result = '';
  while (result.length < length) {
    for (const byte of randomBytes(Math.min(1024, (length - result.length) * 2))) {
      if (byte < cutoff) result += alphabet[byte % alphabet.length];
      if (result.length === length) break;
    }
  }
  return result;
}
