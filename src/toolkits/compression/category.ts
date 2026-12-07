/**
 * Compression Category definition
 */

import { Category } from '@/core/types';
import { compressionTools } from './tools';

export const compressionCategory: Category = {
    id: 'compression',
    name: 'Compression',
    description: 'Compress and decompress Gzip, zlib, raw Deflate, Brotli and KeySec LZW data.',
    icon: 'archive',
    tools: compressionTools,
};
