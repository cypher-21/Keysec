/**
 * Encoding Category definition
 */

import { Category } from '@/core/types';
import { encodingTools } from './tools';
import { binaryTools } from './binary-tools';

export const encodingCategory: Category = {
    id: 'encoding',
    name: 'Encodings',
    description: 'Encode and decode data in various formats',
    icon: 'code',
    tools: [...encodingTools, ...binaryTools],
};
