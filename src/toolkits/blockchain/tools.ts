import { artifactResult, reportResult } from '@/core/presentation';
/**
 * Blockchain Toolkit - Tool definitions
 * Bitcoin and Ethereum address validation, BIP39 mnemonic generation
 * 
 * Migrated from lib/tools.ts blockchainTools
 */

import { Tool } from '@/core/types';
import { S, N, wrapTool } from '@/core/helpers';
import { BlockchainUtils, ethereumChecksum } from './utils';

export const blockchainTools: Tool[] = [
    {
        primaryInput: 'address', inputKind: 'text',
        execution: 'worker',
        id: 'bitcoin-validator',
        name: 'Bitcoin Address Validator',
        description: 'Validate Bitcoin addresses (Base58Check, Bech32)',
        category: 'blockchain',
        keywords: ['bitcoin', 'btc', 'address', 'validate', 'base58', 'bech32'],
        recipeCompatible: false,
        inputs: [
            { name: 'address', type: 'text', label: 'Address', placeholder: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', required: true, validation: { maxLength: 90 } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = BlockchainUtils.validateBitcoinAddress(S(inputs.address).trim());
            return result.valid
                ? reportResult('Valid Bitcoin address', { Address: S(inputs.address), Type: result.type ?? 'Unknown' })
                : reportResult('Invalid Bitcoin address', { Reason: result.error ?? 'Invalid address' });
        }, { label: 'Bitcoin Validator' }),
    },
    {
        primaryInput: 'address', inputKind: 'text',
        execution: 'worker',
        id: 'ethereum-validator',
        name: 'Ethereum Address Validator',
        description: 'Validate Ethereum addresses with EIP-55 checksum verification',
        category: 'blockchain',
        keywords: ['ethereum', 'eth', 'address', 'validate', 'checksum', 'eip55'],
        recipeCompatible: false,
        inputs: [
            { name: 'address', type: 'text', label: 'Address', placeholder: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', required: true, validation: { maxLength: 42, pattern: '^0[xX][0-9a-fA-F]{40}$', message: 'Must be a 40-character hex Ethereum address with 0x prefix' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = BlockchainUtils.validateEthereumAddress(S(inputs.address).trim());
            return result.valid
                ? reportResult('Valid Ethereum address', {
                    Address: S(inputs.address), Checksum: result.checksummed ? 'Valid EIP-55' : 'EIP-55 casing not present',
                })
                : reportResult('Invalid Ethereum address', { Reason: result.error ?? 'Invalid address' });
        }, { label: 'Ethereum Validator' }),
    },
    {
        execution: 'worker',
        id: 'bip39-generator',
        manualByDefault: true,
        name: 'BIP39 Mnemonic Generator',
        description: 'Generate BIP39 mnemonic phrases',
        example: 'Generate a secure 12, 15, 18, 21, or 24-word mnemonic seed phrase for cryptocurrency wallets.',
        category: 'blockchain',
        keywords: ['bip39', 'mnemonic', 'seed', 'wallet'],
        recipeCompatible: false,
        inputs: [
            {
                name: 'wordCount', type: 'select', label: 'Words', defaultValue: 12, options: [
                    { label: '12 words', value: 12 },
                    { label: '15 words', value: 15 },
                    { label: '18 words', value: 18 },
                    { label: '21 words', value: 21 },
                    { label: '24 words', value: 24 },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const wordCount = N(inputs.wordCount, 12);
            if (![12, 15, 18, 21, 24].includes(wordCount)) {
                throw new Error('Word count must be 12, 15, 18, 21, or 24');
            }
            const mnemonic = await BlockchainUtils.generateBIP39Mnemonic(wordCount as 12 | 15 | 18 | 21 | 24);
            return artifactResult(mnemonic, 'Recovery phrase', {
                Words: wordCount,
                Warning: 'Keep this phrase offline and private. Anyone with it can access your funds.',
            });
        }, { label: 'BIP39 Generator' }),
    },
    // ==================== SOLANA VALIDATOR ====================
    {
        primaryInput: 'address', inputKind: 'text',
        execution: 'worker',
        id: 'solana-validator',
        name: 'Solana Address Validator',
        description: 'Validate Solana addresses (Base58)',
        category: 'blockchain',
        keywords: ['solana', 'sol', 'address', 'validate', 'base58'],
        inputs: [
            { name: 'address', type: 'text', label: 'Address', placeholder: '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV', required: true, validation: { maxLength: 50, pattern: '^[1-9A-HJ-NP-Za-km-z]{32,44}$', message: 'Must be a 32-44 character Base58 Solana address' } },
        ],
        execute: async (inputs) => wrapTool(() => {
            const address = S(inputs.address).trim();

            if (!BlockchainUtils.validateSolanaAddress(address)) throw new Error('Invalid Solana address: expected Base58 encoding of exactly 32 bytes');
            return 'Valid Solana address format (32 bytes). Account existence is not checked.';
        }, { label: 'Solana Validator' }),
    },
    // ==================== WEI/GWEI/ETH CONVERTER ====================
    {
        primaryInput: 'value', inputKind: 'text',
        execution: 'worker',
        id: 'wei-converter',
        name: 'Wei/Gwei/ETH Converter',
        description: 'Convert between Ethereum units (Wei, Gwei, Ether)',
        category: 'blockchain',
        keywords: ['wei', 'gwei', 'ether', 'eth', 'convert', 'unit', 'gas'],
        inputs: [
            { name: 'value', type: 'text', label: 'Value', placeholder: '1000000000', required: true, validation: { maxLength: 100, pattern: '^(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)$', message: 'Enter a non-negative decimal amount' } },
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

            if (!/^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(valueStr)) {
                throw new Error('Enter a non-negative decimal amount');
            }
            const multipliers: Record<string, bigint> = {
                wei: 1n,
                gwei: 10n ** 9n,
                szabo: 10n ** 12n,
                finney: 10n ** 15n,
                ether: 10n ** 18n,
            };
            if (!Object.hasOwn(multipliers, from)) throw new Error('Choose a supported Ethereum unit');
            const [whole, decimal = ''] = valueStr.split('.');
            const numerator = BigInt(whole + decimal) * multipliers[from];
            const denominator = 10n ** BigInt(decimal.length);
            if (numerator % denominator !== 0n) throw new Error('Amount contains a fraction of one wei');
            const weiValue = numerator / denominator;

            // Convert to all units
            const formatUnit = (wei: bigint, unitMultiplier: bigint, decimals: number): string => {
                const whole = wei / unitMultiplier;
                const remainder = wei % unitMultiplier;
                if (remainder === 0n) return whole.toString();
                const decimalPart = remainder.toString().padStart(decimals, '0');
                return `${whole}.${decimalPart}`.replace(/\.?0+$/, '');
            };

            return reportResult('Ethereum unit conversion', {
                Wei: weiValue.toString(),
                Gwei: formatUnit(weiValue, multipliers.gwei, 9),
                Szabo: formatUnit(weiValue, multipliers.szabo, 12),
                Finney: formatUnit(weiValue, multipliers.finney, 15),
                Ether: formatUnit(weiValue, multipliers.ether, 18),
            });
        }, { label: 'Wei Converter' }),
    },
    // ==================== HD WALLET DERIVATION ====================
    {
        primaryInput: 'path', inputKind: 'text',
        execution: 'worker',
        id: 'hd-wallet-derivation',
        name: 'HD Wallet Path Info',
        description: 'Explain BIP32/BIP44 derivation paths',
        category: 'blockchain',
        keywords: ['hd', 'wallet', 'bip32', 'bip44', 'derivation', 'path'],
        recipeCompatible: false,
        inputs: [
            { name: 'path', type: 'text', label: 'Derivation Path', placeholder: "m/44'/60'/0'/0/0", defaultValue: "m/44'/60'/0'/0/0", validation: { maxLength: 100 } },
            {
                name: 'preset', type: 'select', label: 'Preset Paths', defaultValue: 'custom', options: [
                    { label: 'Custom', value: 'custom' },
                    { label: 'Ethereum (BIP44)', value: "m/44'/60'/0'/0/0" },
                    { label: 'Bitcoin SegWit (BIP84)', value: "m/84'/0'/0'/0/0" },
                    { label: 'Solana', value: "m/44'/501'/0'/0'" },
                    { label: 'Cosmos', value: "m/44'/118'/0'/0/0" },
                ]
            },
        ],
        execute: async (inputs) => wrapTool(() => {
            const preset = S(inputs.preset, 'custom');
            const path = preset === 'custom' ? S(inputs.path, "m/44'/60'/0'/0/0") : preset;

            const [root, ...segments] = path.trim().split('/');
            if (root !== 'm') throw new Error("Path must start with 'm' (master key)");
            const fields: Record<string, string> = { Path: path.trim(), Root: 'Master key' };
            const standard = /^(44|49|84|86)'$/.exec(segments[0])?.[1];
            const conventionalLabels = ['Purpose', 'Coin type', 'Account', 'Change', 'Address index'];
            if (standard) fields.Standard = `BIP${standard} path convention`;
            for (const [index, segment] of segments.entries()) {
                if (!/^[0-9]{1,10}'?$/.test(segment) || BigInt(segment.replace("'", '')) >= 2147483648n) {
                    throw new Error(`Invalid child index at segment ${index + 1}. Use 0–2147483647 with an optional apostrophe.`);
                }
                const hardened = segment.endsWith("'");
                const label = (standard && conventionalLabels[index]) || `Child ${index + 1}`;
                fields[label] = `${segment} (${hardened ? 'hardened' : 'non-hardened'})`;
            }
            return reportResult('HD wallet derivation path', fields);
        }, { label: 'HD Wallet Path' }),
    },
    // ==================== MNEMONIC VALIDATOR ====================
    {
        primaryInput: 'mnemonic', inputKind: 'text',
        execution: 'worker',
        id: 'mnemonic-validator',
        name: 'Mnemonic Validator',
        description: 'Validate BIP39 mnemonic phrases',
        category: 'blockchain',
        keywords: ['bip39', 'mnemonic', 'validate', 'seed', 'wallet', 'check'],
        inputs: [
            { sensitive: true, name: 'mnemonic', type: 'text', label: 'Mnemonic Phrase', placeholder: 'Enter your 12, 15, 18, 21, or 24 word phrase...', required: true, validation: { maxLength: 500 } },
        ],
        execute: async (inputs) => wrapTool(async () => {
            const mnemonic = S(inputs.mnemonic).normalize('NFKD').trim().replace(/\s+/g, ' ');
            const words = mnemonic ? mnemonic.split(' ').length : 0;
            if (![12, 15, 18, 21, 24].includes(words)) {
                return reportResult('Invalid mnemonic', { Words: words, Reason: 'Expected 12, 15, 18, 21, or 24 words' });
            }
            if (!await BlockchainUtils.validateBIP39Mnemonic(mnemonic)) {
                return reportResult('Invalid mnemonic', { Reason: 'English BIP39 word list or checksum did not match' });
            }
            return reportResult('Valid BIP39 mnemonic', { Words: words, 'Entropy (bits)': words / 3 * 32, Checksum: 'Valid' });
        }, { label: 'Mnemonic Validator' }),
    },
    // ==================== ADDRESS CHECKSUM ====================
    {
        primaryInput: 'address', inputKind: 'text',
        execution: 'worker',
        id: 'eth-checksum',
        name: 'ETH Address Checksummer',
        description: 'Convert Ethereum address to EIP-55 checksummed format',
        category: 'blockchain',
        keywords: ['ethereum', 'eth', 'checksum', 'eip55', 'address', 'format'],
        inputs: [
            { name: 'address', type: 'text', label: 'Ethereum Address', placeholder: '0x742d35cc6634c0532925a3b844bc9e7595f0beb', required: true, validation: { maxLength: 42, pattern: '^(?:0[xX])?[0-9a-fA-F]{40}$', message: 'Enter 40 hex characters with an optional 0x prefix' } },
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

            return ethereumChecksum('0x' + address);
        }, { label: 'ETH Checksum' }),
    },
];

