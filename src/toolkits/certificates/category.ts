/**
 * Certificates Category definition
 */

import { Category } from '@/core/types';
import { certificatesTools } from './tools';

export const certificatesCategory: Category = {
    id: 'certificates',
    name: 'Certificates & Keys',
    description: 'RSA and ECDSA key generation, encryption, signing',
    icon: 'file-check',
    tools: certificatesTools,
};
