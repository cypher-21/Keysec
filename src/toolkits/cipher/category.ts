/**
 * Cipher Category definition
 */

import { Category } from '@/core/types';
import { cipherTools } from './tools';

export const cipherCategory: Category = {
    id: 'cipher',
    name: 'Ciphers',
    description: 'Classical and modern encryption algorithms',
    icon: 'lock',
    tools: cipherTools,
};
