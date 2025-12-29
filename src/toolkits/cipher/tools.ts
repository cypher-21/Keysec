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
        id: 'caesar-cipher',
        name: 'Caesar Cipher',
        description: 'Encrypt/decrypt using Caesar cipher with custom shift',
        category: 'cipher',
        keywords: ['caesar', 'shift', 'rot', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt/decrypt...', required: true },
            { name: 'shift', type: 'number', label: 'Shift Amount', defaultValue: 3, min: -25, max: 25 },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.caesar(S(inputs.text), N(inputs.shift, 3)), { label: 'Caesar Cipher' }),
    },
    {
        id: 'rot-cipher',
        name: 'ROT Cipher',
        description: 'Apply ROT cipher with presets (ROT5, ROT13, ROT18, ROT47) or custom shift',
        category: 'cipher',
        keywords: ['rot', 'rot5', 'rot13', 'rot18', 'rot47', 'caesar', 'cipher', 'shift'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encode/decode...', required: true },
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
                    return `🔄 ROT13 (shift 13, letters only):\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${ClassicalCiphers.rot13(text)}\n\n💡 Same operation encodes and decodes`;
                case 'rot5':
                    return `🔢 ROT5 (shift 5, digits only):\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${ClassicalCiphers.rot5(text)}\n\n💡 Same operation encodes and decodes`;
                case 'rot18':
                    return `🔤 ROT18 (ROT13 letters + ROT5 digits):\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${ClassicalCiphers.rot18(text)}\n\n💡 Same operation encodes and decodes`;
                case 'rot47':
                    return `📝 ROT47 (shift 47, all printable ASCII):\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${ClassicalCiphers.rot47(text)}\n\n💡 Same operation encodes and decodes`;
                case 'custom':
                    const shift = N(inputs.customShift, 13);
                    const charset = S(inputs.charset, 'letters') as 'letters' | 'digits' | 'printable' | 'all';
                    const charsetLabel = charset === 'letters' ? 'letters' :
                        charset === 'digits' ? 'digits' :
                            charset === 'all' ? 'letters + digits' :
                                'all printable ASCII';
                    return `⚙️ Custom ROT (shift ${shift}, ${charsetLabel}):\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${ClassicalCiphers.rotN(text, shift, charset)}\n\n💡 Use shift -${shift} to decode`;
                default:
                    return ClassicalCiphers.rot13(text);
            }
        }, { label: 'ROT Cipher' }),
    },
    {
        id: 'atbash-cipher',
        name: 'Atbash Cipher',
        description: 'Apply Atbash cipher (A=Z, B=Y, etc.)',
        category: 'cipher',
        keywords: ['atbash', 'cipher', 'substitution'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to apply Atbash...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.atbash(S(inputs.text)), { label: 'Atbash' }),
    },
    {
        id: 'vigenere-encrypt',
        name: 'Vigenère Encrypt',
        description: 'Encrypt using Vigenère cipher',
        category: 'cipher',
        keywords: ['vigenere', 'encrypt', 'key', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.vigenereEncrypt(S(inputs.text), S(inputs.key)), { label: 'Vigenère Encrypt' }),
    },
    {
        id: 'vigenere-decrypt',
        name: 'Vigenère Decrypt',
        description: 'Decrypt using Vigenère cipher',
        category: 'cipher',
        keywords: ['vigenere', 'decrypt', 'key', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter text to decrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.vigenereDecrypt(S(inputs.text), S(inputs.key)), { label: 'Vigenère Decrypt' }),
    },
    {
        id: 'rail-fence-encrypt',
        name: 'Rail Fence Encrypt',
        description: 'Encrypt using Rail Fence cipher',
        category: 'cipher',
        keywords: ['rail', 'fence', 'encrypt', 'transposition'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt...', required: true },
            { name: 'rails', type: 'number', label: 'Number of Rails', defaultValue: 3, min: 2, max: 10 },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.railFenceEncrypt(S(inputs.text), N(inputs.rails, 3)), { label: 'Rail Fence Encrypt' }),
    },
    {
        id: 'rail-fence-decrypt',
        name: 'Rail Fence Decrypt',
        description: 'Decrypt using Rail Fence cipher',
        category: 'cipher',
        keywords: ['rail', 'fence', 'decrypt', 'transposition'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter text to decrypt...', required: true },
            { name: 'rails', type: 'number', label: 'Number of Rails', defaultValue: 3, min: 2, max: 10 },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.railFenceDecrypt(S(inputs.text), N(inputs.rails, 3)), { label: 'Rail Fence Decrypt' }),
    },
    {
        id: 'columnar-transposition-encrypt',
        name: 'Columnar Transposition Encrypt',
        description: 'Encrypt using Columnar Transposition cipher',
        category: 'cipher',
        keywords: ['columnar', 'transposition', 'encrypt', 'grid'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter alphabetic key...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.columnarTranspositionEncrypt(S(inputs.text), S(inputs.key)), { label: 'Columnar Encrypt' }),
    },
    {
        id: 'columnar-transposition-decrypt',
        name: 'Columnar Transposition Decrypt',
        description: 'Decrypt using Columnar Transposition cipher',
        category: 'cipher',
        keywords: ['columnar', 'transposition', 'decrypt', 'grid'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter text to decrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter alphabetic key...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.columnarTranspositionDecrypt(S(inputs.text), S(inputs.key)), { label: 'Columnar Decrypt' }),
    },
    {
        id: 'xor-cipher',
        name: 'XOR Cipher',
        description: 'Encrypt/decrypt using XOR stream cipher with multiple key formats',
        category: 'cipher',
        keywords: ['xor', 'stream', 'cipher', 'key', 'hex', 'binary', 'base64'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt/decrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter XOR key...', required: true },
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
        id: 'playfair-encrypt',
        name: 'Playfair Encrypt',
        description: 'Encrypt using Playfair cipher',
        category: 'cipher',
        keywords: ['playfair', 'encrypt', 'digraph', 'matrix'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Input Text', placeholder: 'Enter text to encrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter alphabetic key...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.playfairEncrypt(S(inputs.text), S(inputs.key)), { label: 'Playfair Encrypt' }),
    },
    {
        id: 'playfair-decrypt',
        name: 'Playfair Decrypt',
        description: 'Decrypt using Playfair cipher',
        category: 'cipher',
        keywords: ['playfair', 'decrypt', 'digraph', 'matrix'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Encrypted Text', placeholder: 'Enter text to decrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter alphabetic key...', required: true },
        ],
        execute: async (inputs) => wrapTool(() => ClassicalCiphers.playfairDecrypt(S(inputs.text), S(inputs.key)), { label: 'Playfair Decrypt' }),
    },
    // Modern Ciphers
    {
        id: 'aes-encrypt',
        name: 'AES Encrypt',
        description: 'Encrypt using AES (Advanced Encryption Standard)',
        category: 'cipher',
        keywords: ['aes', 'encrypt', 'advanced', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'CBC', options: [
                    { label: 'CBC', value: 'CBC' }, { label: 'ECB', value: 'ECB' }, { label: 'CFB', value: 'CFB' }, { label: 'OFB', value: 'OFB' }, { label: 'CTR', value: 'CTR' },
                ]
            },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'text', options: [{ label: 'Text', value: 'text' }, { label: 'Hex Bytes', value: 'hex' }] },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (if hex)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            let key = S(inputs.key);
            if (S(inputs.keyFormat) === 'hex') {
                key = hexDecode(key, S(inputs.keyDelimiter, ' '));
            }
            return ModernCiphers.aesEncrypt(S(inputs.text), key, { mode: S(inputs.mode, 'CBC') });
        }, { label: 'AES Encrypt' }),
    },
    {
        id: 'aes-decrypt',
        name: 'AES Decrypt',
        description: 'Decrypt using AES (Advanced Encryption Standard)',
        category: 'cipher',
        keywords: ['aes', 'decrypt', 'advanced', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter text to decrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true },
            {
                name: 'mode', type: 'select', label: 'Mode', defaultValue: 'CBC', options: [
                    { label: 'CBC', value: 'CBC' }, { label: 'ECB', value: 'ECB' }, { label: 'CFB', value: 'CFB' }, { label: 'OFB', value: 'OFB' }, { label: 'CTR', value: 'CTR' },
                ]
            },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'text', options: [{ label: 'Text', value: 'text' }, { label: 'Hex Bytes', value: 'hex' }] },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (if hex)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            let key = S(inputs.key);
            if (S(inputs.keyFormat) === 'hex') {
                key = hexDecode(key, S(inputs.keyDelimiter, ' '));
            }
            return ModernCiphers.aesDecrypt(S(inputs.text), key, { mode: S(inputs.mode, 'CBC') });
        }, { label: 'AES Decrypt' }),
    },
    {
        id: 'des-encrypt',
        name: 'DES Encrypt',
        description: 'Encrypt using DES (Data Encryption Standard)',
        category: 'cipher',
        keywords: ['des', 'encrypt', 'data', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'text', options: [{ label: 'Text', value: 'text' }, { label: 'Hex Bytes', value: 'hex' }] },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (if hex)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            let key = S(inputs.key);
            if (S(inputs.keyFormat) === 'hex') {
                key = hexDecode(key, S(inputs.keyDelimiter, ' '));
            }
            return ModernCiphers.desEncrypt(S(inputs.text), key);
        }, { label: 'DES Encrypt' }),
    },
    {
        id: 'des-decrypt',
        name: 'DES Decrypt',
        description: 'Decrypt using DES (Data Encryption Standard)',
        category: 'cipher',
        keywords: ['des', 'decrypt', 'data', 'symmetric'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter text to decrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'text', options: [{ label: 'Text', value: 'text' }, { label: 'Hex Bytes', value: 'hex' }] },
            { name: 'keyDelimiter', type: 'select', label: 'Key Delimiter (if hex)', defaultValue: ' ', options: delimiterOptions },
        ],
        execute: async (inputs) => wrapTool(() => {
            let key = S(inputs.key);
            if (S(inputs.keyFormat) === 'hex') {
                key = hexDecode(key, S(inputs.keyDelimiter, ' '));
            }
            return ModernCiphers.desDecrypt(S(inputs.text), key);
        }, { label: 'DES Decrypt' }),
    },
    {
        id: 'rc4-encrypt',
        name: 'RC4 Encrypt',
        description: 'Encrypt using RC4 stream cipher',
        category: 'cipher',
        keywords: ['rc4', 'encrypt', 'stream', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Plain Text', placeholder: 'Enter text to encrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter encryption key...', required: true },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'text', options: [{ label: 'Text', value: 'text' }, { label: 'Hex Bytes', value: 'hex' }] },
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
        id: 'rc4-decrypt',
        name: 'RC4 Decrypt',
        description: 'Decrypt using RC4 stream cipher',
        category: 'cipher',
        keywords: ['rc4', 'decrypt', 'stream', 'cipher'],
        inputs: [
            { name: 'text', type: 'textarea', label: 'Cipher Text', placeholder: 'Enter text to decrypt...', required: true },
            { name: 'key', type: 'text', label: 'Key', placeholder: 'Enter decryption key...', required: true },
            { name: 'keyFormat', type: 'select', label: 'Key Format', defaultValue: 'text', options: [{ label: 'Text', value: 'text' }, { label: 'Hex Bytes', value: 'hex' }] },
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
];
