/**
 * Encoding Toolkit - Utility functions
 * Morse Code, Base36, Base58Check, Brainfuck, and Unicode normalization
 * 
 * Migrated from lib/encoding-utils.ts
 */

import { sha256 } from 'hash-wasm';

// ==================== MORSE CODE ====================

const MORSE_CODE_MAP: Record<string, string> = {
    'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.',
    'G': '--.', 'H': '....', 'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..',
    'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.',
    'S': '...', 'T': '-', 'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
    'Y': '-.--', 'Z': '--..', '0': '-----', '1': '.----', '2': '..---',
    '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...',
    '8': '---..', '9': '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..',
    "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
    '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.',
    '-': '-....-', '_': '..--.-', '"': '.-..-.', '$': '...-..-', '@': '.--.-.',
    ' ': '/'
};

const MORSE_DECODE_MAP: Record<string, string> = Object.fromEntries(
    Object.entries(MORSE_CODE_MAP).map(([k, v]) => [v, k])
);

/**
 * Encode text to Morse code
 * @param text - Text to encode
 * @param letterDelimiter - Delimiter between letters (default: space)
 * @param wordDelimiter - Delimiter between words (default: " / ")
 */
export function morseEncode(text: string, letterDelimiter: string = ' ', wordDelimiter: string = ' / '): string {
    if (!text) return '';

    const words = text.toUpperCase().split(' ');
    const encodedWords = words.map(word =>
        word.split('')
            .map(char => MORSE_CODE_MAP[char] || char)
            .join(letterDelimiter)
    );
    return encodedWords.join(wordDelimiter);
}

/**
 * Decode Morse code to text
 * @param morse - Morse code to decode
 * @param letterDelimiter - Delimiter between letters (default: space)
 * @param wordDelimiter - Delimiter between words (default: " / ")
 */
export function morseDecode(morse: string, letterDelimiter: string = ' ', wordDelimiter: string = ' / '): string {
    if (!morse) return '';

    return morse
        .split(wordDelimiter)
        .map(word =>
            word
                .split(letterDelimiter)
                .filter(code => code.length > 0)
                .map(code => MORSE_DECODE_MAP[code.trim()] || '?')
                .join('')
        )
        .join(' ');
}

// ==================== BASE36 ====================

/**
 * Encode text to Base36
 */
export function base36Encode(input: string): string {
    if (!input) return '';

    const bytes = new TextEncoder().encode(input);
    let num = BigInt(0);

    for (const byte of bytes) {
        num = (num << BigInt(8)) + BigInt(byte);
    }

    if (num === BigInt(0)) return '0';

    const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let result = '';

    while (num > BigInt(0)) {
        result = alphabet[Number(num % BigInt(36))] + result;
        num = num / BigInt(36);
    }

    return result;
}

/**
 * Decode Base36 to text
 */
export function base36Decode(input: string): string {
    if (!input) return '';

    const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let num = BigInt(0);

    for (const char of input.toUpperCase()) {
        const index = alphabet.indexOf(char);
        if (index === -1) {
            throw new Error(`Invalid Base36 character: ${char}`);
        }
        num = num * BigInt(36) + BigInt(index);
    }

    const bytes: number[] = [];
    while (num > BigInt(0)) {
        bytes.unshift(Number(num & BigInt(0xFF)));
        num = num >> BigInt(8);
    }

    return new TextDecoder().decode(new Uint8Array(bytes));
}

// ==================== BASE58CHECK ====================

/**
 * Encode text to Base58Check (with SHA-256 checksum)
 */
export async function base58CheckEncode(input: string): Promise<string> {
    if (!input) return '';

    const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    const bytes = new TextEncoder().encode(input);

    // Calculate checksum (first 4 bytes of double SHA-256)
    const hash1 = await sha256(bytes);
    const hash2 = await sha256(new Uint8Array(Buffer.from(hash1, 'hex')));
    const checksum = hash2.slice(0, 8); // First 4 bytes (8 hex chars)

    // Combine data + checksum
    const checksumBytes = new Uint8Array(Buffer.from(checksum, 'hex'));
    const combined = new Uint8Array(bytes.length + checksumBytes.length);
    combined.set(bytes);
    combined.set(checksumBytes, bytes.length);

    // Convert to Base58
    let num = BigInt(0);
    for (const byte of combined) {
        num = (num * BigInt(256)) + BigInt(byte);
    }

    let result = '';
    while (num > BigInt(0)) {
        const remainder = num % BigInt(58);
        result = alphabet[Number(remainder)] + result;
        num = num / BigInt(58);
    }

    // Add leading '1's for leading zero bytes
    for (const byte of combined) {
        if (byte === 0) {
            result = '1' + result;
        } else {
            break;
        }
    }

    return result || '1';
}

/**
 * Decode Base58Check and validate checksum
 */
export async function base58CheckDecode(input: string): Promise<{ valid: boolean; data: string; error?: string }> {
    if (!input) {
        return { valid: false, data: '', error: 'Input cannot be empty' };
    }

    const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

    try {
        // Convert from Base58 to bytes
        let num = BigInt(0);
        for (const char of input) {
            const index = alphabet.indexOf(char);
            if (index === -1) {
                return { valid: false, data: '', error: `Invalid Base58 character: ${char}` };
            }
            num = num * BigInt(58) + BigInt(index);
        }

        // Convert to bytes
        const bytes: number[] = [];
        while (num > BigInt(0)) {
            bytes.unshift(Number(num & BigInt(0xFF)));
            num = num / BigInt(256);
        }

        // Add leading zeros for leading '1's
        for (const char of input) {
            if (char === '1') {
                bytes.unshift(0);
            } else {
                break;
            }
        }

        if (bytes.length < 4) {
            return { valid: false, data: '', error: 'Input too short to contain checksum' };
        }

        // Split data and checksum
        const dataBytes = new Uint8Array(bytes.slice(0, -4));
        const checksumBytes = bytes.slice(-4);

        // Verify checksum
        const hash1 = await sha256(dataBytes);
        const hash2 = await sha256(new Uint8Array(Buffer.from(hash1, 'hex')));
        const expectedChecksum = hash2.slice(0, 8);
        const actualChecksum = Buffer.from(checksumBytes).toString('hex');

        if (expectedChecksum !== actualChecksum) {
            return {
                valid: false,
                data: new TextDecoder().decode(dataBytes),
                error: 'Checksum validation failed'
            };
        }

        return {
            valid: true,
            data: new TextDecoder().decode(dataBytes)
        };
    } catch (error) {
        return {
            valid: false,
            data: '',
            error: (error as Error).message
        };
    }
}

// ==================== BRAINFUCK ====================

/**
 * Interpret and execute Brainfuck code
 */
export function brainfuckInterpret(code: string, input: string = ''): string {
    const memory = new Array(30000).fill(0);
    let pointer = 0;
    let codePointer = 0;
    let inputPointer = 0;
    let output = '';
    let operations = 0;
    const maxOperations = 100000; // Safety limit

    const bracketMap = new Map<number, number>();
    const stack: number[] = [];

    // Build bracket jump map
    for (let i = 0; i < code.length; i++) {
        if (code[i] === '[') {
            stack.push(i);
        } else if (code[i] === ']') {
            if (stack.length === 0) {
                throw new Error('Unmatched ] at position ' + i);
            }
            const start = stack.pop()!;
            bracketMap.set(start, i);
            bracketMap.set(i, start);
        }
    }

    if (stack.length > 0) {
        throw new Error('Unmatched [ at position ' + stack[0]);
    }

    // Execute
    while (codePointer < code.length) {
        if (operations++ > maxOperations) {
            throw new Error('Execution timeout: too many operations');
        }

        const instruction = code[codePointer];

        switch (instruction) {
            case '>':
                pointer++;
                if (pointer >= memory.length) pointer = 0;
                break;
            case '<':
                pointer--;
                if (pointer < 0) pointer = memory.length - 1;
                break;
            case '+':
                memory[pointer] = (memory[pointer] + 1) & 0xFF;
                break;
            case '-':
                memory[pointer] = (memory[pointer] - 1) & 0xFF;
                break;
            case '.':
                output += String.fromCharCode(memory[pointer]);
                break;
            case ',':
                memory[pointer] = inputPointer < input.length
                    ? input.charCodeAt(inputPointer++)
                    : 0;
                break;
            case '[':
                if (memory[pointer] === 0) {
                    codePointer = bracketMap.get(codePointer)!;
                }
                break;
            case ']':
                if (memory[pointer] !== 0) {
                    codePointer = bracketMap.get(codePointer)!;
                }
                break;
        }

        codePointer++;
    }

    return output;
}

/**
 * Encode text to Brainfuck code
 * Generates efficient Brainfuck that produces the given text as output
 */
export function brainfuckEncode(text: string): string {
    if (!text) return '';

    const result: string[] = [];
    let currentValue = 0;

    for (const char of text) {
        const targetValue = char.charCodeAt(0);
        const diff = targetValue - currentValue;

        if (diff === 0) {
            // Same value, just output
            result.push('.');
        } else if (diff > 0) {
            // Need to increment
            if (diff <= 15) {
                // Simple increment
                result.push('+'.repeat(diff) + '.');
            } else {
                // Use loop for efficiency: [>+<-]
                const loopCount = Math.floor(diff / 10);
                const remainder = diff % 10;
                if (loopCount > 0) {
                    result.push('>');
                    result.push('+'.repeat(loopCount));
                    result.push('[<');
                    result.push('+'.repeat(10));
                    result.push('>-]<');
                }
                if (remainder > 0) {
                    result.push('+'.repeat(remainder));
                }
                result.push('.');
            }
        } else {
            // Need to decrement
            const absDiff = Math.abs(diff);
            if (absDiff <= 15) {
                // Simple decrement
                result.push('-'.repeat(absDiff) + '.');
            } else {
                // Use loop for efficiency
                const loopCount = Math.floor(absDiff / 10);
                const remainder = absDiff % 10;
                if (loopCount > 0) {
                    result.push('>');
                    result.push('+'.repeat(loopCount));
                    result.push('[<');
                    result.push('-'.repeat(10));
                    result.push('>-]<');
                }
                if (remainder > 0) {
                    result.push('-'.repeat(remainder));
                }
                result.push('.');
            }
        }
        currentValue = targetValue;
    }

    return result.join('');
}

// ==================== UNICODE NORMALIZATION ====================

/**
 * Normalize Unicode string
 */
export function unicodeNormalize(text: string, form: 'NFC' | 'NFD' | 'NFKC' | 'NFKD' = 'NFC'): string {
    if (!text) return '';

    try {
        return text.normalize(form);
    } catch (error) {
        throw new Error(`Unicode normalization failed: ${(error as Error).message}`);
    }
}

/**
 * Get information about Unicode normalization differences
 */
export function unicodeNormalizeInfo(text: string): {
    original: string;
    nfc: string;
    nfd: string;
    nfkc: string;
    nfkd: string;
    stats: {
        originalLength: number;
        nfcLength: number;
        nfdLength: number;
        nfkcLength: number;
        nfkdLength: number;
    };
} {
    const nfc = text.normalize('NFC');
    const nfd = text.normalize('NFD');
    const nfkc = text.normalize('NFKC');
    const nfkd = text.normalize('NFKD');

    return {
        original: text,
        nfc,
        nfd,
        nfkc,
        nfkd,
        stats: {
            originalLength: text.length,
            nfcLength: nfc.length,
            nfdLength: nfd.length,
            nfkcLength: nfkc.length,
            nfkdLength: nfkd.length,
        }
    };
}

// ==================== QUOTED-PRINTABLE ====================

/**
 * Encode text to Quoted-Printable format (used in email MIME)
 */
export function quotedPrintableEncode(input: string): string {
    if (!input) return '';

    let result = '';
    let lineLength = 0;
    const maxLineLength = 76;

    for (let i = 0; i < input.length; i++) {
        const charCode = input.charCodeAt(i);
        let encoded: string;

        // Printable ASCII (33-60, 62-126) except = (61) can be represented as-is
        if ((charCode >= 33 && charCode <= 60) || (charCode >= 62 && charCode <= 126)) {
            encoded = input[i];
        } else if (charCode === 32 || charCode === 9) {
            // Space and tab - encode if at end of line
            if (i + 1 < input.length && (input[i + 1] === '\r' || input[i + 1] === '\n')) {
                encoded = '=' + charCode.toString(16).toUpperCase().padStart(2, '0');
            } else {
                encoded = input[i];
            }
        } else if (charCode === 13 || charCode === 10) {
            // CR/LF pass through
            encoded = input[i];
            if (charCode === 13) {
                result += encoded;
                lineLength = 0;
                continue;
            }
        } else {
            // Everything else must be encoded
            encoded = '=' + charCode.toString(16).toUpperCase().padStart(2, '0');
        }

        // Soft line break if needed
        if (lineLength + encoded.length > maxLineLength) {
            result += '=\r\n';
            lineLength = 0;
        }

        result += encoded;
        lineLength += encoded.length;
    }

    return result;
}

/**
 * Decode Quoted-Printable format to text
 */
export function quotedPrintableDecode(input: string): string {
    if (!input) return '';

    return input
        .replace(/=\r?\n/g, '') // Remove soft line breaks
        .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

// ==================== UUENCODE ====================

/**
 * Encode text to UUEncode format (legacy UNIX encoding)
 */
export function uuencode(input: string, filename: string = 'data.txt'): string {
    if (!input) return '';

    const encoder = new TextEncoder();
    const bytes = encoder.encode(input);
    const lines: string[] = [];

    // Header
    lines.push(`begin 644 ${filename}`);

    // Encode in 45-byte chunks (results in 60-char output lines)
    for (let i = 0; i < bytes.length; i += 45) {
        const chunk = bytes.slice(i, i + 45);
        let line = String.fromCharCode(chunk.length + 32); // Length character

        for (let j = 0; j < chunk.length; j += 3) {
            const b1 = chunk[j] || 0;
            const b2 = chunk[j + 1] || 0;
            const b3 = chunk[j + 2] || 0;

            // UUEncode: split 3 bytes into 4 6-bit chars, add 32
            const c1 = ((b1 >> 2) & 0x3F) + 32;
            const c2 = (((b1 << 4) | (b2 >> 4)) & 0x3F) + 32;
            const c3 = (((b2 << 2) | (b3 >> 6)) & 0x3F) + 32;
            const c4 = (b3 & 0x3F) + 32;

            line += String.fromCharCode(c1, c2, c3, c4);
        }

        lines.push(line);
    }

    // Footer
    lines.push('`'); // Empty line marker
    lines.push('end');

    return lines.join('\n');
}

/**
 * Decode UUEncoded text
 */
export function uudecode(input: string): { filename: string; data: string } {
    if (!input) return { filename: '', data: '' };

    const lines = input.trim().split(/\r?\n/);
    let filename = 'data.txt';
    const bytes: number[] = [];

    let inData = false;

    for (const line of lines) {
        if (line.startsWith('begin ')) {
            const parts = line.match(/^begin\s+(\d+)\s+(.+)$/);
            if (parts) {
                filename = parts[2];
            }
            inData = true;
            continue;
        }

        if (line === 'end' || line === '`') {
            inData = false;
            continue;
        }

        if (!inData || line.length === 0) continue;

        const length = line.charCodeAt(0) - 32;
        if (length <= 0) continue;

        // Decode the line
        for (let i = 1; i < line.length; i += 4) {
            const c1 = (line.charCodeAt(i) - 32) & 0x3F;
            const c2 = (line.charCodeAt(i + 1) - 32) & 0x3F;
            const c3 = (line.charCodeAt(i + 2) - 32) & 0x3F;
            const c4 = (line.charCodeAt(i + 3) - 32) & 0x3F;

            bytes.push((c1 << 2) | (c2 >> 4));
            bytes.push(((c2 << 4) | (c3 >> 2)) & 0xFF);
            bytes.push(((c3 << 6) | c4) & 0xFF);
        }
    }

    // Trim to actual length
    const decoder = new TextDecoder();
    return {
        filename,
        data: decoder.decode(new Uint8Array(bytes))
    };
}
