import { artifactResult } from '@/core/presentation';
/**
 * Cipher Toolkit - Tool definitions
 * Classical ciphers (Caesar, ROT13, Atbash, Vigenère, etc.) and Modern ciphers (AES, DES, RC4)
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool, delimiterOptions, parseDelimiter } from '@/core/helpers';
import { ClassicalCiphers } from './utils';
import { ModernCiphers } from './modern-ciphers';

function strictHex(input: string, delimiter = ''): string {
    const separator = parseDelimiter(delimiter);
    const compact = (separator ? input.split(separator).join('') : input)
        .replace(/(?:0x|\\x)/gi, '').replace(/\s/g, '');
    if (!/^(?:[a-f0-9]{2})+$/i.test(compact)) throw new Error('Expected complete hexadecimal bytes');
    return compact;
}

function keyBytes(value: string, format: string, delimiter: string): Uint8Array {
    if (format === 'text') return new TextEncoder().encode(value);
    if (format === 'base64') return Uint8Array.from(atob(value), char => char.charCodeAt(0));
    if (format === 'hex') return Uint8Array.from(strictHex(value, delimiter).match(/../g)!, byte => Number.parseInt(byte, 16));
    const tokens = format === 'binary' ? value.trim().split(/\s+/) : value.trim().split(delimiter && delimiter !== ' ' ? delimiter : /[,\s]+/);
    return Uint8Array.from(tokens, token => {
        const clean = token.trim();
        if (format === 'binary' ? !/^[01]{8}$/.test(clean) : !/^\d{1,3}$/.test(clean) || Number(clean) > 255) {
            throw new Error('Expected a byte for each key value');
        }
        return Number.parseInt(clean, format === 'binary' ? 2 : 10);
    });
}

function parseHillMatrix(value: string): number[][] {
    return value.trim().split(/\r?\n/).filter(line => line.trim()).map(line =>
        line.trim().split(/[\s,]+/).map(token => {
            if (!/^[+-]?\d+$/.test(token) || !Number.isSafeInteger(Number(token))) throw new Error('Matrix entries must be integers');
            return Number(token);
        }));
}

export const cipherTools: Tool[] = [
    // Classical Ciphers
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'caesar-cipher',
        name: 'Caesar Cipher',
        description: 'Encrypt/decrypt using Caesar cipher with custom shift',
        category: 'cipher',
        keywords: ['caesar', 'shift', 'rot', 'cipher'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt/decrypt...', required: true, validation: { maxLength: 50000 } },
            { name: 'shift', type: 'number', label: 'Shift Amount', defaultValue: 3, min: -25, max: 25, validation: { min: -25, max: 25, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.caesar(S(inputs.text), N(inputs.shift, 3)), { label: 'Caesar Cipher' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'rot-cipher',
        name: 'ROT Cipher',
        description: 'Apply ROT cipher with presets (ROT5, ROT13, ROT18, ROT47) or custom shift',
        category: 'cipher',
        keywords: ['rot', 'rot5', 'rot13', 'rot18', 'rot47', 'caesar', 'cipher', 'shift'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encode/decode...', required: true, validation: { maxLength: 50000 } },
            {
                name: 'preset',
                type: 'select',
                label: 'Preset / Mode',
                defaultValue: 'rot13',
                options: [
                    { label: 'ROT13 (letters A-Z)', value: 'rot13' },
                    { label: 'ROT5 (digits 0-9)', value: 'rot5' },
                    { label: 'ROT18 (letters + digits)', value: 'rot18' },
                    { label: 'ROT47 (all printable ASCII)', value: 'rot47' },
                    { label: 'Custom (set shift below)', value: 'custom' },
                ],
            },
            {
                name: 'customShift',
                type: 'number',
                label: 'Custom Shift (for Custom mode)',
                defaultValue: 13,
                min: -100,
                max: 100,
                validation: { min: -100, max: 100, type: 'number' }
            },
            {
                name: 'charset',
                type: 'select',
                label: 'Character Set (for Custom mode)',
                defaultValue: 'letters',
                options: [
                    { label: 'Letters only (A-Z)', value: 'letters' },
                    { label: 'Digits only (0-9)', value: 'digits' },
                    { label: 'Letters + Digits', value: 'all' },
                    { label: 'All printable ASCII', value: 'printable' },
                ],
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const preset = S(inputs.preset, 'rot13');

            switch (preset) {
                case 'rot13':
                    return ClassicalCiphers.rot13(text);
                case 'rot5':
                    return ClassicalCiphers.rot5(text);
                case 'rot18':
                    return ClassicalCiphers.rot18(text);
                case 'rot47':
                    return ClassicalCiphers.rot47(text);
                case 'custom':
                    const shift = N(inputs.customShift, 13);
                    const charset = S(inputs.charset, 'letters') as 'letters' | 'digits' | 'printable' | 'all';
                    return ClassicalCiphers.rotN(text, shift, charset);
                default:
                    return ClassicalCiphers.rot13(text);
            }
        }, { label: 'ROT Cipher' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'atbash-cipher',
        name: 'Atbash Cipher',
        description: 'Apply Atbash cipher (A=Z, B=Y, etc.)',
        category: 'cipher',
        keywords: ['atbash', 'cipher', 'substitution'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to apply Atbash...', required: true, validation: { maxLength: 50000 } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.atbash(S(inputs.text)), { label: 'Atbash' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'vigenere-encrypt',
        name: 'Vigenère Encrypt',
        description: 'Encrypt using Vigenère cipher',
        category: 'cipher',
        keywords: ['vigenere', 'encrypt', 'key', 'cipher'],
        recipeCompatible: true,
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true, validation: { maxLength: 256, pattern: '^[a-zA-Z]+$', message: 'Key must contain only letters' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.vigenereEncrypt(S(inputs.text), S(inputs.key)), { label: 'Vigenère Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'vigenere-decrypt',
        name: 'Vigenère Decrypt',
        description: 'Decrypt using Vigenère cipher',
        category: 'cipher',
        keywords: ['vigenere', 'decrypt', 'key', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter text to decrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true, validation: { maxLength: 256, pattern: '^[a-zA-Z]+$', message: 'Key must contain only letters' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.vigenereDecrypt(S(inputs.text), S(inputs.key)), { label: 'Vigenère Decrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'rail-fence-encrypt',
        name: 'Rail Fence Encrypt',
        description: 'Encrypt using Rail Fence cipher',
        category: 'cipher',
        keywords: ['rail', 'fence', 'encrypt', 'transposition'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { name: 'rails', type: 'number', label: 'Number of Rails', defaultValue: 3, min: 2, max: 10, validation: { min: 2, max: 10, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.railFenceEncrypt(S(inputs.text), N(inputs.rails, 3)), { label: 'Rail Fence Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'rail-fence-decrypt',
        name: 'Rail Fence Decrypt',
        description: 'Decrypt using Rail Fence cipher',
        category: 'cipher',
        keywords: ['rail', 'fence', 'decrypt', 'transposition'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter text to decrypt...', required: true, validation: { maxLength: 50000 } },
            { name: 'rails', type: 'number', label: 'Number of Rails', defaultValue: 3, min: 2, max: 10, validation: { min: 2, max: 10, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.railFenceDecrypt(S(inputs.text), N(inputs.rails, 3)), { label: 'Rail Fence Decrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'columnar-transposition-encrypt',
        name: 'Columnar Transposition Encrypt',
        description: 'Encrypt using Columnar Transposition cipher',
        category: 'cipher',
        keywords: ['columnar', 'transposition', 'encrypt', 'grid'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter alphabetic key...', required: true, validation: { maxLength: 256 } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.columnarTranspositionEncrypt(S(inputs.text), S(inputs.key)), { label: 'Columnar Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'columnar-transposition-decrypt',
        name: 'Columnar Transposition Decrypt',
        description: 'Decrypt using Columnar Transposition cipher',
        category: 'cipher',
        keywords: ['columnar', 'transposition', 'decrypt', 'grid'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter text to decrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter alphabetic key...', required: true, validation: { maxLength: 256 } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.columnarTranspositionDecrypt(S(inputs.text), S(inputs.key)), { label: 'Columnar Decrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xor-cipher',
        name: 'XOR Cipher',
        description: 'Apply repeating-key XOR to local data. Encode text to hex or decode hex to UTF-8.',
        category: 'cipher',
        keywords: ['xor', 'stream', 'cipher', 'key', 'hex', 'binary', 'base64'],
        inputs: [
            { name: 'direction', type: 'select', label: 'Operation', defaultValue: 'encode', options: [
                { label: 'Text to hex', value: 'encode' }, { label: 'Hex to UTF-8', value: 'decode' },
            ] },
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt/decrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter XOR key...', required: true, validation: { maxLength: 256 } },
            {
                name: 'keyFormat',
                type: 'select',
                label: 'Key Format',
                defaultValue: 'text',
                options: [
                    { label: 'UTF-8 (Text)', value: 'text' },
                    { label: 'Hexadecimal', value: 'hex' },
                    { label: 'Decimal (comma-separated)', value: 'decimal' },
                    { label: 'Binary (space-separated)', value: 'binary' },
                    { label: 'Base64', value: 'base64' }
                ]
            },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (hex/decimal)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            const key = keyBytes(S(inputs.key), S(inputs.keyFormat, 'text'), parseDelimiter(S(inputs.keyDelimiter, ' ')));
            if (!key.length) throw new Error('Enter a key');
            const decode = inputs.direction === 'decode';
            const input = S(inputs.text);
            const bytes = decode
                ? Uint8Array.from(strictHex(input).match(/../g)!, byte => Number.parseInt(byte, 16))
                : new TextEncoder().encode(input);
            const output = bytes.map((byte, index) => byte ^ key[index % key.length]);
            return decode ? new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(output)
                : Array.from(output, byte => byte.toString(16).padStart(2, '0')).join('');
        }, { label: 'XOR Cipher' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'playfair-encrypt',
        name: 'Playfair Encrypt',
        description: 'Encrypt using Playfair cipher',
        category: 'cipher',
        keywords: ['playfair', 'encrypt', 'digraph', 'matrix'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter alphabetic key...', required: true, validation: { maxLength: 100, pattern: '^[a-zA-Z]+$', message: 'Key must contain only letters' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.playfairEncrypt(S(inputs.text), S(inputs.key)), { label: 'Playfair Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'playfair-decrypt',
        name: 'Playfair Decrypt',
        description: 'Decrypt Playfair letter pairs, including any filler letters present in the plaintext.',
        category: 'cipher',
        keywords: ['playfair', 'decrypt', 'digraph', 'matrix'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter text to decrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter alphabetic key...', required: true, validation: { maxLength: 100, pattern: '^[a-zA-Z]+$', message: 'Key must contain only letters' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.playfairDecrypt(S(inputs.text), S(inputs.key)), { label: 'Playfair Decrypt' }),
    },
    // Modern Ciphers
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'aes-encrypt',
        manualByDefault: true,
        name: 'AES Encrypt',
        description: 'Encrypt using AES (Advanced Encryption Standard)',
        category: 'cipher',
        keywords: ['aes', 'encrypt', 'advanced', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true, validation: { maxLength: 256 } },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'CBC', options: [
                    { label: 'CBC', value: 'CBC' }, { label: 'ECB', value: 'ECB' }, { label: 'CFB', value: 'CFB' }, { label: 'OFB', value: 'OFB' }, { label: 'CTR', value: 'CTR' },
                ]
            },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'iv', type: 'text', label: 'IV (leave empty for auto)', placeholder: 'Initialization vector (hex)...' },
            { name: 'ivFormat', type: 'select', label: 'IV Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'UTF-8', value: 'utf8' }] },
            { name: 'outputFormat', type: 'select', label: 'Output Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }, { label: 'Base64 (legacy)', value: 'raw' }] },
            { name: 'padding', type: 'select', label: 'Padding', defaultValue: 'Pkcs7', options: [
                { label: 'PKCS#7', value: 'Pkcs7' }, { label: 'No Padding', value: 'NoPadding' }, { label: 'Zero Padding', value: 'ZeroPadding' },
            ] },
        ],
        execute: async (inputs) => wrapTool(() => {
            return ModernCiphers.aesEncrypt(S(inputs.text), S(inputs.key), {
                mode: S(inputs.mode, 'CBC'),
                keyFormat: S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8',
                iv: S(inputs.iv) || undefined,
                ivFormat: S(inputs.ivFormat, 'hex') as 'hex' | 'utf8',
                outputFormat: S(inputs.outputFormat, 'hex') as 'hex' | 'base64' | 'raw',
                padding: S(inputs.padding, 'Pkcs7'),
            });
        }, { label: 'AES Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'aes-decrypt',
        name: 'AES Decrypt',
        description: 'Decrypt using AES (Advanced Encryption Standard)',
        category: 'cipher',
        keywords: ['aes', 'decrypt', 'advanced', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter ciphertext (hex, base64, or raw)...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true, validation: { maxLength: 256 } },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'CBC', options: [
                    { label: 'CBC', value: 'CBC' }, { label: 'ECB', value: 'ECB' }, { label: 'CFB', value: 'CFB' }, { label: 'OFB', value: 'OFB' }, { label: 'CTR', value: 'CTR' },
                ]
            },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'iv', type: 'text', label: 'IV', placeholder: 'Initialization vector (hex)...' },
            { name: 'ivFormat', type: 'select', label: 'IV Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'UTF-8', value: 'utf8' }] },
            { name: 'inputFormat', type: 'select', label: 'Input Format', defaultValue: 'raw', options: [{ label: 'Auto-detect', value: 'raw' }, { label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
            { name: 'padding', type: 'select', label: 'Padding', defaultValue: 'Pkcs7', options: [
                { label: 'PKCS#7', value: 'Pkcs7' }, { label: 'No Padding', value: 'NoPadding' }, { label: 'Zero Padding', value: 'ZeroPadding' },
            ] },
        ],
        execute: async (inputs) => wrapTool(() => {
            return ModernCiphers.aesDecrypt(S(inputs.text), S(inputs.key), {
                mode: S(inputs.mode, 'CBC'),
                keyFormat: S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8',
                iv: S(inputs.iv) || undefined,
                ivFormat: S(inputs.ivFormat, 'hex') as 'hex' | 'utf8',
                inputFormat: S(inputs.inputFormat, 'raw') as 'hex' | 'base64' | 'raw',
                padding: S(inputs.padding, 'Pkcs7'),
            });
        }, { label: 'AES Decrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'des-encrypt',
        manualByDefault: true,
        name: 'DES Encrypt',
        description: 'Encrypt using DES (Data Encryption Standard)',
        category: 'cipher',
        keywords: ['des', 'encrypt', 'data', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true, validation: { maxLength: 256 } },
            { name: 'mode', type: 'select', label: 'Mode', defaultValue: 'CBC', options: [{ label: 'CBC', value: 'CBC' }, { label: 'ECB', value: 'ECB' }] },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'iv', type: 'text', label: 'IV (leave empty for auto)', placeholder: 'Initialization vector (hex)...' },
            { name: 'outputFormat', type: 'select', label: 'Output Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
        ],
        execute: async (inputs) => wrapTool(() => {
            return ModernCiphers.desEncrypt(S(inputs.text), S(inputs.key), {
                mode: S(inputs.mode, 'CBC'),
                keyFormat: S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8',
                iv: S(inputs.iv) || undefined,
                outputFormat: S(inputs.outputFormat, 'hex') as 'hex' | 'base64' | 'raw',
            });
        }, { label: 'DES Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'des-decrypt',
        name: 'DES Decrypt',
        description: 'Decrypt using DES (Data Encryption Standard)',
        category: 'cipher',
        keywords: ['des', 'decrypt', 'data', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter ciphertext...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true, validation: { maxLength: 256 } },
            { name: 'mode', type: 'select', label: 'Mode', defaultValue: 'CBC', options: [{ label: 'CBC', value: 'CBC' }, { label: 'ECB', value: 'ECB' }] },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'iv', type: 'text', label: 'IV', placeholder: 'Initialization vector (hex)...' },
            { name: 'inputFormat', type: 'select', label: 'Input Format', defaultValue: 'raw', options: [{ label: 'Auto-detect', value: 'raw' }, { label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
        ],
        execute: async (inputs) => wrapTool(() => {
            return ModernCiphers.desDecrypt(S(inputs.text), S(inputs.key), {
                mode: S(inputs.mode, 'CBC'),
                keyFormat: S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8',
                iv: S(inputs.iv) || undefined,
                inputFormat: S(inputs.inputFormat, 'raw') as 'hex' | 'base64' | 'raw',
            });
        }, { label: 'DES Decrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'rc4-encrypt',
        manualByDefault: true,
        name: 'RC4 Encrypt',
        description: 'RC4 encryption for legacy compatibility. Avoid for new data.',
        category: 'cipher',
        keywords: ['rc4', 'encrypt', 'stream', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true, validation: { maxLength: 256 } },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Legacy passphrase', value: 'utf8' }, { label: 'Raw hex key', value: 'hex' }, { label: 'Raw UTF-8 key', value: 'raw-utf8' }] },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (if hex)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            const raw = S(inputs.keyFormat, 'utf8');
            const format = raw === 'hex' ? 'hex' : raw === 'raw-utf8' ? 'raw-utf8' : 'passphrase';
            const key = format === 'hex' ? strictHex(S(inputs.key), S(inputs.keyDelimiter, ' ')) : S(inputs.key);
            return ModernCiphers.rc4Encrypt(S(inputs.text), key, format);
        }, { label: 'RC4 Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'rc4-decrypt',
        name: 'RC4 Decrypt',
        description: 'Decode legacy RC4 ciphertext from Base64.',
        category: 'cipher',
        keywords: ['rc4', 'decrypt', 'stream', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter text to decrypt...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true, validation: { maxLength: 256 } },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Legacy passphrase', value: 'utf8' }, { label: 'Raw hex key', value: 'hex' }, { label: 'Raw UTF-8 key', value: 'raw-utf8' }] },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (if hex)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            const raw = S(inputs.keyFormat, 'utf8');
            const format = raw === 'hex' ? 'hex' : raw === 'raw-utf8' ? 'raw-utf8' : 'passphrase';
            const key = format === 'hex' ? strictHex(S(inputs.key), S(inputs.keyDelimiter, ' ')) : S(inputs.key);
            return ModernCiphers.rc4Decrypt(S(inputs.text), key, format);
        }, { label: 'RC4 Decrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'triple-des-encrypt',
        manualByDefault: true,
        name: 'Triple DES Encrypt',
        description: 'Encrypt using Triple DES (3DES, EDE). Use a 24-byte key for full 192-bit strength.',
        category: 'cipher',
        keywords: ['3des', 'triple des', 'tdes', 'encrypt', 'des', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter 24-byte key...', required: true, validation: { maxLength: 256 } },
            { name: 'mode', type: 'select', label: 'Mode', defaultValue: 'CBC', options: [{ label: 'CBC', value: 'CBC' }, { label: 'ECB', value: 'ECB' }] },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'iv', type: 'text', label: 'IV (leave empty for auto)', placeholder: 'Initialization vector (hex)...' },
            { name: 'outputFormat', type: 'select', label: 'Output Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
        ],
        execute: async (inputs) => wrapTool(() => ModernCiphers.tripleDesEncrypt(S(inputs.text), S(inputs.key), {
            mode: S(inputs.mode, 'CBC'),
            keyFormat: S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8',
            iv: S(inputs.iv) || undefined,
            outputFormat: S(inputs.outputFormat, 'hex') as 'hex' | 'base64' | 'raw',
        }), { label: 'Triple DES Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'triple-des-decrypt',
        name: 'Triple DES Decrypt',
        description: 'Decrypt using Triple DES (3DES, EDE)',
        category: 'cipher',
        keywords: ['3des', 'triple des', 'tdes', 'decrypt', 'des', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter ciphertext...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true, validation: { maxLength: 256 } },
            { name: 'mode', type: 'select', label: 'Mode', defaultValue: 'CBC', options: [{ label: 'CBC', value: 'CBC' }, { label: 'ECB', value: 'ECB' }] },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'iv', type: 'text', label: 'IV', placeholder: 'Initialization vector (hex)...' },
            { name: 'inputFormat', type: 'select', label: 'Input Format', defaultValue: 'raw', options: [{ label: 'Auto-detect', value: 'raw' }, { label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }] },
        ],
        execute: async (inputs) => wrapTool(() => ModernCiphers.tripleDesDecrypt(S(inputs.text), S(inputs.key), {
            mode: S(inputs.mode, 'CBC'),
            keyFormat: S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8',
            iv: S(inputs.iv) || undefined,
            inputFormat: S(inputs.inputFormat, 'raw') as 'hex' | 'base64' | 'raw',
        }), { label: 'Triple DES Decrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'rabbit-encrypt',
        manualByDefault: true,
        name: 'Rabbit Encrypt',
        description: 'Encrypt using the Rabbit stream cipher (16-byte key, 8-byte IV). Compatible with CyberChef Rabbit.',
        category: 'cipher',
        keywords: ['rabbit', 'encrypt', 'stream', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key (16 bytes)', placeholder: 'Enter 16-byte key...', required: true, validation: { maxLength: 256 } },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'iv', type: 'text', label: 'IV (leave empty for auto)', placeholder: 'Initialization vector (hex, 8 bytes)...' },
            { name: 'outputFormat', type: 'select', label: 'Output Format', defaultValue: 'base64', options: [{ label: 'Base64', value: 'base64' }, { label: 'Hex', value: 'hex' }] },
        ],
        execute: async (inputs) => wrapTool(() => ModernCiphers.rabbitEncrypt(S(inputs.text), S(inputs.key), {
            keyFormat: S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8',
            iv: S(inputs.iv) || undefined,
            outputFormat: S(inputs.outputFormat, 'base64') as 'hex' | 'base64' | 'raw',
        }), { label: 'Rabbit Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'rabbit-decrypt',
        name: 'Rabbit Decrypt',
        description: 'Decrypt Rabbit stream-cipher ciphertext (16-byte key, 8-byte IV). Compatible with CyberChef Rabbit.',
        category: 'cipher',
        keywords: ['rabbit', 'decrypt', 'stream', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter ciphertext...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key (16 bytes)', placeholder: 'Enter decryption key...', required: true, validation: { maxLength: 256 } },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'iv', type: 'text', label: 'IV', placeholder: 'Initialization vector (hex, 8 bytes)...' },
            { name: 'inputFormat', type: 'select', label: 'Input Format', defaultValue: 'base64', options: [{ label: 'Base64', value: 'base64' }, { label: 'Auto-detect', value: 'raw' }, { label: 'Hex', value: 'hex' }] },
        ],
        execute: async (inputs) => wrapTool(() => ModernCiphers.rabbitDecrypt(S(inputs.text), S(inputs.key), {
            keyFormat: S(inputs.keyFormat, 'utf8') as 'hex' | 'utf8',
            iv: S(inputs.iv) || undefined,
            inputFormat: S(inputs.inputFormat, 'base64') as 'hex' | 'base64' | 'raw',
        }), { label: 'Rabbit Decrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'openssl-encrypt',
        manualByDefault: true,
        name: 'OpenSSL Encrypt',
        description: 'Encrypt in OpenSSL enc format (Salted__, AES-256-CBC, EVP_BytesToKey/MD5), base64 output. Compatible with `openssl enc -aes-256-cbc -salt -pass pass:<password>`.',
        category: 'cipher',
        keywords: ['openssl', 'enc', 'salted', 'aes', 'evp', 'passphrase', 'encrypt'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Passphrase', placeholder: 'Enter passphrase...', required: true, validation: { maxLength: 256 } },
            { name: 'salt', type: 'text', label: 'Salt (hex, leave empty for random)', placeholder: '8-byte salt as hex...', validation: { maxLength: 64 } },
        ],
        execute: async (inputs) => wrapTool(() => ModernCiphers.opensslEncrypt(S(inputs.text), S(inputs.key), S(inputs.salt) || undefined), { label: 'OpenSSL Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'openssl-decrypt',
        name: 'OpenSSL Decrypt',
        description: 'Decrypt OpenSSL enc salted ciphertext (base64, AES-256-CBC, EVP_BytesToKey/MD5) with a passphrase.',
        category: 'cipher',
        keywords: ['openssl', 'enc', 'salted', 'aes', 'evp', 'passphrase', 'decrypt'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text (Base64)', placeholder: 'Enter base64 OpenSSL ciphertext...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Passphrase', placeholder: 'Enter passphrase...', required: true, validation: { maxLength: 256 } },
        ],
        execute: async (inputs) => wrapTool(() => ModernCiphers.opensslDecrypt(S(inputs.text), S(inputs.key)), { label: 'OpenSSL Decrypt' }),
    },
    // ==================== CTF / CRYPTO ANALYSIS ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'caesar-brute-force',
        name: 'Caesar/ROT Brute Force',
        description: 'Try all 26 Caesar cipher shifts and display results',
        category: 'cipher',
        keywords: ['caesar', 'brute', 'force', 'rot', 'all', 'shifts', 'ctf', 'crack'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter ciphertext to brute force...', required: true, validation: { maxLength: 10000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const results: string[] = [];

            for (let shift = 1; shift <= 25; shift++) {
                const decoded = ClassicalCiphers.caesar(text, -shift);
                results.push(`ROT${shift.toString().padStart(2, ' ')}: ${decoded}`);
            }

            return results.join('\n');
        }, { label: 'Caesar Brute Force' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'xor-brute-force',
        name: 'XOR Single-Byte Brute Force',
        description: 'Try all 256 single-byte XOR keys and score by printability',
        category: 'cipher',
        keywords: ['xor', 'brute', 'force', 'single', 'byte', 'ctf', 'crack', 'key'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text (Hex)', placeholder: 'Enter hex-encoded ciphertext...', required: true, validation: { maxLength: 10000 } },
            { name: 'showTop', type: 'number', label: 'Show Top Results', defaultValue: 10, min: 1, max: 50, validation: { min: 1, max: 50, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const hexInput = S(inputs.text).replace(/\s+/g, '');
            const showTop = N(inputs.showTop, 10);

            if (!/^[0-9a-fA-F]+$/.test(hexInput)) {
                throw new Error('Input must be valid hexadecimal');
            }

            // Convert hex to bytes
            const bytes: number[] = [];
            for (let i = 0; i < hexInput.length; i += 2) {
                bytes.push(parseInt(hexInput.substring(i, i + 2), 16));
            }

            interface Result {
                key: number;
                text: string;
                score: number;
            }

            const results: Result[] = [];

            for (let key = 0; key <= 255; key++) {
                const decoded = bytes.map(b => b ^ key);
                const text = String.fromCharCode(...decoded);

                // Score by printable ASCII characters and common English letters
                let score = 0;
                for (const char of text) {
                    const code = char.charCodeAt(0);
                    if (code >= 32 && code <= 126) score += 1; // Printable
                    if (/[etaoinshrdlu ]/i.test(char)) score += 2; // Common English
                }

                results.push({ key, text, score });
            }

            // Sort by score descending
            results.sort((a, b) => b.score - a.score);

            const outputLines: string[] = [];

            for (let i = 0; i < Math.min(showTop, results.length); i++) {
                const r = results[i];
                const keyHex = r.key.toString(16).padStart(2, '0').toUpperCase();
                const preview = r.text.substring(0, 60).replace(/[\x00-\x1f\x7f-\xff]/g, '.');
                outputLines.push(`0x${keyHex}: ${preview}${r.text.length > 60 ? '...' : ''}`);
            }

            return outputLines.join('\n');
        }, { label: 'XOR Brute Force' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'frequency-analysis',
        name: 'Frequency Analysis',
        description: 'Analyze letter frequencies for breaking substitution ciphers',
        category: 'cipher',
        keywords: ['frequency', 'analysis', 'substitution', 'cipher', 'ctf', 'cryptanalysis'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Ciphertext', placeholder: 'Enter text to analyze...', required: true, validation: { maxLength: 50000 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text).toUpperCase();

            // Count letters
            const counts: Record<string, number> = {};
            let totalLetters = 0;

            for (const char of text) {
                if (/[A-Z]/.test(char)) {
                    counts[char] = (counts[char] || 0) + 1;
                    totalLetters++;
                }
            }

            if (totalLetters === 0) {
                throw new Error('Input must contain at least one letter');
            }

            // Calculate frequencies and sort
            const freqs = Object.entries(counts)
                .map(([char, count]) => ({
                    char,
                    count,
                    freq: (count / totalLetters) * 100
                }))
                .sort((a, b) => b.freq - a.freq);

            const outputLines: string[] = [];
            outputLines.push('Letter,Count,Freq%');

            for (const f of freqs) {
                outputLines.push(`${f.char},${f.count},${f.freq.toFixed(1)}`);
            }

            return artifactResult(outputLines.join('\n'), 'Letter frequencies', { 'Letters counted': totalLetters });
        }, { label: 'Frequency Analysis' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'vigenere-analyzer',
        name: 'Vigenère Key Length Analyzer',
        description: 'Compare candidate lengths using the index of coincidence',
        category: 'cipher',
        keywords: ['vigenere', 'key', 'length', 'ic', 'coincidence', 'ctf'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Ciphertext', placeholder: 'Enter Vigenère ciphertext...', required: true, validation: { maxLength: 50000 } },
            { name: 'maxKeyLen', type: 'number', label: 'Max Key Length to Test', defaultValue: 20, min: 2, max: 50, validation: { min: 2, max: 50, type: 'number' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text).toUpperCase().replace(/[^A-Z]/g, '');
            const maxKeyLen = N(inputs.maxKeyLen, 20);

            if (text.length < 20) {
                throw new Error('Text too short for reliable analysis (need at least 20 characters)');
            }

            // Calculate Index of Coincidence for given key length
            function calcIC(text: string, keyLen: number): number {
                const icValues: number[] = [];

                for (let i = 0; i < keyLen; i++) {
                    let subtext = '';
                    for (let j = i; j < text.length; j += keyLen) {
                        subtext += text[j];
                    }

                    if (subtext.length < 2) continue;

                    const counts: Record<string, number> = {};
                    for (const c of subtext) {
                        counts[c] = (counts[c] || 0) + 1;
                    }

                    let sum = 0;
                    for (const count of Object.values(counts)) {
                        sum += count * (count - 1);
                    }

                    const n = subtext.length;
                    const ic = (sum * 26) / (n * (n - 1));
                    icValues.push(ic);
                }

                return icValues.length > 0
                    ? icValues.reduce((a, b) => a + b, 0) / icValues.length
                    : 0;
            }

            // Test each key length
            interface KeyLengthResult {
                keyLen: number;
                ic: number;
            }

            const results: KeyLengthResult[] = [];

            for (let keyLen = 1; keyLen <= Math.min(maxKeyLen, Math.floor(text.length / 3)); keyLen++) {
                const ic = calcIC(text, keyLen);
                results.push({ keyLen, ic });
            }

            // Rank by distance from the expected scaled index for English text.
            results.sort((a, b) => Math.abs(1.73 - a.ic) - Math.abs(1.73 - b.ic));

            const outputLines: string[] = [];
            outputLines.push('Length,IC,MatchScore');

            for (let i = 0; i < Math.min(10, results.length); i++) {
                const r = results[i];
                const matchScore = Math.max(0, 100 - Math.abs(1.73 - r.ic) * 50);
                outputLines.push(`${r.keyLen},${r.ic.toFixed(3)},${matchScore.toFixed(0)}`);
            }

            return artifactResult(outputLines.join('\n'), 'Candidate key lengths', {
                'Letters counted': text.length,
                'Match score': 'A score from 0 to 100 based on proximity to the expected index for English.',
            });
        }, { label: 'Vigenère Analyzer' }),
    },
    // ==================== POLYBIUS SQUARE CIPHER ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'polybius-encode',
        name: 'Polybius Square Encode',
        description: 'Encode using Polybius Square cipher (5x5 grid, A-Z without J)',
        category: 'cipher',
        keywords: ['polybius', 'square', 'grid', 'encode', 'classical', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encode...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key (optional)', placeholder: 'Leave empty for standard ABCDEFGHIKLMNOPQRSTUVWXYZ', validation: { maxLength: 25, pattern: '^[a-zA-Z]*$', message: 'Key must contain only letters' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.polybiusEncode(S(inputs.text), S(inputs.key, '')), { label: 'Polybius Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'polybius-decode',
        name: 'Polybius Square Decode',
        description: 'Decode using Polybius Square cipher (pairs of digits 1-5)',
        category: 'cipher',
        keywords: ['polybius', 'square', 'grid', 'decode', 'classical', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encoded Text', placeholder: 'Enter pairs of digits (e.g., 23 15 31 31 34)...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key (optional)', placeholder: 'Leave empty for standard ABCDEFGHIKLMNOPQRSTUVWXYZ', validation: { maxLength: 25, pattern: '^[a-zA-Z]*$', message: 'Key must contain only letters' } },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.polybiusDecode(S(inputs.text), S(inputs.key, '')), { label: 'Polybius Decode' }),
    },
    // ==================== HILL CIPHER ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hill-cipher-encrypt',
        name: 'Hill Cipher Encrypt',
        description: 'Encrypt using Hill cipher with a key matrix (2x2 or 3x3). Matrix must be invertible in mod 26.',
        category: 'cipher',
        keywords: ['hill', 'cipher', 'matrix', 'encrypt', 'linear', 'algebra', 'classical'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt (A-Z only)...', required: true, validation: { maxLength: 50000 } },
            { name: 'matrix', type: 'textarea', label: 'Key Matrix', placeholder: 'Enter matrix rows separated by newlines.\nExample 2x2:\n3 2\n5 7\n\nExample 3x3:\n6 24 1\n13 16 10\n20 17 15', required: true },
        ],
        execute: async (inputs) => wrapTool(() =>
            ClassicalCiphers.hillEncrypt(S(inputs.text), parseHillMatrix(S(inputs.matrix)))),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'hill-cipher-decrypt',
        name: 'Hill Cipher Decrypt',
        description: 'Decrypt using Hill cipher with a key matrix (2x2 or 3x3). Matrix must be invertible in mod 26.',
        category: 'cipher',
        keywords: ['hill', 'cipher', 'matrix', 'decrypt', 'linear', 'algebra', 'classical'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter text to decrypt (A-Z only)...', required: true, validation: { maxLength: 50000 } },
            { name: 'matrix', type: 'textarea', label: 'Key Matrix', placeholder: 'Enter the SAME matrix used for encryption.\nExample 2x2:\n3 2\n5 7', required: true },
        ],
        execute: async (inputs) => wrapTool(() =>
            ClassicalCiphers.hillDecrypt(S(inputs.text), parseHillMatrix(S(inputs.matrix)))),
    },
    // ==================== A1Z26 CIPHER ====================
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'a1z26-encode',
        name: 'A1Z26 Encode',
        description: 'Encode text using A1Z26 cipher (A=1, B=2, ..., Z=26)',
        category: 'cipher',
        keywords: ['a1z26', 'a1', 'z26', 'encode', 'alphabet', 'number', 'cipher', 'letter', 'position'],
        example: 'HELLO gives 8 5 12 12 15 with spaces or 0805121215 with no delimiter.',
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encode (e.g., HELLO)...', required: true, validation: { maxLength: 50000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.a1z26Encode(S(inputs.text), S(inputs.delimiter, ' ')), { label: 'A1Z26 Encode' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'a1z26-decode',
        name: 'A1Z26 Decode',
        description: 'Decode A1Z26 cipher (1=A, 2=B, ..., 26=Z) back to text',
        category: 'cipher',
        keywords: ['a1z26', 'a1', 'z26', 'decode', 'alphabet', 'number', 'cipher', 'letter', 'position'],
        example: 'Paste 8 5 12 12 15 with spaces or 0805121215 with no delimiter.',
        inputs: [
            { name: 'text', type: 'textarea', label: 'A1Z26 Encoded', placeholder: 'Enter numbers (e.g., 8 5 12 12 15)...', required: true, validation: { maxLength: 100000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.a1z26Decode(S(inputs.text), S(inputs.delimiter, ' ')), { label: 'A1Z26 Decode' }),
    },
];
