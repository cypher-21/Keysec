/**
 * Hash Category definition
 */

import { Category } from '@/core/types';
import { hashTools } from './tools';

export const hashCategory: Category = {
    id: 'hash',
    name: 'Hash Functions',
    description: 'Cryptographic hashes, checksums, and HMAC',
    icon: 'hash',
    tools: hashTools,
};
