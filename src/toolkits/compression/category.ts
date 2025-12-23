/**
 * Compression Category definition
 */

import { Category } from '@/core/types';
import { compressionTools } from './tools';

export const compressionCategory: Category = {
    id: 'compression',
    name: 'Compression',
    description: 'Gzip and zlib compression/decompression',
    icon: 'archive',
    tools: compressionTools,
};
