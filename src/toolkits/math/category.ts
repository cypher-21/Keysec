/**
 * Math Category definition
 */

import { Category } from '@/core/types';
import { mathTools } from './tools';

export const mathCategory: Category = {
    id: 'math',
    name: 'Math & Calculations',
    description: 'Big numbers, unit conversions, and matrix operations',
    icon: 'calculator',
    tools: mathTools,
};
