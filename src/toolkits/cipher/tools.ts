/**
 * Cipher Toolkit - Tool definitions
 * Classical ciphers (Caesar, ROT13, Atbash, Vigenère, etc.) and Modern ciphers (AES, DES, RC4)
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool, delimiterOptions } from '@/core/helpers';
import { ClassicalCiphers } from './utils';
import { ModernCiphers } from './modern-ciphers';

/** Local hex decode helper to maintain toolkit self-containment */
function hexDecode(hex: string, delimiter: string = ' '): string {
    if (!hex) return '';
    const cleanHex = delimiter === 'none' ? hex : hex.split(delimiter).join('');
    const bytes = cleanHex.match(/.{1,2}/g) || [];
    return bytes.map(byte => String.fromCharCode(parseInt(byte, 16))).join('');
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
        description: 'Encrypt/decrypt using XOR stream cipher with multiple key formats',
        category: 'cipher',
        keywords: ['xor', 'stream', 'cipher', 'key', 'hex', 'binary', 'base64'],
        inputs: [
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
            let key = S(inputs.key);
            const format = S(inputs.keyFormat);
            const delimiter = S(inputs.keyDelimiter, ' ');

            switch (format) {
                case 'hex':
                    key = hexDecode(key, delimiter);
                    break;
                case 'decimal': {
                    // Parse comma or delimiter-separated decimal bytes
                    const delim = delimiter === 'none' ? ',' : delimiter;
                    const bytes = key.split(delim === ',' ? /[,\s]+/ : delim).map(s => parseInt(s.trim(), 10));
                    if (bytes.some(isNaN)) throw new Error('Invalid decimal byte values');
                    key = String.fromCharCode(...bytes);
                    break;
                }
                case 'binary': {
                    // Parse space-separated binary bytes (8-bit each)
                    const binBytes = key.split(/\s+/).filter(s => s.length > 0).map(s => parseInt(s, 2));
                    if (binBytes.some(isNaN)) throw new Error('Invalid binary byte values');
                    key = String.fromCharCode(...binBytes);
                    break;
                }
                case 'base64':
                    key = atob(key);
                    break;
                // 'text' is default - use key as-is
            }

            return ClassicalCiphers.xorCipher(S(inputs.text), key);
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
        description: 'Decrypt using Playfair cipher',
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
            { name: 'outputFormat', type: 'select', label: 'Output Format', defaultValue: 'hex', options: [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }, { label: 'Raw', value: 'raw' }] },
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
        name: 'RC4 Encrypt',
        description: 'Encrypt using RC4 stream cipher',
        category: 'cipher',
        keywords: ['rc4', 'encrypt', 'stream', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true, validation: { maxLength: 50000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true, validation: { maxLength: 256 } },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (if hex)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            let key = S(inputs.key);
            if (S(inputs.keyFormat) === 'hex') {
                key = hexDecode(key, S(inputs.keyDelimiter, ' '));
            }
            return ModernCiphers.rc4Encrypt(S(inputs.text), key);
        }, { label: 'RC4 Encrypt' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'rc4-decrypt',
        name: 'RC4 Decrypt',
        description: 'Decrypt using RC4 stream cipher',
        category: 'cipher',
        keywords: ['rc4', 'decrypt', 'stream', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter text to decrypt...', required: true, validation: { maxLength: 100000 } },
            { sensitive: true, name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true, validation: { maxLength: 256 } },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'utf8', options: [{ label: 'Text', value: 'utf8' }, { label: 'Hex', value: 'hex' }] },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (if hex)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            let key = S(inputs.key);
            if (S(inputs.keyFormat) === 'hex') {
                key = hexDecode(key, S(inputs.keyDelimiter, ' '));
            }
            return ModernCiphers.rc4Decrypt(S(inputs.text), key);
        }, { label: 'RC4 Decrypt' }),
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

            // English letter frequencies (approximate)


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
                return 'No letters found in input';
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
            outputLines.push(`Total: ${totalLetters}`);
            outputLines.push('Letter,Count,Freq%');

            for (const f of freqs) {
                outputLines.push(`${f.char},${f.count},${f.freq.toFixed(1)}`);
            }

            return outputLines.join('\n');
        }, { label: 'Frequency Analysis' }),
    },
    {
        primaryInput: 'text', inputKind: 'text',
        execution: 'worker',
        id: 'vigenere-analyzer',
        name: 'Vigenère Key Length Analyzer',
        description: 'Find probable key length using Kasiski examination and Index of Coincidence',
        category: 'cipher',
        keywords: ['vigenere', 'kasiski', 'key', 'length', 'ic', 'coincidence', 'ctf'],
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
                    const ic = sum / (n * (n - 1) / 26);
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

            // Sort by IC (higher is better, closer to ~1.73 for English)
            results.sort((a, b) => Math.abs(1.73 - a.ic) - Math.abs(1.73 - b.ic));

            const outputLines: string[] = [];
            outputLines.push('Length,IC,Confidence%');

            for (let i = 0; i < Math.min(10, results.length); i++) {
                const r = results[i];
                const confidence = Math.max(0, Math.min(100, 100 - Math.abs(1.73 - r.ic) * 50));
                outputLines.push(`${r.keyLen},${r.ic.toFixed(3)},${confidence.toFixed(0)}`);
            }

            return outputLines.join('\n');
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
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const matrixStr = S(inputs.matrix);

            // Parse matrix from string
            const parseMatrix = (str: string): number[][] => {
                const lines = str.trim().split('\n').filter(l => l.trim());
                return lines.map(line =>
                    line.trim().split(/[\s,]+/).map(n => parseInt(n, 10))
                );
            };

            const matrix = parseMatrix(matrixStr);

            // Validate matrix
            if (matrix.length === 0) {
                throw new Error('Matrix cannot be empty');
            }
            if (!matrix.every(row => row.length === matrix.length)) {
                throw new Error('Matrix must be square (e.g., 2x2 or 3x3)');
            }
            if (matrix.some(row => row.some(n => isNaN(n)))) {
                throw new Error('Matrix must contain only numbers');
            }

            return ClassicalCiphers.hillEncrypt(text, matrix);
        }, { label: 'Hill Cipher Encrypt' }),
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
        execute: async (inputs) => wrapTool(() => {
            const text = S(inputs.text);
            const matrixStr = S(inputs.matrix);

            // Parse matrix from string
            const parseMatrix = (str: string): number[][] => {
                const lines = str.trim().split('\n').filter(l => l.trim());
                return lines.map(line =>
                    line.trim().split(/[\s,]+/).map(n => parseInt(n, 10))
                );
            };

            const matrix = parseMatrix(matrixStr);

            // Validate matrix
            if (matrix.length === 0) {
                throw new Error('Matrix cannot be empty');
            }
            if (!matrix.every(row => row.length === matrix.length)) {
                throw new Error('Matrix must be square (e.g., 2x2 or 3x3)');
            }
            if (matrix.some(row => row.some(n => isNaN(n)))) {
                throw new Error('Matrix must contain only numbers');
            }

            return ClassicalCiphers.hillDecrypt(text, matrix);
        }, { label: 'Hill Cipher Decrypt' }),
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
        example: 'Type HELLO to get 8 5 12 12 15',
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
        example: 'Paste 8 5 12 12 15 to get HELLO',
        inputs: [
            { name: 'text', type: 'textarea', label: 'A1Z26 Encoded', placeholder: 'Enter numbers (e.g., 8 5 12 12 15)...', required: true, validation: { maxLength: 100000 } },
            { name: 'delimiter', type: 'select', label: 'Delimiter', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.a1z26Decode(S(inputs.text), S(inputs.delimiter, ' ')), { label: 'A1Z26 Decode' }),
    },
];
