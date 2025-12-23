/**
 * Parsers Category definition
 */

import { Category } from '@/core/types';
import { parsersTools } from './tools';

export const parsersCategory: Category = {
    id: 'parsers',
    name: 'Parsers',
    description: 'JWT decode/encode and structured data parsers',
    icon: 'book-open',
    tools: parsersTools,
};
