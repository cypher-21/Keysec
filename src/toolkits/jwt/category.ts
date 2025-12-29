/**
 * JWT Category definition
 */

import { Category } from '@/core/types';
import { jwtTools } from './tools';

export const jwtCategory: Category = {
    id: 'jwt',
    name: 'JWT',
    description: 'JSON Web Token encode, decode, and interactive editing',
    icon: 'key-round',
    tools: jwtTools,
};
