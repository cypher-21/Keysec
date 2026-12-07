/**
 * Parsers Category definition
 */

import { Category } from '@/core/types';
import { parsersTools } from './tools';

export const parsersCategory: Category = {
    id: 'parsers',
    name: 'Parsers',
    description: 'Convert JSON, YAML, XML, CSV and TOML, validate syntax, and identify data formats.',
    icon: 'file-code',
    tools: parsersTools,
};
