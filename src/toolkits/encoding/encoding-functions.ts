export const BASE64_ALPHABETS = {
  standard: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=',
  urlSafe: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',  // hyphen before underscore, both at end after full alphabet
  filenameSafe: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-=',
  itoa64: './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz=',
  xml: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.',
  y64: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._-',
  z64: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/=',
  radix64: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/=',
  rot13: 'NOPQRSTUVWXYZABCDEFGHIJKLMnopqrstuvwxyzabcdefghijklm0123456789+/='
};

export const BASE64_ALPHABET_OPTIONS = [
  { label: 'Standard (RFC 4648): A-Za-z0-9+/=', value: BASE64_ALPHABETS.standard },
  { label: 'URL safe (RFC 4648 §5): A-Za-z0-9-_', value: BASE64_ALPHABETS.urlSafe },
  { label: 'Filename safe: A-Za-z0-9+-=', value: BASE64_ALPHABETS.filenameSafe },
  { label: 'itoa64: ./0-9A-Za-z=', value: BASE64_ALPHABETS.itoa64 },
  { label: 'XML: A-Za-z0-9_.', value: BASE64_ALPHABETS.xml },
  { label: 'y64: A-Za-z0-9._-', value: BASE64_ALPHABETS.y64 },
  { label: 'z64: 0-9a-zA-Z+/=', value: BASE64_ALPHABETS.z64 },
  { label: 'Radix-64 (RFC 4880): 0-9A-Za-z+/=', value: BASE64_ALPHABETS.radix64 },
  { label: 'ROT13: N-ZA-Mn-za-m0-9+/=', value: BASE64_ALPHABETS.rot13 }
];

// Utility functions
function strToArrayBuffer(str: string): ArrayBuffer {
  const buf = new ArrayBuffer(str.length);
  const bufView = new Uint8Array(buf);
  for (let i = 0; i < str.length; i++) {
    bufView[i] = str.charCodeAt(i);
  }
  return buf;
}

function byteArrayToUtf8(bytes: number[]): string {
  try {
    return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
  } catch {
    // Fallback for invalid UTF-8
    return bytes.map(byte => String.fromCharCode(byte)).join('');
  }
}

function expandAlphRange(alphabet: string): string {
  // Handle range notation like A-Z, a-z, 0-9
  // Only expand ranges between alphanumeric characters of the same class
  return alphabet.replace(/([A-Za-z0-9])-([A-Za-z0-9])/g, (match, start, end) => {
    const startCode = start.charCodeAt(0);
    const endCode = end.charCodeAt(0);
    // Only expand if start < end and both are in same character class
    const isUpperRange = /[A-Z]/.test(start) && /[A-Z]/.test(end);
    const isLowerRange = /[a-z]/.test(start) && /[a-z]/.test(end);
    const isDigitRange = /[0-9]/.test(start) && /[0-9]/.test(end);

    if (startCode > endCode || !(isUpperRange || isLowerRange || isDigitRange)) {
      return match; // Return original if not a valid same-class range
    }
    return Array.from({ length: endCode - startCode + 1 }, (_, i) =>
      String.fromCharCode(startCode + i)
    ).join('');
  });
}

export class EncodingFunctions {
  // Standard alphabets for common bases
  private static readonly BASE_ALPHABETS = {
    2: '01',
    8: '01234567',
    16: '0123456789ABCDEF',
    32: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
    36: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    58: '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz',
    62: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    64: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',
  };

  // Enhanced Base64 encoding with multiple alphabet support
  static base64EncodeAdvanced(input: string, alphabet: string = BASE64_ALPHABETS.standard): string {
    if (!input) return '';

    const data = new Uint8Array(strToArrayBuffer(input));
    const expandedAlphabet = expandAlphRange(alphabet);

    if (expandedAlphabet.length !== 64 && expandedAlphabet.length !== 65) {
      throw new Error(`Invalid Base64 alphabet length (${expandedAlphabet.length})`);
    }

    let output = '';
    let i = 0;

    while (i < data.length) {
      const chr1 = data[i++];
      const chr2 = data[i++];
      const chr3 = data[i++];

      const enc1 = chr1 >> 2;
      const enc2 = ((chr1 & 3) << 4) | (chr2 >> 4);
      const enc3 = ((chr2 & 15) << 2) | (chr3 >> 6);
      const enc4 = chr3 & 63;

      output += expandedAlphabet.charAt(enc1) + expandedAlphabet.charAt(enc2);

      if (isNaN(chr2)) {
        output += expandedAlphabet.charAt(64) + expandedAlphabet.charAt(64);
      } else if (isNaN(chr3)) {
        output += expandedAlphabet.charAt(enc3) + expandedAlphabet.charAt(64);
      } else {
        output += expandedAlphabet.charAt(enc3) + expandedAlphabet.charAt(enc4);
      }
    }

    return output;
  }

  // Enhanced Base64 decoding with multiple alphabet support
  static base64DecodeAdvanced(input: string, alphabet: string = BASE64_ALPHABETS.standard, removeNonAlphChars: boolean = true, strictMode: boolean = false): string {
    if (!input) return '';

    let expandedAlphabet: string;
    let data = input;

    try {
      expandedAlphabet = expandAlphRange(alphabet);

      if (expandedAlphabet.length !== 64 && expandedAlphabet.length !== 65) {
        throw new Error(`Invalid Base64 alphabet length (${expandedAlphabet.length}). Expected 64 or 65 characters.`);
      }

      // Remove non-alphabet characters
      if (removeNonAlphChars) {
        try {
          const regex = new RegExp(`[^${expandedAlphabet.replace(/[\[\]\\\-^$]/g, '\\$&')}]`, 'g');
          data = data.replace(regex, '');
        } catch (regexError) {
          throw new Error(`Failed to create regex for alphabet filtering: ${String(regexError)}`);
        }
      }

      if (strictMode) {
        // Check for incorrect lengths (even without padding)
        if (data.length % 4 === 1) {
          throw new Error(`Invalid Base64 input length (${data.length}). Cannot be 4n+1 characters.`);
        }

        if (expandedAlphabet.length === 65) { // Padding character included
          const pad = expandedAlphabet.charAt(64);
          const padPos = data.indexOf(pad);
          if (padPos >= 0) {
            if (padPos < data.length - 2 || data.charAt(data.length - 1) !== pad) {
              throw new Error(`Base64 padding character (${pad}) not used correctly. Padding must be at the end.`);
            }
            if (data.length % 4 !== 0) {
              throw new Error('Base64 not padded to a multiple of 4 characters.');
            }
          }
        }
      }
    } catch (error) {
      throw new Error(`Base64 decode failed: ${error instanceof Error ? error.message : String(error)}`);
    }

    const output: number[] = [];
    let i = 0;

    while (i < data.length) {
      const enc1 = expandedAlphabet.indexOf(data.charAt(i++) || '');
      const enc2 = expandedAlphabet.indexOf(data.charAt(i++) || '');
      const enc3 = expandedAlphabet.indexOf(data.charAt(i++) || '');
      const enc4 = expandedAlphabet.indexOf(data.charAt(i++) || '');

      if (strictMode && (enc1 < 0 || enc2 < 0 || enc3 < 0 || enc4 < 0)) {
        throw new Error('Base64 input contains non-alphabet characters');
      }

      const chr1 = (enc1 << 2) | (enc2 >> 4);
      const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
      const chr3 = ((enc3 & 3) << 6) | enc4;

      if (chr1 >= 0 && chr1 < 256) output.push(chr1);
      if (chr2 >= 0 && chr2 < 256 && enc3 !== 64) output.push(chr2);
      if (chr3 >= 0 && chr3 < 256 && enc4 !== 64) output.push(chr3);
    }

    return byteArrayToUtf8(output);
  }

  // Base64 encoding/decoding
  static base64Encode(input: string): string {
    try {
      if (!input) {
        throw new Error('Input cannot be empty');
      }
      // Use TextEncoder instead of deprecated unescape()
      const bytes = new TextEncoder().encode(input);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      return btoa(binary);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Input cannot be empty')) {
        throw error;
      }
      throw new Error('Invalid input for Base64 encoding: ' + (error as Error).message);
    }
  }

  static base64Decode(input: string): string {
    try {
      if (!input || typeof input !== 'string') {
        throw new Error('Input must be a non-empty string');
      }

      // Normalize: remove whitespace, convert URL-safe to standard, and auto-pad
      let clean = input.replace(/\s+/g, '');
      const isUrlSafe = /[-_]/.test(clean);
      if (isUrlSafe) clean = clean.replace(/-/g, '+').replace(/_/g, '/');
      // Auto-pad to multiple of 4 if needed (tolerant)
      if (clean.length % 4 !== 0) {
        clean = clean.padEnd(clean.length + (4 - (clean.length % 4)), '=');
      }

      // Validate base64 charset (after URL-safe normalization)
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) {
        throw new Error('Invalid Base64 format');
      }

      // Decode using atob -> binary string -> Uint8Array
      const binary = atob(clean);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      // Decode as UTF-8 without throwing on invalid sequences
      try {
        return new TextDecoder('utf-8').decode(bytes);
      } catch {
        // Fallback to naive binary-to-text to avoid URI errors
        let out = '';
        for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
        return out;
      }
    } catch (error) {
      if (error instanceof Error && (error.message.includes('Input must be') || error.message.includes('Invalid Base64'))) {
        throw error;
      }
      throw new Error('Invalid Base64 input: ' + (error as Error).message);
    }
  }

  // Helper for handling delimiters with potential prefixes
  private static joinWithDelimiter(parts: string[], delimiter: string): string {
    if (delimiter === '0x' || delimiter === '\\x' || delimiter === '%') {
      return delimiter + parts.join(delimiter);
    }
    return parts.join(delimiter);
  }

  private static splitWithDelimiter(input: string, delimiter: string): string[] {
    if (!delimiter) return [input];

    let cleanInput = input.trim();
    if ((delimiter === '0x' || delimiter === '\\x' || delimiter === '%') && cleanInput.startsWith(delimiter)) {
      cleanInput = cleanInput.substring(delimiter.length);
    }

    return cleanInput.split(delimiter).filter(s => s.length > 0);
  }

  // Hexadecimal
  static hexEncode(input: string, delimiter: string = ''): string {
    try {
      if (!input) {
        throw new Error('Input cannot be empty');
      }
      const parts = Array.from(new TextEncoder().encode(input))
        .map(byte => byte.toString(16).padStart(2, '0').toUpperCase());

      return this.joinWithDelimiter(parts, delimiter);
    } catch (error) {
      throw new Error('Hex encoding failed: ' + (error as Error).message);
    }
  }

  static hexDecode(input: string, delimiter: string = ''): string {
    try {
      if (!input || typeof input !== 'string') {
        throw new Error('Input must be a non-empty string');
      }

      let cleanInput = input;
      let hexParts: string[] = [];

      if (delimiter) {
        hexParts = this.splitWithDelimiter(input, delimiter);
      } else {
        // No delimiter: remove all whitespace and split by 2 chars
        cleanInput = input.replace(/\s/g, '');
        // Handle 0x prefix if present at start of whole string
        if (cleanInput.startsWith('0x')) cleanInput = cleanInput.substring(2);

        for (let i = 0; i < cleanInput.length; i += 2) {
          hexParts.push(cleanInput.substring(i, i + 2));
        }
      }

      const bytes = hexParts.map(hex => {
        // Clean individual parts if needed (e.g. remove 0x if it wasn't the delimiter)
        let cleanHex = hex.trim();
        if (cleanHex.startsWith('0x')) cleanHex = cleanHex.substring(2);

        const byte = parseInt(cleanHex, 16);
        if (isNaN(byte)) throw new Error(`Invalid hex sequence: ${hex}`);
        return byte;
      });

      return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
    } catch (error) {
      if (error instanceof Error && (error.message.includes('Input must be') || error.message.includes('Invalid hex'))) {
        throw error;
      }
      throw new Error('Hex decoding failed: ' + (error as Error).message);
    }
  }

  // Binary
  static binaryEncode(input: string, delimiter: string = ' '): string {
    const parts = Array.from(new TextEncoder().encode(input))
      .map(byte => byte.toString(2).padStart(8, '0'));
    return this.joinWithDelimiter(parts, delimiter);
  }

  static binaryDecode(input: string, delimiter: string = ' '): string {
    let parts: string[];

    // If delimiter is provided and exists in input, split by it
    if (delimiter && input.includes(delimiter)) {
      parts = this.splitWithDelimiter(input, delimiter);
    } else {
      // No delimiter or delimiter not found - split by 8 chars
      const clean = input.replace(/\s/g, '');
      parts = [];
      for (let i = 0; i < clean.length; i += 8) {
        parts.push(clean.substring(i, i + 8));
      }
    }

    const bytes = parts.map(group => {
      const cleanGroup = group.trim();
      if (!cleanGroup) return null;
      const byte = parseInt(cleanGroup, 2);
      if (isNaN(byte) || byte > 255) throw new Error(`Invalid binary: ${group}`);
      return byte;
    }).filter((b): b is number => b !== null);

    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // URL encoding
  static urlEncode(input: string, encodeAll: boolean = false): string {
    if (encodeAll) {
      // Encode every character as %XX
      return Array.from(new TextEncoder().encode(input))
        .map(byte => '%' + byte.toString(16).toUpperCase().padStart(2, '0'))
        .join('');
    }
    return encodeURIComponent(input);
  }

  static urlDecode(input: string): string {
    try {
      return decodeURIComponent(input);
    } catch {
      throw new Error('Invalid URL encoding');
    }
  }

  // HTML entities
  static htmlEncode(input: string): string {
    const entityMap: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;',
    };

    return input.replace(/[&<>"'/]/g, (s) => entityMap[s]);
  }

  static htmlDecode(input: string): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<!doctype html><body>${input}`, 'text/html');
    return doc.body.textContent || '';
  }

  // ASCII/Unicode conversions
  static asciiToText(input: string, delimiter: string = ' '): string {
    const numbers = this.splitWithDelimiter(input, delimiter);
    return numbers.map(num => String.fromCharCode(parseInt(num.trim()))).join('');
  }

  static textToAscii(input: string, delimiter: string = ' '): string {
    const parts = Array.from(input).map(char => char.charCodeAt(0).toString());
    return this.joinWithDelimiter(parts, delimiter);
  }

  static unicodeToText(input: string): string {
    // Handle both \uXXXX and U+XXXX formats
    return input.replace(/(?:\\u([0-9a-fA-F]{4})|U\+([0-9a-fA-F]+))/g,
      (match, p1, p2) => {
        const code = parseInt(p1 || p2, 16);
        return String.fromCharCode(code);
      }
    );
  }

  static textToUnicode(input: string): string {
    return Array.from(input)
      .map(char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`)
      .join('');
  }

  // Base-n encoding with full support for bases 2-64
  static baseNEncode(input: string, base: number, customAlphabet?: string): string {
    if (base < 2 || base > 64) {
      throw new Error('Base must be between 2 and 64');
    }

    const alphabet = customAlphabet || this.BASE_ALPHABETS[base as keyof typeof this.BASE_ALPHABETS]
      || this.generateAlphabet(base);

    if (alphabet.length < base) {
      throw new Error(`Alphabet too short for base ${base}`);
    }

    const bytes = new TextEncoder().encode(input);
    let result = '';

    // Convert bytes to big integer
    let num = BigInt(0);
    for (const byte of bytes) {
      num = (num << BigInt(8)) + BigInt(byte);
    }

    // Convert to target base
    if (num === BigInt(0)) return alphabet[0];

    const baseBig = BigInt(base);
    while (num > BigInt(0)) {
      result = alphabet[Number(num % baseBig)] + result;
      num = num / baseBig;
    }

    return result;
  }

  static baseNDecode(input: string, base: number, customAlphabet?: string): string {
    if (base < 2 || base > 64) {
      throw new Error('Base must be between 2 and 64');
    }

    const alphabet = customAlphabet || this.BASE_ALPHABETS[base as keyof typeof this.BASE_ALPHABETS]
      || this.generateAlphabet(base);

    // Convert from target base to big integer
    let num = BigInt(0);
    const baseBig = BigInt(base);

    for (const char of input) {
      const index = alphabet.indexOf(char);
      if (index === -1) {
        throw new Error(`Invalid character '${char}' for base ${base}`);
      }
      num = num * baseBig + BigInt(index);
    }

    // Convert big integer to bytes
    const bytes: number[] = [];
    while (num > BigInt(0)) {
      bytes.unshift(Number(num & BigInt(0xFF)));
      num = num >> BigInt(8);
    }

    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  private static generateAlphabet(base: number): string {
    const digits = '0123456789';
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const symbols = '+/';

    let alphabet = digits;
    if (base > 10) alphabet += upper.slice(0, base - 10);
    if (base > 36) alphabet += lower.slice(0, base - 36);
    if (base > 62) alphabet += symbols.slice(0, base - 62);

    return alphabet;
  }

  // Base32 (RFC 4648)
  static base32Encode(input: string): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const bytes = new TextEncoder().encode(input);
    let result = '';
    let buffer = 0;
    let bitsLeft = 0;

    for (const byte of bytes) {
      buffer = (buffer << 8) | byte;
      bitsLeft += 8;

      while (bitsLeft >= 5) {
        result += alphabet[(buffer >> (bitsLeft - 5)) & 31];
        bitsLeft -= 5;
      }
    }

    if (bitsLeft > 0) {
      result += alphabet[(buffer << (5 - bitsLeft)) & 31];
    }

    // Add padding
    while (result.length % 8 !== 0) {
      result += '=';
    }

    return result;
  }

  static base32Decode(input: string): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const cleanInput = input.replace(/=/g, '');
    let buffer = 0;
    let bitsLeft = 0;
    const bytes: number[] = [];

    for (const char of cleanInput) {
      const index = alphabet.indexOf(char.toUpperCase());
      if (index === -1) {
        throw new Error(`Invalid Base32 character: ${char}`);
      }

      buffer = (buffer << 5) | index;
      bitsLeft += 5;

      if (bitsLeft >= 8) {
        bytes.push((buffer >> (bitsLeft - 8)) & 255);
        bitsLeft -= 8;
      }
    }

    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // Base85 (ASCII85)
  static base85Encode(input: string): string {
    const bytes = new TextEncoder().encode(input);
    let result = '';

    for (let i = 0; i < bytes.length; i += 4) {
      let chunk = bytes.slice(i, i + 4);

      // Pad with zeros if needed
      while (chunk.length < 4) {
        chunk = new Uint8Array([...chunk, 0]);
      }

      // Convert 4 bytes to 32-bit number
      const num = (chunk[0] << 24) | (chunk[1] << 16) | (chunk[2] << 8) | chunk[3];

      // Convert to base 85
      const chars: string[] = [];
      let n = num;
      for (let j = 0; j < 5; j++) {
        chars.unshift(String.fromCharCode(33 + (n % 85)));
        n = Math.floor(n / 85);
      }

      result += chars.join('');
    }

    return result;
  }

  static base85Decode(input: string): string {
    const bytes: number[] = [];

    for (let i = 0; i < input.length; i += 5) {
      const chunk = input.slice(i, i + 5);
      let num = 0;

      for (let j = 0; j < chunk.length; j++) {
        num = num * 85 + (chunk.charCodeAt(j) - 33);
      }

      // Convert 32-bit number to 4 bytes
      bytes.push((num >>> 24) & 255);
      bytes.push((num >>> 16) & 255);
      bytes.push((num >>> 8) & 255);
      bytes.push(num & 255);
    }

    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // Quoted-Printable
  static quotedPrintableEncode(input: string): string {
    return input.replace(/[^\x20-\x7E]/g, (char) => {
      const code = char.charCodeAt(0);
      return '=' + code.toString(16).toUpperCase().padStart(2, '0');
    });
  }

  static quotedPrintableDecode(input: string): string {
    return input.replace(/=([0-9A-Fa-f]{2})/g, (match, hex) => {
      return String.fromCharCode(parseInt(hex, 16));
    });
  }

  // UUEncoding
  static uuencode(input: string, filename: string = 'file.txt'): string {
    const bytes = new TextEncoder().encode(input);
    let result = `begin 644 ${filename}\n`;

    for (let i = 0; i < bytes.length; i += 45) {
      const chunk = bytes.slice(i, i + 45);
      const lengthChar = String.fromCharCode(32 + chunk.length);
      result += lengthChar;

      for (let j = 0; j < chunk.length; j += 3) {
        let group = chunk.slice(j, j + 3);

        // Ensure group has 3 elements
        while (group.length < 3) {
          const newGroup = new Uint8Array(3);
          newGroup.set(group);
          newGroup.fill(0, group.length);
          group = newGroup;
        }

        const num = (group[0] << 16) | (group[1] << 8) | group[2];

        for (let k = 0; k < 4; k++) {
          const sixBits = (num >>> (18 - k * 6)) & 63;
          result += String.fromCharCode(32 + sixBits);
        }
      }
      result += '\n';
    }

    result += '`\nend\n';
    return result;
  }

  static uudecode(input: string): string {
    const lines = input.split('\n');
    const bytes: number[] = [];

    let decoding = false;
    for (const line of lines) {
      if (line.startsWith('begin ')) {
        decoding = true;
        continue;
      }
      if (line.startsWith('end') || line === '`') {
        break;
      }
      if (!decoding || line.length === 0) {
        continue;
      }

      const length = line.charCodeAt(0) - 32;
      if (length <= 0 || length > 45) {
        continue;
      }

      let pos = 1;
      let bytesRead = 0;

      while (bytesRead < length && pos < line.length) {
        if (pos + 3 >= line.length) break;

        const a = (line.charCodeAt(pos) - 32) & 63;
        const b = (line.charCodeAt(pos + 1) - 32) & 63;
        const c = (line.charCodeAt(pos + 2) - 32) & 63;
        const d = (line.charCodeAt(pos + 3) - 32) & 63;

        const num = (a << 18) | (b << 12) | (c << 6) | d;

        if (bytesRead < length) bytes.push((num >>> 16) & 255);
        if (bytesRead + 1 < length) bytes.push((num >>> 8) & 255);
        if (bytesRead + 2 < length) bytes.push(num & 255);

        pos += 4;
        bytesRead += 3;
      }
    }

    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // Base58 encoding (Bitcoin/IPFS style)
  static base58Encode(input: string): string {
    const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    const bytes = new TextEncoder().encode(input);

    // Convert to big integer
    let num = BigInt(0);
    for (const byte of bytes) {
      num = (num * BigInt(256)) + BigInt(byte);
    }

    // Convert to base58
    let result = '';
    while (num > 0) {
      const remainder = num % BigInt(58);
      result = alphabet[Number(remainder)] + result;
      num = num / BigInt(58);
    }

    // Add leading zeros as '1's
    for (const byte of bytes) {
      if (byte === 0) {
        result = '1' + result;
      } else {
        break;
      }
    }

    return result || '1';
  }

  static base58Decode(input: string): string {
    const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

    // Convert from base58 to big integer
    let num = BigInt(0);
    for (const char of input) {
      const index = alphabet.indexOf(char);
      if (index === -1) {
        throw new Error(`Invalid Base58 character: ${char}`);
      }
      num = num * BigInt(58) + BigInt(index);
    }

    // Convert to bytes
    const bytes: number[] = [];
    while (num > 0) {
      bytes.unshift(Number(num & BigInt(0xFF)));
      num = num / BigInt(256);
    }

    // Add leading zeros
    for (const char of input) {
      if (char === '1') {
        bytes.unshift(0);
      } else {
        break;
      }
    }

    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // Base62 encoding
  static base62Encode(input: string): string {
    const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    const bytes = new TextEncoder().encode(input);

    let num = BigInt(0);
    for (const byte of bytes) {
      num = (num << BigInt(8)) + BigInt(byte);
    }

    if (num === BigInt(0)) return alphabet[0];

    let result = '';
    while (num > 0) {
      result = alphabet[Number(num % BigInt(62))] + result;
      num = num / BigInt(62);
    }

    return result;
  }

  static base62Decode(input: string): string {
    const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

    let num = BigInt(0);
    for (const char of input) {
      const index = alphabet.indexOf(char);
      if (index === -1) {
        throw new Error(`Invalid Base62 character: ${char}`);
      }
      num = num * BigInt(62) + BigInt(index);
    }

    const bytes: number[] = [];
    while (num > 0) {
      bytes.unshift(Number(num & BigInt(0xFF)));
      num = num >> BigInt(8);
    }
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // ROT47 encoding
  static rot47(input: string): string {
    return input.replace(/[\x21-\x7E]/g, (char) => {
      const code = char.charCodeAt(0);
      return String.fromCharCode(33 + ((code + 14) % 94));
    });
  }

  // Decimal encoding (text to decimal byte values)
  static decimalEncode(input: string, delimiter: string = ' '): string {
    const parts = Array.from(new TextEncoder().encode(input))
      .map(byte => byte.toString(10));
    return this.joinWithDelimiter(parts, delimiter);
  }

  // Decimal decoding (decimal byte values to text)
  static decimalDecode(input: string, delimiter: string = ' '): string {
    try {
      const decimalValues = this.splitWithDelimiter(input, delimiter);

      const bytes = decimalValues.map(val => {
        const num = parseInt(val.trim(), 10);
        if (isNaN(num) || num < 0 || num > 255) {
          throw new Error(`Invalid decimal byte value: ${val}`);
        }
        return num;
      });

      return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
    } catch (error) {
      throw new Error(`Decimal decode failed: ${(error as Error).message}`);
    }
  }

  // Octal encoding
  static octalEncode(input: string, delimiter: string = ' '): string {
    const parts = Array.from(new TextEncoder().encode(input))
      .map(byte => byte.toString(8).padStart(3, '0'));
    return this.joinWithDelimiter(parts, delimiter);
  }

  // Octal decoding
  static octalDecode(input: string, delimiter: string = ' '): string {
    try {
      const octalValues = this.splitWithDelimiter(input, delimiter);

      const bytes = octalValues.map(val => {
        const num = parseInt(val.trim(), 8);
        if (isNaN(num) || num < 0 || num > 255) {
          throw new Error(`Invalid octal byte value: ${val}`);
        }
        return num;
      });

      return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
    } catch (error) {
      throw new Error(`Octal decode failed: ${(error as Error).message}`);
    }
  }

  // From/To Charcode operations
  static toCharcode(input: string, delimiter: string = ' '): string {
    return Array.from(input)
      .map(char => char.charCodeAt(0).toString())
      .join(delimiter);
  }

  static fromCharcode(input: string): string {
    const codes = input.split(/[\s,]+/).filter(code => code.trim().length > 0);
    return codes.map(code => {
      const num = parseInt(code.trim(), 10);
      if (isNaN(num) || num < 0 || num > 1114111) {
        throw new Error(`Invalid character code: ${code}`);
      }
      return String.fromCharCode(num);
    }).join('');
  }

  // Decimal operations
  static toDecimal(input: string, delimiter: string = ' '): string {
    return Array.from(new TextEncoder().encode(input))
      .map(byte => byte.toString(10))
      .join(delimiter);
  }

  static fromDecimal(input: string): string {
    const numbers = input.split(/[\s,]+/).filter(num => num.trim().length > 0);
    const bytes = numbers.map(num => {
      const byte = parseInt(num.trim(), 10);
      if (isNaN(byte) || byte < 0 || byte > 255) {
        throw new Error(`Invalid decimal byte: ${num}`);
      }
      return byte;
    });
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // Octal operations
  static toOctal(input: string, delimiter: string = ' '): string {
    return Array.from(new TextEncoder().encode(input))
      .map(byte => byte.toString(8))
      .join(delimiter);
  }

  static fromOctal(input: string): string {
    const numbers = input.split(/[\s,]+/).filter(num => num.trim().length > 0);
    const bytes = numbers.map(num => {
      const byte = parseInt(num.trim(), 8);
      if (isNaN(byte) || byte < 0 || byte > 255) {
        throw new Error(`Invalid octal byte: ${num}`);
      }
      return byte;
    });
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // Float operations
  static toFloat(input: string, format: 'ieee754' | 'decimal' = 'ieee754'): string {
    const bytes = new TextEncoder().encode(input);
    const result: string[] = [];

    if (format === 'ieee754') {
      // Convert each 4-byte group to IEEE 754 float
      for (let i = 0; i < bytes.length; i += 4) {
        const chunk = new Uint8Array(4);
        for (let j = 0; j < 4; j++) {
          chunk[j] = bytes[i + j] || 0;
        }
        const view = new DataView(chunk.buffer);
        const float = view.getFloat32(0, false); // Big-endian
        result.push(float.toString());
      }
    } else {
      // Convert each byte to decimal float
      result.push(...Array.from(bytes).map(byte => (byte / 255).toFixed(6)));
    }

    return result.join(' ');
  }

  static fromFloat(input: string, format: 'ieee754' | 'decimal' = 'ieee754'): string {
    const floats = input.split(/[\s,]+/).filter(f => f.trim().length > 0);

    if (format === 'ieee754') {
      const bytes: number[] = [];
      for (const floatStr of floats) {
        const float = parseFloat(floatStr.trim());
        if (isNaN(float)) {
          throw new Error(`Invalid float: ${floatStr}`);
        }
        const buffer = new ArrayBuffer(4);
        const view = new DataView(buffer);
        view.setFloat32(0, float, false); // Big-endian
        const byteArray = new Uint8Array(buffer);
        bytes.push(...byteArray);
      }
      return new TextDecoder().decode(new Uint8Array(bytes));
    } else {
      const bytes = floats.map(floatStr => {
        const float = parseFloat(floatStr.trim());
        if (isNaN(float) || float < 0 || float > 1) {
          throw new Error(`Invalid decimal float (must be 0-1): ${floatStr}`);
        }
        return Math.round(float * 255);
      });
      return new TextDecoder().decode(new Uint8Array(bytes));
    }
  }

  // Hexdump operations
  static toHexdump(input: string, width: number = 16, upperCase: boolean = true): string {
    const bytes = new TextEncoder().encode(input);
    const lines: string[] = [];

    for (let i = 0; i < bytes.length; i += width) {
      const chunk = bytes.slice(i, i + width);
      const offset = i.toString(16).padStart(8, '0');

      // Hex representation
      const hex = Array.from(chunk)
        .map(byte => {
          const h = byte.toString(16).padStart(2, '0');
          return upperCase ? h.toUpperCase() : h;
        })
        .join(' ');

      // ASCII representation
      const ascii = Array.from(chunk)
        .map(byte => (byte >= 32 && byte <= 126) ? String.fromCharCode(byte) : '.')
        .join('');

      // Pad hex to maintain alignment
      const paddedHex = hex.padEnd(width * 3 - 1, ' ');

      lines.push(`${offset}  ${paddedHex}  |${ascii}|`);
    }

    return lines.join('\n');
  }

  static fromHexdump(input: string): string {
    const lines = input.split('\n').filter(line => line.trim().length > 0);
    const bytes: number[] = [];

    for (const line of lines) {
      // Extract hex part (skip offset and ASCII)
      const match = line.match(/^[0-9a-fA-F]{8}\s+([0-9a-fA-F\s]+)\s+\|/);
      if (match) {
        const hexPart = match[1].replace(/\s+/g, '');
        for (let i = 0; i < hexPart.length; i += 2) {
          const hex = hexPart.substring(i, i + 2);
          if (hex.length === 2) {
            bytes.push(parseInt(hex, 16));
          }
        }
      }
    }

    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  // Swap endianness
  static swapEndianness(input: string, wordSize: number = 4): string {
    const bytes = new TextEncoder().encode(input);
    const result: number[] = [];

    for (let i = 0; i < bytes.length; i += wordSize) {
      const word = bytes.slice(i, i + wordSize);
      // Reverse the word
      for (let j = word.length - 1; j >= 0; j--) {
        result.push(word[j]);
      }
    }

    return new TextDecoder().decode(new Uint8Array(result));
  }

  // Microsoft Script Decoder (basic implementation)
  static microsoftScriptDecode(input: string): string {
    // Basic implementation - in a real scenario this would be more complex
    // Use [\s\S] instead of the 's' (dotAll) flag to support older targets
    const decoded = input.replace(/#@~\^[\s\S]{8}==([\s\S]+)==\^#~@/, (match, encoded) => {
      // This is a simplified version - real MSScript decoding is more complex
      return atob(encoded.replace(/[^A-Za-z0-9+/=]/g, ''));
    });
    return decoded;
  }

  // Punycode operations
  static toPunycode(input: string): string {
    try {
      // Basic punycode encoding for domain names
      return input.split('.').map(part => {
        if (/[^a-zA-Z0-9-]/.test(part)) {
          return 'xn--' + this.punycodeEncode(part);
        }
        return part;
      }).join('.');
    } catch {
      throw new Error('Punycode encoding failed');
    }
  }

  static fromPunycode(input: string): string {
    try {
      return input.split('.').map(part => {
        if (part.startsWith('xn--')) {
          return this.punycodeDecode(part.substring(4));
        }
        return part;
      }).join('.');
    } catch {
      throw new Error('Punycode decoding failed');
    }
  }

  private static punycodeEncode(input: string): string {
    // Simplified punycode encoding
    const encoded = encodeURIComponent(input)
      .replace(/%([0-9A-F]{2})/g, (match, hex) => {
        return String.fromCharCode(parseInt(hex, 16));
      });
    return btoa(encoded).replace(/[+/=]/g, (char) => {
      const map: { [key: string]: string } = { '+': '-', '/': '_', '=': '' };
      return map[char] || char;
    });
  }

  private static punycodeDecode(input: string): string {
    // Simplified punycode decoding
    const padded = input.replace(/[-_]/g, (char) => {
      const map: { [key: string]: string } = { '-': '+', '_': '/' };
      return map[char] || char;
    });
    const decoded = atob(padded);
    return Array.from(decoded)
      .map(char => '%' + char.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
      .split('%')
      .filter(hex => hex.length > 0)
      .map(hex => String.fromCharCode(parseInt(hex, 16)))
      .join('');
  }

  // Get supported bases
  static getSupportedBases(): number[] {
    const bases = [];
    for (let i = 2; i <= 64; i++) {
      bases.push(i);
    }
    return bases;
  }

  // BCD (Binary-Coded Decimal) operations
  static toBCD(input: string): string {
    const digits = input.replace(/[^0-9]/g, '');
    const result: string[] = [];

    for (const digit of digits) {
      const bcd = parseInt(digit, 10).toString(2).padStart(4, '0');
      result.push(bcd);
    }

    return result.join(' ');
  }

  static fromBCD(input: string): string {
    const bcdGroups = input.split(/\s+/).filter(group => group.length > 0);
    const result: string[] = [];

    for (const group of bcdGroups) {
      if (group.length !== 4 || !/^[01]+$/.test(group)) {
        throw new Error(`Invalid BCD group: ${group}`);
      }
      const decimal = parseInt(group, 2);
      if (decimal > 9) {
        throw new Error(`Invalid BCD value: ${group} (${decimal})`);
      }
      result.push(decimal.toString());
    }

    return result.join('');
  }

  // Braille operations
  static toBraille(input: string): string {
    const brailleMap: { [key: string]: string } = {
      'a': '⠁', 'b': '⠃', 'c': '⠉', 'd': '⠙', 'e': '⠑', 'f': '⠋', 'g': '⠛', 'h': '⠓',
      'i': '⠊', 'j': '⠚', 'k': '⠅', 'l': '⠇', 'm': '⠍', 'n': '⠝', 'o': '⠕', 'p': '⠏',
      'q': '⠟', 'r': '⠗', 's': '⠎', 't': '⠞', 'u': '⠥', 'v': '⠧', 'w': '⠺', 'x': '⠭',
      'y': '⠽', 'z': '⠵', ' ': '⠀', '1': '⠼⠁', '2': '⠼⠃', '3': '⠼⠉', '4': '⠼⠙',
      '5': '⠼⠑', '6': '⠼⠋', '7': '⠼⠛', '8': '⠼⠓', '9': '⠼⠊', '0': '⠼⠚'
    };

    return Array.from(input.toLowerCase())
      .map(char => brailleMap[char] || char)
      .join('');
  }

  static fromBraille(input: string): string {
    const reverseBrailleMap: { [key: string]: string } = {
      '⠁': 'a', '⠃': 'b', '⠉': 'c', '⠙': 'd', '⠑': 'e', '⠋': 'f', '⠛': 'g', '⠓': 'h',
      '⠊': 'i', '⠚': 'j', '⠅': 'k', '⠇': 'l', '⠍': 'm', '⠝': 'n', '⠕': 'o', '⠏': 'p',
      '⠟': 'q', '⠗': 'r', '⠎': 's', '⠞': 't', '⠥': 'u', '⠧': 'v', '⠺': 'w', '⠭': 'x',
      '⠽': 'y', '⠵': 'z', '⠀': ' ', '⠼⠁': '1', '⠼⠃': '2', '⠼⠉': '3', '⠼⠙': '4',
      '⠼⠑': '5', '⠼⠋': '6', '⠼⠛': '7', '⠼⠓': '8', '⠼⠊': '9', '⠼⠚': '0'
    };

    // Handle number prefix
    const result = input.replace(/⠼(.)/g, (match) => {
      return reverseBrailleMap[match] || match;
    });

    return Array.from(result)
      .map(char => reverseBrailleMap[char] || char)
      .join('');
  }
}

// Export utility functions
export function stringToBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

export function bytesToString(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

export function isValidBase64(str: string): boolean {
  try {
    return btoa(atob(str)) === str;
  } catch {
    return false;
  }
}

export function isValidHex(str: string): boolean {
  return /^[0-9A-Fa-f]*$/.test(str.replace(/\s/g, '')) && str.replace(/\s/g, '').length % 2 === 0;
}

export function isValidUrl(str: string): boolean {
  if (!str || typeof str !== 'string') {
    return false;
  }

  // Check for common URL protocols
  if (!str.match(/^(https?|ftp|file):\/\//i)) {
    return false;
  }

  try {
    const url = new URL(str);
    // Ensure hostname exists and has at least one dot
    return Boolean(url.hostname && url.hostname.includes('.'));
  } catch {
    return false;
  }
}