/**
 * Networking Category definition
 */

import { Category } from '@/core/types';
import { networkingTools } from './tools';

export const networkingCategory: Category = {
    id: 'networking',
    name: 'Networking',
    description: 'IP calculations, URL parsing, and network utilities',
    icon: 'globe',
    tools: networkingTools,
};
