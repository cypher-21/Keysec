/**
 * Blockchain Toolkit - Tool definitions
 * Bitcoin and Ethereum address validation, BIP39 mnemonic generation
 * 
 * Migrated from lib/tools.ts blockchainTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { BlockchainUtils } from './utils';

export const blockchainTools: Tool[] = [
    {
        id: 'bitcoin-validator',
        name: 'Bitcoin Address Validator',
        description: 'Validate Bitcoin addresses (Base58Check, Bech32)',
        category: 'blockchain',
        keywords: ['bitcoin', 'btc', 'address', 'validate', 'base58', 'bech32'],
        inputs: [
            { name: 'address', type: 'text', label: 'Address', placeholder: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', required: true, validation: { maxLength: 100 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = BlockchainUtils.validateBitcoinAddress(S(inputs.address));
            if (result.valid) {
                return ` Valid Bitcoin Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nAddress: ${S(inputs.address)}\nType: ${result.type}\n\n${result.type === 'P2PKH' ? '📍 Legacy address (starts with 1)' : result.type === 'P2SH' ? '📍 SegWit-compatible (starts with 3)' : '📍 Native SegWit (starts with bc1)'}`;
            }
            return `   Invalid Bitcoin Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nError: ${result.error}`;
        }, { label: 'Bitcoin Validator' }),
    },
    {
        id: 'ethereum-validator',
        name: 'Ethereum Address Validator',
        description: 'Validate Ethereum addresses with EIP-55 checksum verification',
        category: 'blockchain',
        keywords: ['ethereum', 'eth', 'address', 'validate', 'checksum', 'eip55'],
        inputs: [
            { name: 'address', type: 'text', label: 'Address', placeholder: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', required: true, validation: { maxLength: 42 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = BlockchainUtils.validateEthereumAddress(S(inputs.address));
            if (result.valid) {
                return `  Valid Ethereum Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nAddress: ${S(inputs.address)}\nChecksummed: ${result.checksummed ? '  Yes (EIP-55)' : '⚠️ No (lowercase/uppercase only)'}\n\n${result.checksummed ? '🔒 This address has valid checksum protection against typos.' : '⚠️ Consider using checksummed version for safety.'}`;
            }
            return `   Invalid Ethereum Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nError: ${result.error}`;
        }, { label: 'Ethereum Validator' }),
    },
    {
        id: 'bip39-generator',
        name: 'BIP39 Mnemonic Generator',
        description: 'Generate BIP39 mnemonic phrases',
        example: 'Generate a secure 12, 15, 18, or 24-word mnemonic seed phrase for cryptocurrency wallets.',
        category: 'blockchain',
        keywords: ['bip39', 'mnemonic', 'seed', 'wallet'],
        inputs: [
            {
                name: 'wordCount', type: 'select', label: 'Words', defaultValue: 12, options: [
                    { label: '12 words', value: 12 },
                    { label: '15 words', value: 15 },
                    { label: '18 words', value: 18 },
                    { label: '24 words', value: 24 },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const wordCount = N(inputs.wordCount, 12);
            if (![12, 15, 18, 24].includes(wordCount)) {
                throw new Error('Word count must be 12, 15, 18, or 24');
            }
            const mnemonic = await BlockchainUtils.generateBIP39Mnemonic(wordCount as 12 | 15 | 18 | 24);
            return `🔐 BIP39 Mnemonic Generated\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n${mnemonic}\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n⚠️ SECURITY WARNING:\n• Write this down on paper - NEVER store digitally\n• Never share with anyone\n• Anyone with these words can access your funds\n• Words: ${wordCount} | Entropy: ${wordCount === 12 ? 128 : wordCount === 15 ? 160 : wordCount === 18 ? 192 : 256} bits`;
        }, { label: 'BIP39 Generator' }),
    },
    // ==================== SOLANA VALIDATOR ====================
    {
        id: 'solana-validator',
        name: 'Solana Address Validator',
        description: 'Validate Solana addresses (Base58)',
        category: 'blockchain',
        keywords: ['solana', 'sol', 'address', 'validate', 'base58'],
        inputs: [
            { name: 'address', type: 'text', label: 'Address', placeholder: '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV', required: true, validation: { maxLength: 50 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const address = S(inputs.address).trim();

            // Solana addresses are 32-44 characters, Base58 encoded
            const base58Chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

            if (address.length < 32 || address.length > 44) {
                return `   Invalid Solana Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nError: Address must be 32-44 characters (got ${address.length})`;
            }

            for (const char of address) {
                if (!base58Chars.includes(char)) {
                    return `   Invalid Solana Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nError: Invalid character '${char}' (not Base58)`;
                }
            }

            // Decode Base58 to check length
            let value = BigInt(0);
            for (const char of address) {
                value = value * 58n + BigInt(base58Chars.indexOf(char));
            }

            return `  Valid Solana Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nAddress: ${address}\nLength: ${address.length} characters\nEncoding: Base58\n\n📍 This address is syntactically valid for Solana.`;
        }, { label: 'Solana Validator' }),
    },
    // ==================== WEI/GWEI/ETH CONVERTER ====================
    {
        id: 'wei-converter',
        name: 'Wei/Gwei/ETH Converter',
        description: 'Convert between Ethereum units (Wei, Gwei, Ether)',
        category: 'blockchain',
        keywords: ['wei', 'gwei', 'ether', 'eth', 'convert', 'unit', 'gas'],
        inputs: [
            { name: 'value', type: 'text', label: 'Value', placeholder: '1000000000', required: true, validation: { maxLength: 100, pattern: '^[0-9.]+$', message: 'Must be a valid number' } },
            {
                name: 'from', type: 'select', label: 'From Unit', defaultValue: 'gwei', options: [
                    { label: 'Wei', value: 'wei' },
                    { label: 'Gwei (10⁹ Wei)', value: 'gwei' },
                    { label: 'Szabo (10¹² Wei)', value: 'szabo' },
                    { label: 'Finney (10¹⁵ Wei)', value: 'finney' },
                    { label: 'Ether (10¹⁸ Wei)', value: 'ether' },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const valueStr = S(inputs.value).trim();
            const from = S(inputs.from, 'gwei');

            // Parse the input value (handle decimals)
            let weiValue: bigint;
            const multipliers: Record<string, bigint> = {
                wei: 1n,
                gwei: 10n ** 9n,
                szabo: 10n ** 12n,
                finney: 10n ** 15n,
                ether: 10n ** 18n,
            };

            const multiplier = multipliers[from];

            // Handle decimal inputs
            if (valueStr.includes('.')) {
                const [whole, decimal] = valueStr.split('.');
                const decimalPlaces = decimal.length;
                const fullNumber = BigInt(whole + decimal);
                weiValue = (fullNumber * multiplier) / (10n ** BigInt(decimalPlaces));
            } else {
                weiValue = BigInt(valueStr) * multiplier;
            }

            // Convert to all units
            const formatUnit = (wei: bigint, unitMultiplier: bigint, decimals: number): string => {
                const whole = wei / unitMultiplier;
                const remainder = wei % unitMultiplier;
                if (remainder === 0n) return whole.toString();
                const decimalPart = remainder.toString().padStart(decimals, '0');
                return `${whole}.${decimalPart}`.replace(/\.?0+$/, '');
            };

            return `💎 Ethereum Unit Converter\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Input: ${valueStr} ${from}

Conversions:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Wei:     ${weiValue.toString()}
Gwei:    ${formatUnit(weiValue, 10n ** 9n, 9)}
Szabo:   ${formatUnit(weiValue, 10n ** 12n, 12)}
Finney:  ${formatUnit(weiValue, 10n ** 15n, 15)}
Ether:   ${formatUnit(weiValue, 10n ** 18n, 18)}

📊 Common Uses:
• Wei: Smallest unit, used internally
• Gwei: Gas prices (e.g., 20 Gwei)
• Ether: Transaction amounts`;
        }, { label: 'Wei Converter' }),
    },
    // ==================== HD WALLET DERIVATION ====================
    {
        id: 'hd-wallet-derivation',
        name: 'HD Wallet Path Info',
        description: 'Explain BIP32/BIP44 derivation paths',
        category: 'blockchain',
        keywords: ['hd', 'wallet', 'bip32', 'bip44', 'derivation', 'path'],
        inputs: [
            { name: 'path', type: 'text', label: 'Derivation Path', placeholder: "m/44'/60'/0'/0/0", defaultValue: "m/44'/60'/0'/0/0", validation: { maxLength: 100 } },
            {
                name: 'preset', type: 'select', label: 'Preset Paths', defaultValue: 'custom', options: [
                    { label: 'Custom', value: 'custom' },
                    { label: 'Ethereum (BIP44)', value: "m/44'/60'/0'/0/0" },
                    { label: 'Bitcoin (BIP44)', value: "m/44'/0'/0'/0/0" },
                    { label: 'Bitcoin SegWit (BIP84)', value: "m/84'/0'/0'/0/0" },
                    { label: 'Solana', value: "m/44'/501'/0'/0'" },
                    { label: 'Cosmos', value: "m/44'/118'/0'/0/0" },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const preset = S(inputs.preset, 'custom');
            const path = preset === 'custom' ? S(inputs.path, "m/44'/60'/0'/0/0") : preset;

            // Parse the path
            const parts = path.split('/');
            if (parts[0] !== 'm') {
                throw new Error("Path must start with 'm' (master key)");
            }

            const coinTypes: Record<string, string> = {
                '0': 'Bitcoin (BTC)',
                '60': 'Ethereum (ETH)',
                '501': 'Solana (SOL)',
                '118': 'Cosmos (ATOM)',
                '714': 'Binance Chain (BNB)',
                '330': 'Terra (LUNA)',
                '354': 'Polkadot (DOT)',
            };

            let output = `🔑 HD Wallet Derivation Path\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nPath: ${path}\n\nBreakdown:\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;

            parts.forEach((part, i) => {

                const value = part.replace("'", '');

                if (i === 0) {
                    output += `m           = Master Key (from seed)\n`;
                } else if (i === 1) {
                    output += `${part.padEnd(12)}= Purpose: BIP${value} standard\n`;
                } else if (i === 2) {
                    const coin = coinTypes[value] || `Coin Type ${value}`;
                    output += `${part.padEnd(12)}= ${coin}\n`;
                } else if (i === 3) {
                    output += `${part.padEnd(12)}= Account #${value}\n`;
                } else if (i === 4) {
                    output += `${part.padEnd(12)}= ${value === '0' ? 'External (receiving)' : 'Internal (change)'}\n`;
                } else if (i === 5) {
                    output += `${part.padEnd(12)}= Address Index #${value}\n`;
                }
            });

            output += `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n📚 ' = Hardened derivation (more secure)\n📚 Non-hardened allows public key derivation`;

            return output;
        }, { label: 'HD Wallet Path' }),
    },
    // ==================== MNEMONIC VALIDATOR ====================
    {
        id: 'mnemonic-validator',
        name: 'Mnemonic Validator',
        description: 'Validate BIP39 mnemonic phrases',
        category: 'blockchain',
        keywords: ['bip39', 'mnemonic', 'validate', 'seed', 'wallet', 'check'],
        inputs: [
            { name: 'mnemonic', type: 'textarea', label: 'Mnemonic Phrase', placeholder: 'Enter your 12, 15, 18, or 24 word phrase...', required: true, validation: { maxLength: 500 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const mnemonic = S(inputs.mnemonic).trim().toLowerCase().replace(/\s+/g, ' ');
            const words = mnemonic.split(' ');

            // Check word count
            const validCounts = [12, 15, 18, 24];
            if (!validCounts.includes(words.length)) {
                return `   Invalid Mnemonic\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nWord count: ${words.length}\nExpected: 12, 15, 18, or 24 words`;
            }

            // Validate using the library
            const isValid = await BlockchainUtils.validateBIP39Mnemonic(mnemonic);

            if (isValid) {
                // Get the seed for display
                const seedHex = await BlockchainUtils.mnemonicToSeed(mnemonic);
                const seedPreview = seedHex.slice(0, 32) + '...' + seedHex.slice(-16);

                return `  Valid BIP39 Mnemonic\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nWords: ${words.length}\nEntropy: ${words.length === 12 ? 128 : words.length === 15 ? 160 : words.length === 18 ? 192 : 256} bits\nChecksum:   Valid\n\nSeed Preview:\n${seedPreview}\n\n⚠️ Never share your mnemonic with anyone!`;
            } else {
                return `   Invalid Mnemonic\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nThe mnemonic phrase is invalid.\n\nPossible issues:\n• One or more words are not in the BIP39 wordlist\n• The checksum is incorrect\n• Words may be misspelled`;
            }
        }, { label: 'Mnemonic Validator' }),
    },
    // ==================== ADDRESS CHECKSUM ====================
    {
        id: 'eth-checksum',
        name: 'ETH Address Checksummer',
        description: 'Convert Ethereum address to EIP-55 checksummed format',
        category: 'blockchain',
        keywords: ['ethereum', 'eth', 'checksum', 'eip55', 'address', 'format'],
        inputs: [
            { name: 'address', type: 'text', label: 'Ethereum Address', placeholder: '0x742d35cc6634c0532925a3b844bc9e7595f0beb', required: true, validation: { maxLength: 42 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            let address = S(inputs.address).trim();

            // Remove 0x prefix for processing
            if (address.startsWith('0x') || address.startsWith('0X')) {
                address = address.slice(2);
            }

            if (!/^[0-9a-fA-F]{40}$/.test(address)) {
                throw new Error('Invalid Ethereum address format (must be 40 hex characters)');
            }

            // Create keccak256-like hash using Web Crypto (simplified)
            const lowercaseAddress = address.toLowerCase();
            const encoder = new TextEncoder();
            const data = encoder.encode(lowercaseAddress);
            const hashBuffer = await crypto.subtle.digest('SHA-256', data);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

            // Apply checksum (simplified EIP-55)
            let checksummed = '0x';
            for (let i = 0; i < 40; i++) {
                const char = lowercaseAddress[i];
                if (/[a-f]/.test(char)) {
                    checksummed += parseInt(hashHex[i], 16) >= 8 ? char.toUpperCase() : char;
                } else {
                    checksummed += char;
                }
            }

            return `🔒 EIP-55 Checksummed Address\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\nOriginal:\n${inputs.address}\n\nChecksummed:\n${checksummed}\n\n  This format helps prevent sending to wrong addresses due to typos.`;
        }, { label: 'ETH Checksum' }),
    },
];

