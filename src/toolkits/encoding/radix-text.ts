type Radix = 2 | 8 | 10 | 16;

const widths: Record<Radix, number> = { 2: 8, 8: 3, 10: 3, 16: 2 };
const digits: Record<Radix, RegExp> = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^[0-9]+$/, 16: /^[0-9a-f]+$/i };

export function decodeUtf8(bytes: Uint8Array): string {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
}

export function encodeRadixText(input: string, radix: Radix, delimiter: string, ascii = false): string {
    if (ascii && /[^\x00-\x7f]/.test(input)) throw new Error('ASCII requires characters in the range 0–127. Use Decimal Encode for UTF-8.');
    const width = !delimiter || radix === 2 || radix === 16 ? widths[radix] : 1;
    const encoded = Array.from(new TextEncoder().encode(input), byte =>
        byte.toString(radix).toUpperCase().padStart(width, '0')).join(delimiter);
    return radix === 16 && (delimiter === '0x' || delimiter === '\\x') ? delimiter + encoded : encoded;
}

export function decodeRadixText(input: string, radix: Radix, delimiter: string, ascii = false): string {
    let tokens: string[];
    if (!delimiter) {
        const compact = input.replace(/\s/g, '');
        const width = widths[radix];
        if (compact.length % width) throw new Error(`Enter complete ${width}-digit bytes`);
        tokens = compact.match(new RegExp(`.{${width}}`, 'g')) ?? [];
    } else if (radix === 16 && (delimiter === '0x' || delimiter === '\\x')) {
        tokens = input.split(delimiter === '0x' ? /0x/i : /\\x/i).map(token => token.trim()).filter(Boolean);
    } else {
        tokens = input.split(delimiter === ' ' ? /\s+/ : delimiter).map(token => token.trim()).filter(Boolean);
    }
    if (!tokens.length) throw new Error('Enter at least one byte');
    const bytes = Uint8Array.from(tokens, token => {
        const value = Number.parseInt(token, radix);
        if (!digits[radix].test(token) || value > (ascii ? 127 : 255)) throw new Error(`Invalid base-${radix} byte: ${token}`);
        return value;
    });
    return decodeUtf8(bytes);
}
