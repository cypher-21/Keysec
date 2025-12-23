/**
 * Blockchain Category definition
 */

import { Category } from '@/core/types';
import { blockchainTools } from './tools';

export const blockchainCategory: Category = {
    id: 'blockchain',
    name: 'Blockchain',
    description: 'Bitcoin, Ethereum, and BIP39 mnemonic tools',
    icon: 'layers',
    tools: blockchainTools,
};
