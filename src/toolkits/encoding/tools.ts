import { base32, base32nopad } from '@scure/base';
import { decodeUtf8, decodeRadixText, encodeRadixText } from './radix-text';
import { decodeHTML } from 'entities';
/**
 * Encoding Toolkit - Tool definitions
 * Morse Code, Base36, Base58Check, Brainfuck, and Unicode normalization
 * 
 * Migrated from lib/tools-encoding.ts
 */

import { Tool } from '@/core/types';
import { S, wrapTool, delimiterOptions, parseDelimiter } from '@/core/helpers';
import {
    morseEncode,
    morseDecode,
    base36Encode,
    base36Decode,
    base58CheckEncode,
    base58CheckDecode,
    brainfuckInterpret,
    brainfuckEncode,
    unicodeNormalize,
} from './utils';

export const encodingTools: Tool[] = [
    // ==================== BASE64 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base64-encode',
        name: 'Base64 Encode',
        description: 'Encode text to Base64',
        category: 'encoding',
        keywords: ['base64', 'encode', 'b64'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encode...', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => wrapTool(() => {
            const bytes = new TextEncoder().encode(S(inputs.text));
            let binary = '';
            for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
            return btoa(binary);
        }, { label: 'Base64 Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base64-decode',
        name: 'Base64 Decode',
        description: 'Decode Base64 to text',
        category: 'encoding',
        keywords: ['base64', 'decode', 'b64'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Base64 Input', placeholder: 'Enter Base64 to decode...', required: true, validation: { maxLength: 150000 } },
            { name: 'layout', type: 'select', label: 'Input Layout', defaultValue: 'single', options: [
                { label: 'One value (line wrapping allowed)', value: 'single' },
                { label: 'Whitespace-separated values', value: 'segments' },
            ] },
            { name: 'outputMode', type: 'select', label: 'Output', defaultValue: 'text', options: [
                { label: 'UTF-8 text', value: 'text' },
                { label: 'Raw bytes', value: 'bytes' },
            ] },
        ],
        execute: async (inputs) => wrapTool(() => {
            const decode = (value: string) => {
                const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
                if (!normalized || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) throw new Error('Invalid Base64 input');
                return atob(normalized);
            };
            const source = S(inputs.text).trim();
            const binary = inputs.layout === 'segments'
                ? source.split(/\s+/).map(decode).join('')
                : decode(source.replace(/\s+/g, ''));
            const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
            if (inputs.outputMode === 'bytes') return { success: true, output: bytes };
            return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
        }, { label: 'Base64 Decode' }),
    },
    // ==================== URL ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'url-encode',
        name: 'URL Encode',
        description: 'Encode text for URLs (percent encoding)',
        category: 'encoding',
        keywords: ['url', 'encode', 'percent', 'uri'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encode...', required: true, validation: { maxLength: 10000 } },
            { name: 'encodeAll', type: 'checkbox', label: 'Encode All Characters (incl. alphanumeric)', defaultValue: false }
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            if (inputs.encodeAll) {
                return Array.from(new TextEncoder().encode(text), byte => '%' + byte.toString(16).toUpperCase().padStart(2, '0')).join('');
            }
            return encodeURIComponent(text);
        }, { label: 'URL Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'url-decode',
        name: 'URL Decode',
        description: 'Decode URL-encoded text',
        category: 'encoding',
        keywords: ['url', 'decode', 'percent', 'uri'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Encoded Input', placeholder: 'Enter URL-encoded text...', required: true, validation: { maxLength: 50000 } }],
        execute: async (inputs) => wrapTool(() => decodeURIComponent(S(inputs.text)), { label: 'URL Decode' }),
    },
    // ==================== HEX ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hex-encode',
        name: 'Hex Encode',
        description: 'Encode text to hexadecimal',
        category: 'encoding',
        keywords: ['hex', 'hexadecimal', 'encode'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encode...', required: true, validation: { maxLength: 100000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            encodeRadixText(S(inputs.text), 16, parseDelimiter(S(inputs.delimiter, ' '))),
        ),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hex-decode',
        name: 'Hex Decode',
        description: 'Decode hexadecimal to text',
        category: 'encoding',
        keywords: ['hex', 'hexadecimal', 'decode'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Hex Input', placeholder: 'Enter hex to decode...', required: true, validation: { maxLength: 300000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            decodeRadixText(S(inputs.text), 16, parseDelimiter(S(inputs.delimiter, ' '))),
        ),
    },
    // ==================== HTML ENTITIES ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'html-encode',
        name: 'HTML Encode',
        description: 'Encode special characters as HTML entities',
        category: 'encoding',
        keywords: ['html', 'encode', 'entities', 'escape'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => wrapTool(() => S(inputs.text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'), { label: 'HTML Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'html-decode',
        name: 'HTML Decode',
        description: 'Decode HTML entities to text',
        category: 'encoding',
        keywords: ['html', 'decode', 'entities', 'unescape'],
        inputs: [{ name: 'text', type: 'textarea', label: 'HTML Encoded', placeholder: 'Enter HTML-encoded text...', required: true, validation: { maxLength: 200000 } }],
        execute: async (inputs) => wrapTool(() => {
            return decodeHTML(S(inputs.text));
        }, { label: 'HTML Decode' }),
    },
    // ==================== BINARY ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'binary-encode',
        name: 'Binary Encode',
        description: 'Encode UTF-8 text as 8-bit binary bytes',
        category: 'encoding',
        keywords: ['binary', 'encode', 'bits'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true, validation: { maxLength: 50000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            encodeRadixText(S(inputs.text), 2, parseDelimiter(S(inputs.delimiter, ' '))),
        ),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'binary-decode',
        name: 'Binary Decode',
        description: 'Convert binary to text',
        category: 'encoding',
        keywords: ['binary', 'decode', 'bits'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Binary Input', placeholder: 'Enter binary...', required: true, validation: { maxLength: 500000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            decodeRadixText(S(inputs.text), 2, parseDelimiter(S(inputs.delimiter, ' '))),
        ),
    },
    // ==================== ASCII ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'ascii-encode',
        name: 'ASCII Encode',
        description: 'Convert text to ASCII codes',
        category: 'encoding',
        keywords: ['ascii', 'encode', 'codes'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true, validation: { maxLength: 100000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            encodeRadixText(S(inputs.text), 10, parseDelimiter(S(inputs.delimiter, ' ')), true),
        ),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'ascii-decode',
        name: 'ASCII Decode',
        description: 'Convert ASCII codes to text',
        category: 'encoding',
        keywords: ['ascii', 'decode', 'codes'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'ASCII Codes', placeholder: 'Enter ASCII codes...', required: true, validation: { maxLength: 500000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            decodeRadixText(S(inputs.text), 10, parseDelimiter(S(inputs.delimiter, ' ')), true),
        ),
    },
    // ==================== MORSE CODE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'morse-code-encode',
        name: 'Morse Code Encode',
        description: 'Convert text to Morse code signals',
        category: 'encoding',
        keywords: ['morse', 'encode', 'telegraph', 'signal', 'dots', 'dashes'],
        example: 'Type HELLO to get .... . .-.. .-.. ---',
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Input Text',
                placeholder: 'Enter text to encode to Morse code...',
                required: true,
                validation: { maxLength: 10000 }
            },
            {
                name: 'letterDelimiter', type: 'select', label: 'Letter Delimiter', defaultValue: ' ', options: [
                    { label: 'Space', value: ' ' },
                    { label: 'Comma', value: ',' },
                    { label: 'Semicolon', value: ';' },
                    { label: 'Colon', value: ':' },
                    { label: 'Tab', value: '\t' },
                    { label: 'Line Feed', value: '\n' },
                    { label: 'None', value: '' },
                ]
            },
            {
                name: 'wordDelimiter', type: 'select', label: 'Word Delimiter', defaultValue: ' / ', options: [
                    { label: 'Space-Slash-Space', value: ' / ' },
                    { label: 'Slash Only', value: '/' },
                    { label: 'Double Slash', value: ' // ' },
                    { label: 'Pipe', value: ' | ' },
                    { label: 'Newline', value: '\n' },
                    { label: 'Double Newline', value: '\n\n' },
                    { label: 'Tab', value: '\t' },
                ]
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                return morseEncode(S(inputs.text), S(inputs.letterDelimiter, ' '), S(inputs.wordDelimiter, ' / '));
            }, {
                timeoutMs: 3000,
                label: 'Morse Encode',
            });
        },
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'morse-code-decode',
        name: 'Morse Code Decode',
        description: 'Convert Morse code signals back to text',
        category: 'encoding',
        keywords: ['morse', 'decode', 'telegraph', 'signal', 'dots', 'dashes'],
        example: 'Paste .... . .-.. .-.. --- to get HELLO',
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Morse Code',
                placeholder: 'Enter Morse code...',
                required: true,
                validation: { maxLength: 100000 }
            },
            {
                name: 'letterDelimiter', type: 'select', label: 'Letter Delimiter', defaultValue: ' ', options: [
                    { label: 'Space', value: ' ' },
                    { label: 'Comma', value: ',' },
                    { label: 'Semicolon', value: ';' },
                    { label: 'Colon', value: ':' },
                    { label: 'Tab', value: '\t' },
                    { label: 'Line Feed', value: '\n' },
                    { label: 'Auto-Detect', value: 'auto' },
                ]
            },
            {
                name: 'wordDelimiter', type: 'select', label: 'Word Delimiter', defaultValue: ' / ', options: [
                    { label: 'Space-Slash-Space', value: ' / ' },
                    { label: 'Slash Only', value: '/' },
                    { label: 'Double Slash', value: ' // ' },
                    { label: 'Pipe', value: ' | ' },
                    { label: 'Newline', value: '\n' },
                    { label: 'Double Newline', value: '\n\n' },
                    { label: 'Tab', value: '\t' },
                    { label: 'Auto-Detect', value: 'auto' },
                ]
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const morse = S(inputs.text);
                let letterDelim = S(inputs.letterDelimiter, ' ');
                let wordDelim = S(inputs.wordDelimiter, ' / ');

                // Auto-detect word delimiter if set to 'auto' or if the default doesn't work
                if (wordDelim === 'auto' || (wordDelim === ' / ' && !morse.includes(' / '))) {
                    // Try common word delimiters in order of priority
                    const wordDelimiters = [' / ', '/', ' // ', ' | ', '\n\n', '\n', '\t'];
                    for (const delim of wordDelimiters) {
                        if (morse.includes(delim)) {
                            wordDelim = delim;
                            break;
                        }
                    }
                }

                // Auto-detect letter delimiter if set to 'auto'
                if (letterDelim === 'auto') {
                    // Check for common letter delimiters
                    const letterDelimiters = [' ', ',', ';', ':', '\t', '\n'];
                    for (const delim of letterDelimiters) {
                        // Make sure it's not the word delimiter
                        if (delim !== wordDelim && morse.includes(delim)) {
                            letterDelim = delim;
                            break;
                        }
                    }
                    // Default to space if nothing detected
                    if (letterDelim === 'auto') letterDelim = ' ';
                }

                return morseDecode(morse, letterDelim, wordDelim);
            }, {
                timeoutMs: 3000,
                label: 'Morse Decode',
            });
        },
    },
    // ==================== BASE32 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base32-encode',
        name: 'Base32 Encode',
        description: 'Encode text to Base32',
        category: 'encoding',
        keywords: ['base32', 'encode'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encode...', required: true, validation: { maxLength: 50000 } }],
        execute: async inputs => wrapTool(() => {
            return base32.encode(new TextEncoder().encode(S(inputs.text)));
        }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base32-decode',
        name: 'Base32 Decode',
        description: 'Decode Base32 to text',
        category: 'encoding',
        keywords: ['base32', 'decode'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Base32 Input', placeholder: 'Enter Base32 to decode...', required: true, validation: { maxLength: 100000 } }],
        execute: async inputs => wrapTool(() => {
            const source = S(inputs.text).replace(/\s/g, '').toUpperCase();
            if (!source) throw new Error('Enter Base32 text');
            return decodeUtf8(source.includes('=') ? base32.decode(source) : base32nopad.decode(source));
        }),
    },
    // ==================== DECIMAL ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'decimal-encode',
        name: 'Decimal Encode',
        description: 'Encode text to decimal byte values',
        category: 'encoding',
        keywords: ['decimal', 'encode', 'base10'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true, validation: { maxLength: 100000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            encodeRadixText(S(inputs.text), 10, parseDelimiter(S(inputs.delimiter, ' '))),
        ),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'decimal-decode',
        name: 'Decimal Decode',
        description: 'Convert decimal codes to text',
        category: 'encoding',
        keywords: ['decimal', 'decode', 'base10'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Decimal Codes', placeholder: 'Enter decimal codes...', required: true, validation: { maxLength: 500000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            decodeRadixText(S(inputs.text), 10, parseDelimiter(S(inputs.delimiter, ' '))),
        ),
    },
    // ==================== OCTAL ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'octal-encode',
        name: 'Octal Encode',
        description: 'Convert text to octal codes',
        category: 'encoding',
        keywords: ['octal', 'encode', 'base8'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true, validation: { maxLength: 100000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            encodeRadixText(S(inputs.text), 8, parseDelimiter(S(inputs.delimiter, ' '))),
        ),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'octal-decode',
        name: 'Octal Decode',
        description: 'Convert octal codes to text',
        category: 'encoding',
        keywords: ['octal', 'decode', 'base8'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Octal Codes', placeholder: 'Enter octal codes...', required: true, validation: { maxLength: 500000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() =>
            decodeRadixText(S(inputs.text), 8, parseDelimiter(S(inputs.delimiter, ' '))),
        ),
    },
    // ==================== BASE-N (2-85) ====================
    {
        primaryInput: 'number', inputKind: 'text',
        execution: 'worker',
        id: 'base-n-encode',
        name: 'Base-N Encode',
        description: 'Encode number to any base (2-85)',
        category: 'encoding',
        keywords: ['base', 'encode', 'convert', 'radix', 'base2', 'base36', 'base62', 'base85'],
        inputs: [
            { name: 'number', type: 'text', label: 'Number', placeholder: 'Enter number (decimal or with prefix 0x, 0b, 0o)...', required: true, validation: { maxLength: 500 } },
            { name: 'fromBase', type: 'number', label: 'From Base', defaultValue: 10, min: 2, max: 85, validation: { min: 2, max: 85, type: 'number' } },
            { name: 'toBase', type: 'number', label: 'To Base', defaultValue: 16, min: 2, max: 85, validation: { min: 2, max: 85, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            // Extended alphabet: 0-9, A-Z, a-z, and symbols for bases up to 85
            const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';

            const fromBase = Number(inputs.fromBase ?? 10);
            const toBase = Number(inputs.toBase ?? 16);

            if (!Number.isInteger(fromBase) || fromBase < 2 || fromBase > 85) throw new Error('From base must be between 2 and 85');
            if (!Number.isInteger(toBase) || toBase < 2 || toBase > 85) throw new Error('To base must be between 2 and 85');

            let inputStr = S(inputs.number).trim();

            // Handle common prefixes for input
            let effectiveFromBase = fromBase;
            if (inputStr.startsWith('0x') || inputStr.startsWith('0X')) {
                inputStr = inputStr.slice(2);
                effectiveFromBase = 16;
            } else if (inputStr.startsWith('0b') || inputStr.startsWith('0B')) {
                inputStr = inputStr.slice(2);
                effectiveFromBase = 2;
            } else if (inputStr.startsWith('0o') || inputStr.startsWith('0O')) {
                inputStr = inputStr.slice(2);
                effectiveFromBase = 8;
            }

            if (!inputStr) throw new Error('Enter at least one digit');

            // Parse input to BigInt
            let value = BigInt(0);
            for (const char of inputStr) {
                const digit = ALPHABET.indexOf(effectiveFromBase <= 36 ? char.toUpperCase() : char);
                if (digit === -1 || digit >= effectiveFromBase) {
                    throw new Error(`Invalid character '${char}' for base ${effectiveFromBase}`);
                }
                value = value * BigInt(effectiveFromBase) + BigInt(digit);
            }

            // Convert to target base
            if (value === BigInt(0)) return '0';

            const digits: string[] = [];
            while (value > BigInt(0)) {
                digits.unshift(ALPHABET[Number(value % BigInt(toBase))]);
                value = value / BigInt(toBase);
            }

            return digits.join('');
        }, { label: 'Base-N Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base-n-decode',
        name: 'Base-N Decode',
        description: 'Decode from any base (2-85) to decimal',
        category: 'encoding',
        keywords: ['base', 'decode', 'convert', 'radix', 'base2', 'base36', 'base62', 'base85'],
        inputs: [
            { name: 'text', type: 'text', label: 'Input', placeholder: 'Enter value in specified base...', required: true, validation: { maxLength: 500 } },
            { name: 'fromBase', type: 'number', label: 'From Base', defaultValue: 16, min: 2, max: 85, validation: { min: 2, max: 85, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';

            const fromBase = Number(inputs.fromBase ?? 16);
            if (!Number.isInteger(fromBase) || fromBase < 2 || fromBase > 85) throw new Error('From base must be between 2 and 85');

            const inputStr = S(inputs.text).trim();
            if (!inputStr) throw new Error('Enter at least one digit');

            let value = BigInt(0);
            for (const char of inputStr) {
                const digit = ALPHABET.indexOf(fromBase <= 36 ? char.toUpperCase() : char);
                if (digit === -1 || digit >= fromBase) {
                    throw new Error(`Invalid character '${char}' for base ${fromBase}`);
                }
                value = value * BigInt(fromBase) + BigInt(digit);
            }

            return value.toString();
        }, { label: 'Base-N Decode' }),
    },
    // ==================== BASE85 (ASCII85) ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base85-encode',
        name: 'Base85 Encode',
        description: 'Encode text to Base85 (ASCII85, !-u alphabet)',
        category: 'encoding',
        keywords: ['base85', 'ascii85', 'encode'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true, validation: { maxLength: 50000 } }],
        execute: async (inputs) => wrapTool(() => {
            // ASCII85 alphabet: chars 33 (!) to 117 (u)
            const bytes = new TextEncoder().encode(S(inputs.text));
            let result = '';
            for (let i = 0; i < bytes.length; i += 4) {
                const blockLen = Math.min(4, bytes.length - i);
                // Pad block to 4 bytes with zeros
                let value = 0;
                for (let j = 0; j < 4; j++) {
                    value = (value * 256) + (i + j < bytes.length ? bytes[i + j] : 0);
                }
                // Convert to 5 base-85 chars
                const chars: string[] = [];
                for (let j = 4; j >= 0; j--) {
                    chars[j] = String.fromCharCode(33 + (value % 85));
                    value = Math.floor(value / 85);
                }
                // Only output blockLen+1 chars for the last partial block
                result += chars.slice(0, blockLen + 1).join('');
            }
            return result;
        }, { label: 'Base85 Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base85-decode',
        name: 'Base85 Decode',
        description: 'Decode Base85 (ASCII85, !-u alphabet)',
        category: 'encoding',
        keywords: ['base85', 'ascii85', 'decode'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Base85 Input', placeholder: 'Enter Base85...', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => wrapTool(() => {
            // ASCII85 alphabet: chars 33 (!) to 117 (u)
            const source = S(inputs.text).replace(/\s/g, '');
            const input = source.startsWith('<~') && source.endsWith('~>') ? source.slice(2, -2) : source;
            if (!input || input.length % 5 === 1) throw new Error('Invalid ASCII85 block length');
            const bytes: number[] = [];
            for (let i = 0; i < input.length; i += 5) {
                const chunk = input.slice(i, i + 5);
                const chunkLen = chunk.length;
                // Pad chunk to 5 chars with 'u' (highest ASCII85 char = 117)
                let padded = chunk;
                while (padded.length < 5) padded += 'u';
                let value = 0;
                for (const c of padded) {
                    const code = c.charCodeAt(0) - 33;
                    if (code < 0 || code > 84) throw new Error(`Invalid Base85 character: ${c}`);
                    value = value * 85 + code;
                }
                if (value > 0xffffffff) throw new Error('ASCII85 block exceeds 32 bits');
                // Extract 4 bytes, but only output chunkLen-1 for partial last block
                const blockBytes = chunkLen < 5 ? chunkLen - 1 : 4;
                for (let j = 3; j >= 4 - blockBytes; j--) {
                    bytes.push((value >>> (j * 8)) & 0xFF);
                }
            }
            return decodeUtf8(Uint8Array.from(bytes));
        }, { label: 'Base85 Decode' }),
    },
    // ==================== BASE36 ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base36-encode',
        name: 'Base36 Encode',
        description: 'Encode text to Base36 (0-9, A-Z)',
        category: 'encoding',
        keywords: ['base36', 'encode', 'alphanumeric', 'compact'],
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Input Text',
                placeholder: 'Enter text to encode to Base36...',
                required: true,
                validation: { maxLength: 50000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                return base36Encode(S(inputs.text));
            }, {
                timeoutMs: 5000,
                label: 'Base36 Encode',
            });
        },
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base36-decode',
        name: 'Base36 Decode',
        description: 'Decode Base36 to text',
        category: 'encoding',
        keywords: ['base36', 'decode', 'alphanumeric'],
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Base36 Input',
                placeholder: 'Enter Base36 string to decode...',
                required: true,
                validation: { required: true, type: 'string', pattern: '^[0-9A-Za-z]+$' }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                return base36Decode(S(inputs.text));
            }, {
                timeoutMs: 5000,
                label: 'Base36 Decode',
            });
        },
    },
    // ==================== BASE58CHECK ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base58check-encode',
        name: 'Base58Check Encode',
        description: 'Encode with Base58Check (cryptocurrency standard with checksum)',
        category: 'encoding',
        keywords: ['base58', 'base58check', 'encode', 'bitcoin', 'crypto', 'checksum'],
        heavy: true,
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Input Text',
                placeholder: 'Enter text to encode with Base58Check...',
                required: true,
                validation: { maxLength: 50000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                return await base58CheckEncode(S(inputs.text));
            }, {
                timeoutMs: 8000,
                label: 'Base58Check Encode',
            });
        },
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base58check-decode',
        name: 'Base58Check Decode',
        description: 'Decode and validate Base58Check with checksum verification',
        category: 'encoding',
        keywords: ['base58', 'base58check', 'decode', 'bitcoin', 'crypto', 'checksum', 'verify'],
        heavy: true,
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Base58Check Input',
                placeholder: 'Enter Base58Check string to decode and verify...',
                required: true,
                validation: { maxLength: 100000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(async () => {
                // Strip whitespace for multiline support
                const cleanInput = S(inputs.text).replace(/[\s\r\n]+/g, '');
                return base58CheckDecode(cleanInput);
            }, {
                timeoutMs: 8000,
                label: 'Base58Check Decode',
            });
        },
    },
    // ==================== BRAINFUCK ====================
    {
        primaryInput: 'code', inputKind: 'text',
        execution: 'worker',
        id: 'brainfuck-decode',
        name: 'Brainfuck Decoder',
        description: 'Decode Brainfuck code by running it (outputs the text)',
        category: 'encoding',
        keywords: ['brainfuck', 'decode', 'run', 'execute', 'esoteric', 'programming'],
        inputs: [
            {
                name: 'code',
                type: 'textarea',
                label: 'Brainfuck Code',
                placeholder: 'Enter Brainfuck code (><+-.,[])',
                required: true,
                validation: { maxLength: 50000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const code = S(inputs.code);
                const result = brainfuckInterpret(code, '');
                return result;
            }, {
                timeoutMs: 10000,
                label: 'Brainfuck Decode',
            });
        },
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'brainfuck-encode',
        name: 'Brainfuck Encoder',
        description: 'Convert text to Brainfuck code',
        category: 'encoding',
        keywords: ['brainfuck', 'encoder', 'encode', 'esoteric', 'programming', 'text'],
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Text to Encode',
                placeholder: 'Enter text to convert to Brainfuck code',
                required: true,
                validation: { maxLength: 5000 }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const text = S(inputs.text);
                return brainfuckEncode(text);
            }, {
                label: 'Brainfuck Encode',
            });
        },
    },
    // ==================== UNICODE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'unicode-normalize',
        name: 'Unicode Normalization',
        description: 'Normalize Unicode text (NFC, NFD, NFKC, NFKD)',
        category: 'encoding',
        keywords: ['unicode', 'normalize', 'nfc', 'nfd', 'nfkc', 'nfkd', 'compatibility'],
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Input Text',
                placeholder: 'Enter text to normalize (e.g., café, Ω, etc.)...',
                required: true,
                validation: { maxLength: 100000 }
            },
            {
                name: 'form',
                type: 'select',
                label: 'Normalization Form',
                defaultValue: 'NFC',
                options: [
                    { label: 'NFC (Canonical Decomposition, followed by Canonical Composition)', value: 'NFC' },
                    { label: 'NFD (Canonical Decomposition)', value: 'NFD' },
                    { label: 'NFKC (Compatibility Decomposition, followed by Canonical Composition)', value: 'NFKC' },
                    { label: 'NFKD (Compatibility Decomposition)', value: 'NFKD' },
                ],
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const text = S(inputs.text);
                const form = S(inputs.form, 'NFC') as 'NFC' | 'NFD' | 'NFKC' | 'NFKD';

                return unicodeNormalize(text, form);
            }, {
                timeoutMs: 3000,
                label: 'Unicode Normalize',
            });
        },
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'unicode-encode',
        name: 'Unicode Encode',
        description: 'Convert text to Unicode code points',
        category: 'encoding',
        keywords: ['unicode', 'encode', 'codepoint'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true, validation: { maxLength: 100000 } }],
        execute: async (inputs) => wrapTool(() => [...S(inputs.text)].map(c => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join(' '), { label: 'Unicode Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'unicode-decode',
        name: 'Unicode Decode',
        description: 'Convert Unicode code points to text',
        category: 'encoding',
        keywords: ['unicode', 'decode', 'codepoint'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Unicode Input', placeholder: 'U+0048 U+0065 U+006C...', required: true }],
        execute: async (inputs) => wrapTool(() => S(inputs.text).trim().split(/\s+/).map(token => {
            const digits = token.replace(/^U\+/i, '');
            if (!/^[0-9a-f]{1,6}$/i.test(digits)) throw new Error('Invalid Unicode code point');
            const value = Number.parseInt(digits, 16);
            if (value > 0x10ffff || (value >= 0xd800 && value <= 0xdfff)) throw new Error('Invalid Unicode scalar value');
            return String.fromCodePoint(value);
        }).join(''), { label: 'Unicode Decode' }),
    },
    // ==================== UUENCODE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'uuencode',
        name: 'UUEncode',
        description: 'Encode text using UUEncoding',
        category: 'encoding',
        keywords: ['uuencode', 'encode', 'unix'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const encode = (n: number) => n === 0 ? '`' : String.fromCharCode(n + 32);
            const bytes = new TextEncoder().encode(S(inputs.text));
            let result = 'begin 644 data\n';
            for (let i = 0; i < bytes.length; i += 45) {
                const line = bytes.subarray(i, i + 45);
                result += encode(line.length);
                for (let j = 0; j < line.length; j += 3) {
                    const b1 = line[j] || 0, b2 = line[j + 1] || 0, b3 = line[j + 2] || 0;
                    result += encode(b1 >> 2) + encode(((b1 & 3) << 4) | (b2 >> 4)) + encode(((b2 & 15) << 2) | (b3 >> 6)) + encode(b3 & 63);
                }
                result += '\n';
            }
            return result + '`\nend';
        }, { label: 'UUEncode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'uudecode',
        name: 'UUDecode',
        description: 'Decode UUEncoded text',
        category: 'encoding',
        keywords: ['uudecode', 'decode', 'unix'],
        inputs: [{ name: 'text', type: 'textarea', label: 'UUEncoded Input', placeholder: 'Paste UUEncoded content...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const decode = (c: string) => c === '`' ? 0 : c.charCodeAt(0) - 32;
            const lines = S(inputs.text).split(/\r?\n/).filter(l => !l.startsWith('begin') && !l.startsWith('end') && l.trim());
            const bytes: number[] = [];
            for (const line of lines) {
                const len = decode(line[0]);
                if (!/^[ -`]+$/.test(line) || len > 45 || len < 0 || line.length !== 1 + Math.ceil(len / 3) * 4) {
                    throw new Error('Invalid or truncated UUEncode line');
                }
                for (let i = 1, b = 0; b < len && i < line.length; i += 4, b += 3) {
                    const c1 = decode(line[i]), c2 = decode(line[i + 1] || '`'), c3 = decode(line[i + 2] || '`'), c4 = decode(line[i + 3] || '`');
                    if (b < len) bytes.push((c1 << 2) | (c2 >> 4));
                    if (b + 1 < len) bytes.push(((c2 & 15) << 4) | (c3 >> 2));
                    if (b + 2 < len) bytes.push(((c3 & 3) << 6) | c4);
                }
            }
            return decodeUtf8(Uint8Array.from(bytes));
        }, { label: 'UUDecode' }),
    },
    // ==================== QUOTED-PRINTABLE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'quoted-printable-encode',
        name: 'Quoted-Printable Encode',
        description: 'Encode text using Quoted-Printable (email standard)',
        category: 'encoding',
        keywords: ['quoted-printable', 'qp', 'encode', 'email'],
        inputs: [{ name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            let line = '';
            const lines: string[] = [];
            for (const byte of new TextEncoder().encode(S(inputs.text))) {
                const token = byte >= 33 && byte <= 126 && byte !== 61
                    ? String.fromCharCode(byte)
                    : '=' + byte.toString(16).toUpperCase().padStart(2, '0');
                if (line.length + token.length > 75) {
                    lines.push(line + '=');
                    line = '';
                }
                line += token;
            }
            return [...lines, line].join('\r\n');
        }, { label: 'QP Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'quoted-printable-decode',
        name: 'Quoted-Printable Decode',
        description: 'Decode Quoted-Printable text',
        category: 'encoding',
        keywords: ['quoted-printable', 'qp', 'decode', 'email'],
        inputs: [{ name: 'text', type: 'textarea', label: 'QP Encoded', placeholder: 'Enter QP-encoded text...', required: true }],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text).replace(/=\r?\n/g, '');
            const bytes: number[] = [];
            for (let i = 0; i < text.length; i++) {
                if (text[i] === '=') {
                    const hex = text.slice(i + 1, i + 3);
                    if (!/^[0-9a-f]{2}$/i.test(hex)) throw new Error('Invalid quoted-printable escape');
                    bytes.push(Number.parseInt(hex, 16));
                    i += 2;
                } else {
                    const byte = text.charCodeAt(i);
                    if (byte > 127) throw new Error('Expected ASCII quoted-printable input');
                    bytes.push(byte);
                }
            }
            return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(Uint8Array.from(bytes));
        }, { label: 'QP Decode' }),
    },
    // ==================== IMAGE ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'base64-image-viewer',
        name: 'Base64 Image Viewer',
        description: 'View an image from a Base64 string',
        category: 'encoding',
        keywords: ['base64', 'image', 'view', 'decode', 'picture'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'text',
                type: 'textarea',
                label: 'Base64 String',
                placeholder: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAE...',
                required: true,
                validation: {
                    required: true,
                    pattern: '^(data:image\\/[a-zA-Z]+;base64,)?[A-Za-z0-9+/=]+$',
                    message: 'Invalid Base64 string'
                }
            },
        ],
        execute: async (inputs) => {
            return wrapTool(() => {
                const input = S(inputs.text).trim();
                const uri = input.match(/^data:image\/([a-z]+);base64,(.*)$/i);
                const base64 = uri?.[2] ?? input;
                const bytes = atob(base64);
                let format: string;
                if (bytes.startsWith('\xff\xd8\xff')) format = 'jpeg';
                else if (bytes.startsWith('\x89PNG\r\n\x1a\n')) format = 'png';
                else if (/^GIF8[79]a/.test(bytes)) format = 'gif';
                else if (bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP') format = 'webp';
                else throw new Error('Expected Base64 for a PNG, JPEG, GIF, or WebP image');
                if (uri && uri[1].toLowerCase() !== format) throw new Error('Image type does not match the data URL');
                return { success: true, output: `data:image/${format};base64,${base64}`, metadata: { isImage: true } };
            });
        },
    },
    {
        execution: 'worker',
        id: 'image-to-base64',
        name: 'Image to Base64',
        description: 'Convert an image file to a Base64 string',
        category: 'encoding',
        keywords: ['image', 'base64', 'convert', 'encode'],
        recipeCompatible: false,
        inputs: [
            { fileMode: 'buffer',
                name: 'file',
                type: 'file',
                label: 'Image File',
                required: true,
                accept: 'image/*',
                maxSize: 5 * 1024 * 1024
            }
        ],
        execute: async (inputs) => wrapTool(async () => {
            const input = inputs.file;
            if (!input || typeof input !== 'object') {
                throw new Error('No file uploaded');
            }
            const file = input as { name: string; type: string; size: number; data: ArrayBuffer };
            if (!file.data || !(file.data instanceof ArrayBuffer)) {
                throw new Error('Invalid file data');
            }

            // Convert ArrayBuffer to Base64
            let binary = '';
            const bytes = new Uint8Array(file.data);
            const len = bytes.byteLength;
            for (let i = 0; i < len; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            const base64 = btoa(binary);

            // Output raw base64 without prefix
            return base64;
        }, { label: 'Convert to Base64' }),
    },
];

