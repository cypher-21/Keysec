/**
 * Image Tools Category definition
 */

import { Category } from '@/core/types';
import { imageTools } from './tools';

export const imageCategory: Category = {
    id: 'image',
    name: 'Image Tools',
    description: 'Convert, resize, compress, and transform images',
    icon: 'image',
    tools: imageTools,
};
