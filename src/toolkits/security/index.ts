/**
 * Security Toolkit
 * Payload generators and security testing utilities
 */

import { Category } from '@/core/types';
import { securityTools } from './tools';

export const securityCategory: Category = {
    id: 'security',
    name: 'Security Testing',
    description: 'Payload generators and cheatsheets for authorized security testing',
    icon: 'Shield',
    tools: securityTools,
};
