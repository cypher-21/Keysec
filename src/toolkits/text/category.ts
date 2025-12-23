/**
 * Text Category definition
 */

import { Category } from '@/core/types';
import { textTools } from './tools';

export const textCategory: Category = {
    id: 'text',
    name: 'Text Utilities',
    description: 'String manipulation, sorting, and text analysis',
    icon: 'text',
    tools: textTools,
};
