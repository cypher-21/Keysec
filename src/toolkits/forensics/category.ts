/**
 * Forensics Category definition
 */

import { Category } from '@/core/types';
import { forensicsTools } from './tools';
import { analysisTools } from './analysis-tools';

export const forensicsCategory: Category = {
    id: 'forensics',
    name: 'Forensics & Binary',
    description: 'File analysis, hex viewing, and metadata extraction',
    icon: 'file-search',
    tools: [...forensicsTools, ...analysisTools],
};
