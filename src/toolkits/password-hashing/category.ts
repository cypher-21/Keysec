/**
 * Password Hashing Category definition
 */

import { Category } from '@/core/types';
import { passwordHashingTools } from './tools';

export const passwordHashingCategory: Category = {
    id: 'password-hashing',
    name: 'Password Hashing',
    description: 'bcrypt, PBKDF2 secure password hashing',
    icon: 'lock',
    tools: passwordHashingTools,
};
