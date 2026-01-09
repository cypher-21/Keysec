/**
 * Converters Category definition
 */

import { Category } from '@/core/types';
import { convertersTools } from './tools';

export const convertersCategory: Category = {
    id: 'converters',
    name: 'Unit Converters',
    description: 'Temperature, length, weight, data size, time, and other unit conversions',
    icon: 'converters',
    tools: convertersTools,
};
