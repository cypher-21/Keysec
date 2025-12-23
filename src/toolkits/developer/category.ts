/**
 * Developer Category definition
 */

import { Category } from '@/core/types';
import { developerTools } from './tools';

export const developerCategory: Category = {
    id: 'developer',
    name: 'Developer Tools',
    description: 'Code utilities, formatters, and developer helpers',
    icon: 'terminal',
    tools: developerTools,
};
