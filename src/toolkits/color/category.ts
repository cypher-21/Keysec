/**
 * Color Category definition
 */

import { Category } from '@/core/types';
import { colorTools } from './tools';

export const colorCategory: Category = {
    id: 'color',
    name: 'Color Tools',
    description: 'Color conversion and WCAG accessibility checking',
    icon: 'palette',
    tools: colorTools,
};
