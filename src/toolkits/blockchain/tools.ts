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
        description: 'Validate Bitcoin addresses',
        category: 'blockchain',
        keywords: ['bitcoin', 'btc', 'address', 'validate'],
        inputs: [
            { name: 'address', type: 'text', label: 'Address', placeholder: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = BlockchainUtils.validateBitcoinAddress(S(inputs.address));
            return result.valid ? `✅ Valid Bitcoin Address\nType: ${result.type}` : `❌ Invalid: ${result.error}`;
        }, { label: 'Bitcoin Validator' }),
    },
    {
        id: 'ethereum-validator',
        name: 'Ethereum Address Validator',
        description: 'Validate Ethereum addresses',
        category: 'blockchain',
        keywords: ['ethereum', 'eth', 'address', 'validate'],
        inputs: [
            { name: 'address', type: 'text', label: 'Address', placeholder: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', required: true },
        ],
        execute: async (inputs) => wrapTool(() => {
            const result = BlockchainUtils.validateEthereumAddress(S(inputs.address));
            return result.valid ? `✅ Valid Ethereum Address\nChecksummed: ${result.checksummed ? 'Yes' : 'No'}` : `❌ Invalid: ${result.error}`;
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
            return await BlockchainUtils.generateBIP39Mnemonic(wordCount as 12 | 15 | 18 | 24);
        }, { label: 'BIP39 Generator' }),
    },
];
