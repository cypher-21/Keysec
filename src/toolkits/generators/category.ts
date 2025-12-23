/**
 * Generators Category definition
 */

import { Category } from '@/core/types';
import { generatorsTools } from './tools';

export const generatorsCategory: Category = {
    id: 'generators',
    name: 'Generators',
    description: 'Password, UUID, and random data generators',
    icon: 'sparkles',
    tools: generatorsTools,
};
