/**
 * AI Category definition
 */

import { Category } from '@/core/types';
import { aiTools } from './tools';

export const aiCategory: Category = {
    id: 'ai',
    name: 'AI Tools',
    description: 'LLM tokenization, prompt optimization, and AI workflow utilities',
    icon: 'brain',
    tools: aiTools,
};
